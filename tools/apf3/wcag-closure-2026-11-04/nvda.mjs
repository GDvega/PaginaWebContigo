import { chromium } from '../node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const base = 'http://127.0.0.1:3001';
const runName = process.env.CONTIGO_NVDA_RUN || 'nvda';
if (!/^nvda(?:-[a-z0-9-]+)?$/.test(runName)) throw Error('Nombre de recorrido no válido');
const output = path.resolve('output/wcag-closure-2026-11-04', runName);
const logPath = process.env.CONTIGO_NVDA_LOG || path.join(os.tmpdir(), 'contigo-apf3-nvda/logs/nvda-closure-2026-11-04.log');
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: ['--force-renderer-accessibility', '--no-first-run', '--remote-debugging-port=9444'] });
const context = await browser.newContext({ locale: 'es-PE', viewport: { width: 1200, height: 900 }, reducedMotion: 'reduce' });
const page = await context.newPage();
const report = {
  startedAt: new Date().toISOString(), complete: false, browser: browser.version(), events: [], blockedWrites: [],
  method: 'NVDA portátil real, foco y activación por teclado en Chrome visible. Anuncios Speaking originales extraídos del log de NVDA por intervalo.',
  limits: ['Recorrido técnico del agente con datos sintéticos, separado de sesiones con participantes.', 'Tomas, guardado de medición y SOS interceptados con fixtures identificados. Lectura de tratamiento y citas mediante API local real.', 'No acredita comprensión acústica, braille, otros lectores ni conformidad AA integral.'],
};
let dose;
await context.route('**/api/**', async route => {
  const request = route.request();
  if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method()) && !/\/auth\/(login|refresh|logout)$/.test(new URL(request.url()).pathname)) {
    report.blockedWrites.push(new URL(request.url()).pathname);
    return route.abort('blockedbyclient');
  }
  return route.continue();
});
await page.route('**/patients/pat_001/dashboard', async route => {
  const response = await route.fetch();
  const data = await response.json();
  dose ??= { ...(data.today[0] || data.history[0]), id: 'nvda-fixture-dose', medicationName: 'Losartán de prueba NVDA', patientId: 'pat_001', dosage: '50 mg', scheduledTime: '08:00', status: 'PENDING', version: 1 };
  data.today = [dose];
  await route.fulfill({ response, json: data });
});
await page.route('**/doses/nvda-fixture-dose/responses', async route => {
  dose = { ...dose, status: route.request().postDataJSON().response, version: dose.version + 1 };
  await route.fulfill({ json: dose });
});
await page.route('**/intakes/nvda-fixture-dose/corrections', async route => {
  dose = { ...dose, status: route.request().postDataJSON().newStatus, version: dose.version + 1 };
  await route.fulfill({ json: dose });
});
await page.route('**/measurements/pressure', route => route.fulfill({ json: { id: 'nvda-fixture-pressure', ...route.request().postDataJSON(), source: 'HOME', status: 'UNCLASSIFIED' } }));
await page.route('**/alerts/sos', route => route.fulfill({ json: { id: 'nvda-fixture-sos', patientId: 'pat_001', patientName: 'Dacio Ramos', type: 'PANIC_BUTTON', timestamp: new Date().toISOString(), severity: 'CRITICAL', isResolved: false } }));

async function step(name, action, screenshot = false) {
  if (new URL(page.url()).origin !== base) throw Error('Origen inesperado');
  const before = (await fs.readFile(logPath, 'utf8')).length;
  const startedAt = new Date().toISOString();
  await page.bringToFront();
  await action();
  await page.waitForTimeout(1700);
  const speech = (await fs.readFile(logPath, 'utf8')).slice(before).split(/\r?\n/).filter(line => line.startsWith('Speaking '));
  const focus = await page.evaluate(() => ({ tag: document.activeElement.tagName, text: document.activeElement.getAttribute('aria-label') || document.activeElement.textContent }));
  report.events.push({ name, startedAt, finishedAt: new Date().toISOString(), url: page.url(), focus, speech });
  if (screenshot) await page.screenshot({ path: path.join(output, name + '.png'), fullPage: true });
  await fs.writeFile(path.join(output, 'traversal.json'), JSON.stringify(report, null, 2));
  console.log(name + ' — ' + speech.length + ' anuncios reales');
}
async function activate(locator) { await locator.focus(); await page.waitForTimeout(650); await page.keyboard.press('Enter'); }
async function type(locator, value) { await locator.focus(); await page.waitForTimeout(650); await page.keyboard.press('Control+A'); await page.keyboard.type(value, { delay: 100 }); }
async function login(role) {
  await page.goto(base + '/login');
  await activate(page.getByText('Cambiar cuenta de prueba', { exact: true }));
  await activate(page.getByTestId('login-' + role));
  await activate(page.getByRole('button', { name: 'Entrar', exact: true }));
  await page.waitForURL(role === 'patient_dacio' ? '**/patient-app' : '**/dashboard');
  await page.locator('main h1').waitFor();
}
try {
  await page.goto(base + '/login');
  await step('01-login', () => login('patient_dacio'), true);
  await step('02-T1-dose-control', () => page.getByTestId('dose-taken').focus());
  await step('03-T1-dose-saved-fixture', () => activate(page.getByTestId('dose-taken')), true);
  await step('04-T1-open-recorded', () => activate(page.getByText('Tomas registradas hoy', { exact: true })));
  await step('05-T1-correction', () => activate(page.getByRole('button', { name: /Corregir respuesta de Losartán de prueba NVDA/ })), true);
  await step('06-T1-reason', () => type(page.getByLabel('Motivo de la corrección (obligatorio)'), 'Corrección técnica NVDA'));
  await step('07-T1-corrected-fixture', () => activate(page.getByTestId('dose-not-taken')), true);
  await step('08-T4-systolic', () => type(page.getByTestId('input-systolic'), '80'));
  await step('09-T4-diastolic-invalid', () => type(page.getByTestId('input-diastolic'), '120'));
  await step('10-T4-error', () => activate(page.getByTestId('btn-save-vitals')), true);
  await step('11-T4-correct-systolic', () => type(page.getByTestId('input-systolic'), '120'));
  await step('12-T4-correct-diastolic', () => type(page.getByTestId('input-diastolic'), '80'));
  await step('13-T4-review-values', () => activate(page.getByTestId('btn-save-vitals')), true);
  await step('14-T4-saved-fixture', () => activate(page.getByTestId('btn-confirm-vitals')), true);
  await step('15-T2-sos-fixture', () => activate(page.getByTestId('patient-sos')), true);
  await step('16-T2-close', () => activate(page.getByTestId('sos-close')));
  await step('17-reading', () => activate(page.getByRole('button', { name: 'Opciones de lectura', exact: true })), true);
  await step('18-reading-tab', () => page.keyboard.press('Tab'));
  await step('19-reading-close', () => page.keyboard.press('Escape'));
  await step('20-communication', () => activate(page.getByRole('button', { name: 'Comunicarme', exact: true })), true);
  await step('21-communication-phrase', () => activate(page.getByRole('button', { name: 'Prefiero comunicarme por escrito', exact: true })));
  await step('22-communication-large', () => activate(page.getByRole('button', { name: 'Mostrar mensaje grande', exact: true })), true);
  await step('23-communication-close', () => page.keyboard.press('Escape'));
  await page.unroute('**/patients/pat_001/dashboard');
  await step('24-patient-logout', () => activate(page.getByRole('button', { name: 'Salir de CONTIGO', exact: true })));
  await step('24-caregiver-login', () => login('caregiver_demo'));
  await step('25-T3-treatment', async () => { await activate(page.getByRole('navigation', { name: 'Módulos de seguimiento' }).getByRole('link', { name: 'Medicamentos', exact: true })); await page.getByRole('heading', { level: 1 }).waitFor(); }, true);
  await fs.writeFile(path.join(output, 'treatment-aria.yml'), await page.locator('main').ariaSnapshot());
  await step('26-T3-stock', () => activate(page.locator('summary').filter({ hasText: 'Registrar reposición o conteo físico' }).first()), true);
  await step('27-T3-appointments', async () => { await activate(page.getByRole('navigation', { name: 'Módulos de seguimiento' }).getByRole('link', { name: 'Citas médicas', exact: true })); await page.getByRole('heading', { level: 1 }).waitFor(); }, true);
  await fs.writeFile(path.join(output, 'appointments-aria.yml'), await page.locator('main').ariaSnapshot());
  if(report.blockedWrites.length)throw Error('Hubo escrituras bloqueadas, revisar el recorrido.');
  const required=['03-T1-dose-saved-fixture','07-T1-corrected-fixture','10-T4-error','13-T4-review-values','14-T4-saved-fixture','15-T2-sos-fixture','22-communication-large','25-T3-treatment','27-T3-appointments'];
  report.unannouncedSteps=required.filter(name=>!report.events.find(e=>e.name===name)?.speech.length);
  if(report.unannouncedSteps.length)throw Error('Faltan anuncios reales en pasos críticos. Revisar foco nativo y repetir.');
  report.complete = true;
  if(process.env.CONTIGO_NVDA_HOLD==='1') {
    await fs.writeFile(path.join(output,'native-ready.json'),JSON.stringify({ready:true,url:page.url(),utc:new Date().toISOString()}));
    console.log('NATIVE-READY');
    const release=path.resolve('.runtime/nvda-closure-release');
    for(let attempt=0;attempt<600;attempt++) {
      if(await fs.access(release).then(()=>true,()=>false))break;
      await page.waitForTimeout(1000);
    }
  }
} catch (error) { report.error = error.stack; process.exitCode = 1; }
finally {
  report.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(output, 'traversal.json'), JSON.stringify(report, null, 2));
  await browser.close();
}
