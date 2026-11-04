import { chromium } from '../node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const base = process.env.CONTIGO_VERIFY_URL || 'http://127.0.0.1:3001';
assert.ok(['http://127.0.0.1:3001', 'https://paginawebcontigo.vercel.app'].includes(base));
const out = path.resolve('output/wcag-closure-2026-11-04/sos-api', base.startsWith('https') ? 'public' : 'local');
await fs.mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const report = { complete: false, base, date: new Date().toISOString(), checks: [], microphoneCalls: 0, legacySupportRequests: [], errors: [], limits: ['Verificación técnica con cuentas sintéticas y dos contextos Chrome.', 'La estimación de ambulancia es simulada.'] };
const owned = new Map();
let patient, caregiver;
function pass(name) { report.checks.push(name); console.log(name); }
async function api(page, route, method = 'GET') {
  return page.evaluate(async ({ route, method }) => {
    const response = await fetch('/api/v1' + route, { method, headers: { Authorization: `Bearer ${sessionStorage.getItem('contigo_api_token')}` } });
    return { status: response.status, data: await response.json().catch(() => null) };
  }, { route, method });
}
async function login(account, target, viewport) {
  const context = await browser.newContext({ viewport, locale: 'es-PE' });
  await context.addInitScript(() => {
    window.__microphoneCalls = 0;
    if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => { window.__microphoneCalls++; throw Error('Esta prueba bloquea el micrófono físico.'); };
  });
  const page = await context.newPage(); page.setDefaultTimeout(45000);
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('request', request => { if (request.url().includes('/support-sessions')) report.legacySupportRequests.push(new URL(request.url()).pathname); });
  await page.goto(base + '/login');
  await page.getByText('Cambiar cuenta de prueba', { exact: true }).click();
  await page.getByTestId('login-' + account).click();
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL(base + target);
  await page.getByRole('heading', { level: 1 }).waitFor();
  return page;
}
try {
  patient = await login('patient_dacio', '/patient-app', { width: 390, height: 844 });
  caregiver = await login('caregiver_demo', '/dashboard', { width: 1440, height: 1000 });
  const picker = caregiver.getByTestId('select-patient-active');
  if (await picker.locator('option[value="pat_002"]').count()) await picker.selectOption('pat_002');
  await caregiver.evaluate(() => { localStorage.setItem('contigo-reading-options', JSON.stringify({scale:'100',pauseUpdates:true})); window.dispatchEvent(new Event('contigo-reading-options-change')); });
  const responsePromise = patient.waitForResponse(response => response.url().endsWith('/patients/pat_001/alerts/sos') && response.request().method() === 'POST');
  const start = performance.now();
  await patient.getByTestId('patient-sos').click();
  const response = await responsePromise;
  assert.ok(response.ok());
  const alert = await response.json(); owned.set(alert.id, alert);
  const body = response.request().postDataJSON();
  assert.deepEqual(Object.keys(body), ['operationId']);
  await patient.getByRole('heading', { name: 'SOS enviado', exact: true }).waitFor();
  const dialog = patient.getByTestId('sos-dialog');
  assert.equal(await dialog.locator('form, textarea, input').count(), 0);
  assert.equal(await dialog.locator('audio, video').count(), 0);
  assert.ok(await dialog.getByText('15–20 minutos', { exact: true }).isVisible());
  assert.ok(await dialog.getByText(/Estimación simulada/).isVisible());
  assert.equal(await dialog.locator('time').getAttribute('datetime'), alert.timestamp);
  pass('Una pulsación registra SOS con hora de servidor, confirmación y ETA simulada, sin formulario ni audio.');
  const notice = caregiver.locator(`[data-testid="sos-alert"][data-alert-id="${alert.id}"]`);
  await notice.waitFor();
  assert.match(await notice.innerText(), /Dacio Ramos/);
  assert.equal(Date.parse(await notice.locator('time').getAttribute('datetime')), Date.parse(alert.timestamp));
  report.notificationLatencyMs = Math.round(performance.now() - start);
  pass('El dashboard recibe paciente y hora del SOS con otro paciente seleccionado y actualizaciones ordinarias pausadas.');
  await patient.screenshot({ path: path.join(out, 'patient-confirmation.png') });
  await caregiver.screenshot({ path: path.join(out, 'dashboard-alert.png') });
  await patient.getByTestId('sos-close').click();
  await dialog.waitFor({ state: 'hidden' });
  assert.ok(await patient.getByTestId('patient-sos').evaluate(element => element === document.activeElement));
  const saved = await api(caregiver, '/patients/pat_001/alerts');
  assert.ok(saved.data.some(item => item.id === alert.id && !item.isResolved));
  await caregiver.reload(); await notice.waitFor();
  pass('Entendido devuelve el foco y conserva la alerta persistida después de recargar el dashboard.');
  let dropResponse = true;
  const retryOperations = [];
  await patient.route('**/api/v1/patients/pat_001/alerts/sos', async route => {
    retryOperations.push(route.request().postDataJSON().operationId);
    const result = await route.fetch();
    const recorded = await result.json();
    if (result.ok()) owned.set(recorded.id, recorded);
    if (dropResponse) { dropResponse = false; return route.abort('failed'); }
    return route.fulfill({ response: result });
  });
  await patient.getByTestId('patient-sos').click();
  await patient.getByRole('button', { name: 'Reintentar envío', exact: true }).waitFor();
  assert.equal(await dialog.getByText('15–20 minutos', { exact: true }).count(), 0);
  await patient.getByRole('button', { name: 'Reintentar envío', exact: true }).click();
  await patient.getByRole('heading', { name: 'SOS enviado', exact: true }).waitFor();
  assert.equal(retryOperations.length, 2); assert.equal(retryOperations[0], retryOperations[1]);
  assert.equal(owned.size, 2);
  pass('Pérdida de respuesta conserva el identificador y el reintento recupera una sola alerta.');
  await patient.unroute('**/api/v1/patients/pat_001/alerts/sos');
  await patient.evaluate(() => {
    localStorage.setItem('contigo-reading-options', JSON.stringify({ scale: '200', contrast: true }));
    window.dispatchEvent(new Event('contigo-reading-options-change'));
  });
  await patient.setViewportSize({ width: 320, height: 844 });
  await patient.waitForTimeout(200);
  assert.ok(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth + 1));
  await patient.getByTestId('sos-close').scrollIntoViewIfNeeded();
  for (let index = 0; index < 12; index++) {
    await patient.keyboard.press('Tab');
    assert.ok(await dialog.evaluate(element => element.contains(document.activeElement)));
  }
  await patient.screenshot({ path: path.join(out, 'patient-320-text-200.png') });
  pass('Confirmación a 320 px y texto 200 %, con foco contenido y cierre accesible.');
  for (const page of [patient, caregiver]) report.microphoneCalls += await page.evaluate(() => window.__microphoneCalls);
  assert.equal(report.microphoneCalls, 0); assert.deepEqual(report.legacySupportRequests, []); assert.deepEqual(report.errors, []);
  pass('El flujo completo no solicita micrófono ni crea conversaciones de apoyo.');
  report.complete = true;
} catch (error) { report.error = error.stack; process.exitCode = 1; }
finally {
  report.testAlerts = [...owned.keys()];
  report.cleanup = [];
  for (const alert of owned.values()) if (caregiver) {
    const result = await api(caregiver, `/patients/${alert.patientId}/alerts/${alert.id}/acknowledgements`, 'POST');
    report.cleanup.push({ id: alert.id, status: result.status });
  }
  for (const page of [patient, caregiver].filter(Boolean)) await api(page, '/auth/logout', 'POST').catch(() => {});
  await browser.close();
  await fs.writeFile(path.join(out, 'verification.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ complete: report.complete, checks: report.checks.length, error: report.error }));
}
