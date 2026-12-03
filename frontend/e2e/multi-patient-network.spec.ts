import { expect, test } from '@playwright/test';

// Uses the local study fixtures and creates one synthetic SOS per account.
test('T2 y T3 con ocho pacientes vinculados y el panel abierto', async ({ page, browser }, info) => {
  test.skip(info.project.name !== 'desktop' || process.env.CONTIGO_STUDY_NETWORK !== '1', 'Requiere las seis cuentas locales de estudio.');
  test.setTimeout(150000);
  const streams = new Set<string>();
  page.on('request', request => {
    if (request.url().includes('/events/stream?')) streams.add(request.url());
  });
  await page.goto('/login');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  const selection = page.getByTestId('select-patient-active');
  await expect(selection.locator('option')).toHaveCount(8);
  await selection.selectOption('pat_001');
  await expect(page.getByRole('heading', { name: 'Resumen del día' })).toBeVisible();
  for (let number = 1; number <= 6; number++) {
    const code = 'p0' + number;
    const context = await browser.newContext({ baseURL: info.project.use.baseURL });
    try {
      const patient = await context.newPage();
      await patient.goto('/login?cuenta=patient_' + code);
      await patient.getByRole('button', { name: 'Entrar', exact: true }).click();
      const sos = patient.getByTestId('patient-sos');
      await expect(sos).toBeVisible();
      const sent = patient.waitForResponse(r => r.url().endsWith('/alerts/sos') && r.request().method() === 'POST');
      const start = Date.now();
      await sos.click();
      const response = await sent;
      expect(response.ok()).toBeTruthy();
      const alert = await response.json();
      expect(alert.patientId).toBe('session_' + code);
      const notification = page.locator('[data-alert-id="' + alert.id + '"]');
      await expect(notification).toBeVisible();
      expect(Date.parse((await notification.locator('time').getAttribute('datetime'))!)).toBe(Date.parse(alert.timestamp));
      const deliveryMs = Date.now() - start;
      await notification.getByRole('button').click();
      await expect(notification).toHaveCount(0);
      await selection.selectOption(alert.patientId);
      await expect(page.getByRole('heading', { name: 'Resumen del día' })).toBeVisible();
      const navStart = Date.now();
      await page.getByRole('link', { name: 'Medicamentos', exact: true }).click();
      await expect(page).toHaveURL(/\/medications$/);
      await expect(page.getByRole('heading', { name: 'Tratamiento y existencias' })).toBeVisible();
      const stock = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Cantidad disponible' }) });
      await expect(stock.getByText(/^\d+ tabletas?$/).first()).toBeVisible();
      console.log(code, { deliveryMs, navigationMs: Date.now() - navStart });
      await page.getByRole('link', { name: 'Mi panel', exact: true }).click();
      await expect(page.getByRole('heading', { name: 'Resumen del día' })).toBeVisible();
      // A panel that eagerly subscribes to every linked patient fails on the first iteration.
      expect(streams.size).toBeLessThanOrEqual(number + 1);
    } finally { await context.close(); }
  }
});
