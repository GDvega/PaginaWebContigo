import { chromium } from '../node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';

const base = 'http://127.0.0.1:3001';
const output = path.resolve('output/wcag-closure-2026-11-04/nvda-live-sos');
const log = process.env.CONTIGO_NVDA_LOG;
if (!log) throw Error('Se necesita el log del lector real');
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--force-renderer-accessibility', '--no-first-run'] });
const report = { complete: false, startedAt: new Date().toISOString(), browser: browser.version(), events: [],
  method: 'NVDA real con respuestas SOS interceptadas y demoradas. Anuncios originales por intervalo, sin persistir alertas de prueba.',
  limitation: 'Comprobación técnica con datos sintéticos. La entrega real a PostgreSQL se comprueba por separado.' };
const alert = { id: 'nvda-delayed-sos-fixture', patientId: 'pat_001', patientName: 'Dacio Ramos', type: 'PANIC_BUTTON', severity: 'CRITICAL', isResolved: false, timestamp: new Date().toISOString() };
async function login(role) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 960 }, locale: 'es-PE' });
  const page = await context.newPage();
  await page.goto(base + '/login');
  await page.getByText('Cambiar cuenta de prueba', { exact: true }).click();
  await page.getByTestId('login-' + role).click();
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL(base + (role === 'patient_dacio' ? '/patient-app' : '/dashboard'));
  await page.locator('main h1').waitFor();
  await page.bringToFront();
  return page;
}
async function speechStep(name, page, action, expected) {
  const before = (await fs.readFile(log, 'utf8')).length;
  const startedAt = new Date().toISOString();
  await action();
  await page.waitForTimeout(3500);
  const speech = (await fs.readFile(log, 'utf8')).slice(before).split(/\r?\n/).filter(line => line.startsWith('Speaking '));
  const passed = expected.every(text => speech.join('\n').includes(text));
  report.events.push({ name, startedAt, finishedAt: new Date().toISOString(), passed, expected, speech });
  await page.screenshot({ path: path.join(output, name + '.png'), fullPage: true });
  await fs.writeFile(path.join(output, 'verification.json'), JSON.stringify(report, null, 2));
  if (!passed) throw Error('Revisar anuncios reales de ' + name);
}
try {
  const patient = await login('patient_dacio');
  await patient.route('**/alerts/sos', async route => {
    await new Promise(resolve => setTimeout(resolve, 1800));
    await route.fulfill({ json: alert });
  });
  await speechStep('patient-delayed-confirmation', patient, async () => {
    await patient.getByTestId('patient-sos').focus();
    await patient.keyboard.press('Enter');
    await patient.getByRole('heading', { name: 'SOS enviado', exact: true }).waitFor();
  }, ['Solicitado el', '15–20 minutos', 'simulada']);
  const caregiver = await login('caregiver_demo');
  let received = false;
  await caregiver.route('**/patients/*/alerts', route => route.fulfill({ json: received && route.request().url().includes('/pat_001/') ? [alert] : [] }));
  await caregiver.reload();
  await caregiver.getByText('Sin solicitudes de auxilio pendientes', { exact: true }).waitFor();
  await caregiver.locator('main h1').focus();
  await caregiver.waitForTimeout(1500);
  await speechStep('dashboard-received-without-focus-change', caregiver, async () => {
    received = true;
    await caregiver.locator('[data-alert-id="nvda-delayed-sos-fixture"]').waitFor();
  }, ['Dacio Ramos', 'Solicitó auxilio', 'Solicitado el']);
  report.dashboardFocusUnchanged = await caregiver.locator('main h1').evaluate(element => element === document.activeElement);
  if (!report.dashboardFocusUnchanged) throw Error('El aviso cambió el foco del cuidador');
  report.complete = true;
} catch (error) { report.error = error.stack; process.exitCode = 1; }
finally {
  report.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(output, 'verification.json'), JSON.stringify(report, null, 2));
  await browser.close();
}
console.log(JSON.stringify({ complete: report.complete, events: report.events.map(event => ({ name: event.name, passed: event.passed })), error: report.error }));
