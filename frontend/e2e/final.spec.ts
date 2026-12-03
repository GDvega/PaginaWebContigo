import { test, expect, Page } from '@playwright/test';
import { createRequire } from 'node:module';
import type { PatientView } from '../src/services/contracts';
const require = createRequire(import.meta.url);
const axePath = require.resolve('axe-core/axe.min.js');

async function login(page: Page, caregiver = false) {
  await page.goto(caregiver ? '/login' : '/login?cuenta=patient_dacio');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.waitForURL('**/' + (caregiver ? 'dashboard' : 'patient-app'));
  await expect(page.getByRole('heading', { level: 1 })).toContainText(caregiver ? 'Resumen del día' : 'Hola, Dacio');
}
async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
}
async function audit(page: Page, label: string) {
  await page.addScriptTag({ path: axePath });
  const result = await page.evaluate(async () => {
    const engine = (window as unknown as {axe: {run: (options: unknown) => Promise<{violations: unknown[]}>}}).axe;
    return engine.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
  });
  await test.info().attach(label + '-axe', { body: JSON.stringify(result), contentType: 'application/json' });
  expect(result.violations, label).toEqual([]);
}

test('enlaces públicos, privacidad y página inexistente', async ({ page }) => {
  for (const path of ['/landing', '/clinic', '/login', '/accessibility', '/privacy']) {
    const response = await page.goto(path); expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', {level:1})).toBeVisible(); await noOverflow(page);
    await audit(page, path.slice(1));
  }
  await page.goto('/pagina-inexistente'); await expect(page.getByRole('heading',{name:'No encontramos esta página'})).toBeVisible();
  await page.getByRole('link',{name:'Entrar a CONTIGO',exact:true}).click(); await expect(page).toHaveURL(/\/login$/);
});

test('las rutas profundas vuelven a la tarea después del acceso', async ({ page }) => {
  await page.goto('/clinic/patient-app'); await expect(page).toHaveURL(/login\?cuenta=patient_dacio/);
  await page.getByRole('button',{name:'Entrar',exact:true}).click(); await expect(page).toHaveURL(/\/patient-app$/);
  await page.getByRole('button',{name:'Salir de CONTIGO'}).click();
  await page.goto('/clinic/demo/patient-lab'); await expect(page).toHaveURL(/login\?cuenta=patient_dacio/);
  await page.goto('/vitals'); await page.getByRole('button',{name:'Entrar',exact:true}).click(); await expect(page).toHaveURL(/\/vitals$/);
});

test('T4/T5: error, corrección, alternativa y conservación de valores', async ({ page }) => {
  await login(page); await page.getByRole('link',{name:'Registrar medición',exact:true}).click();
  await page.getByTestId('input-systolic').fill('120'); await page.getByTestId('btn-save-vitals').click();
  await expect(page.getByTestId('input-diastolic')).toBeFocused();
  await page.getByTestId('input-diastolic').fill('140'); await page.getByTestId('btn-save-vitals').click();
  await expect(page.getByText('El número de abajo debe ser menor que el de arriba. Compara ambos con tu tensiómetro y corrige el que copiaste mal.',{exact:true})).toBeVisible();
  await expect(page.getByRole('alert').filter({ hasText: 'Lectura pendiente de corrección' })).toBeVisible();
  await expect(page.getByTestId('input-diastolic')).toHaveValue('140');
  await expect(page.getByTestId('btn-confirm-vitals')).toHaveCount(0);
  await page.getByTestId('input-diastolic').fill('80'); await page.getByTestId('btn-save-vitals').click();
  await expect(page.getByTestId('measurement-review')).toContainText('120');
  await page.getByRole('button',{name:'Corregir números',exact:true}).click();
  await page.getByRole('button',{name:'Todos los campos',exact:true}).click();
  await expect(page.getByTestId('input-systolic')).toHaveValue('120'); await expect(page.getByTestId('input-diastolic')).toHaveValue('80');
  await page.getByTestId('btn-save-vitals').click(); await audit(page,'revision-medicion');
  await page.screenshot({path:test.info().outputPath('measurement-review.png'),fullPage:true});
});

test('T5: fallo de red conserva revisión y reintento usa la misma operación', async ({ page }) => {
  await login(page); await page.getByRole('button',{name:'Todos los campos',exact:true}).click();
  await page.getByTestId('input-systolic').fill('121'); await page.getByTestId('input-diastolic').fill('81');
  await page.getByTestId('btn-save-vitals').click();
  const operations: string[]=[];
  await page.route('**/measurements/pressure', async route => {
    operations.push(route.request().postDataJSON().operationId);
    if(operations.length===1) await route.abort('failed');
    else await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({id:'test-simulated-measurement'})});
  });
  await page.getByTestId('btn-confirm-vitals').click(); await expect(page.getByRole('alert').filter({hasText:'Puedes volver a intentar guardar'})).toBeVisible();
  await expect(page.getByTestId('measurement-review')).toContainText('121');
  await page.getByTestId('btn-confirm-vitals').click(); await expect(page.getByText('Medición guardada. Presión fuera del rango de referencia. Se registró un aviso para tu cuidador.',{exact:true})).toBeVisible();
  expect(operations).toHaveLength(2); expect(operations[0]).toBe(operations[1]);
});

test('T5: un gesto tiene controles equivalentes y nunca guarda por sí solo', async ({ page }) => {
  await login(page); await page.getByTestId('input-systolic').fill('122');
  const strip=page.getByTestId('measurement-gesture');
  await strip.evaluate(element => {
    const start = new Touch({identifier:1,target:element,clientX:220,clientY:100});
    const end = new Touch({identifier:1,target:element,clientX:100,clientY:102});
    element.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,touches:[start]}));
    element.dispatchEvent(new TouchEvent('touchend',{bubbles:true,touches:[],changedTouches:[end]}));
  });
  await expect(page.getByTestId('input-diastolic')).toBeVisible();
  await page.getByRole('button',{name:'Volver al número de arriba'}).click(); await expect(page.getByTestId('input-systolic')).toHaveValue('122');
  await expect(page.getByTestId('btn-confirm-vitals')).toHaveCount(0);
});

test('teclado, foco del diálogo, texto 200 % y alto contraste', async ({ page }) => {
  await login(page); const trigger=page.getByRole('button',{name:'Opciones de lectura',exact:true});
  await trigger.focus(); await page.keyboard.press('Enter');
  const dialog=page.getByRole('dialog'); await expect(dialog).toBeVisible();
  await page.getByRole('button',{name:'Texto al 200 %',exact:true}).click();
  await page.getByRole('checkbox',{name:'Alto contraste en este dispositivo',exact:true}).check();
  await page.getByRole('checkbox',{name:'Reducir animaciones',exact:true}).check();
  await noOverflow(page); await audit(page,'lectura-200-contraste');
  await page.keyboard.press('Escape'); await expect(trigger).toBeFocused();
  await noOverflow(page); await audit(page,'paciente-200-contraste');
  await page.screenshot({path:test.info().outputPath('patient-200.png'),fullPage:true});
});

test('320 px y orientación horizontal no recortan los controles', async ({ page }) => {
  await login(page);
  for(const size of [{width:320,height:740},{width:844,height:390},{width:1280,height:800}]){
    await page.setViewportSize(size); await noOverflow(page);
    await expect(page.getByRole('link',{name:'Registrar medición',exact:true})).toBeVisible();
  }
});

test('dashboard navegable y alternativas textuales', async ({ page }) => {
  await login(page,true); await audit(page,'dashboard'); await noOverflow(page);
  await page.screenshot({path:test.info().outputPath('dashboard.png'),fullPage:true});
  for(const route of ['/medications','/appointments','/clinical-profile','/vitals','/reports','/settings']){
    await page.goto(route); await expect(page.getByRole('heading',{level:1})).toBeVisible(); await noOverflow(page); await audit(page,route.slice(1));
  }
});

test('estado vacío y recuperación de carga fallida', async ({ page }) => {
  await login(page);
  await page.route('**/patients/pat_001/dashboard',async route=>{
    const response=await route.fetch(); const body=await response.json();
    await route.fulfill({response,json:{...body,today:[],appointments:[]}});
  });
  await page.reload(); await expect(page.getByText('No tienes dosis pendientes para hoy.',{exact:true})).toBeVisible();
  await expect(page.getByText('No tienes citas próximas programadas.',{exact:true})).toBeVisible();
  await page.unroute('**/patients/pat_001/dashboard');
  await page.route('**/patients/pat_001/dashboard',route=>route.fulfill({status:503,json:{message:'Prueba controlada: servidor no disponible.'}}));
  await page.reload(); await expect(page.getByRole('button',{name:'Reintentar',exact:true})).toBeVisible();
  await page.unroute('**/patients/pat_001/dashboard'); await page.getByRole('button',{name:'Reintentar',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Hola, Dacio'})).toBeVisible();
});

test('T2: SOS real llega a otro navegador con paciente y hora', async ({ page, browser },info) => {
  test.skip(info.project.name!=='desktop','Una solicitud sintética por ejecución, sin duplicarla por tamaño.');
  const caregiver=await browser.newContext({baseURL:info.project.use.baseURL}); const panel=await caregiver.newPage();
  try {
    await login(panel,true); await login(page);
    const response=page.waitForResponse(r=>r.url().endsWith('/alerts/sos')&&r.request().method()==='POST');
    await page.getByTestId('patient-sos').click(); const sent=await response; expect(sent.status()).toBeLessThan(300);
    const alert=await sent.json();
    await expect(page.getByRole('heading',{name:'SOS enviado',exact:true})).toBeVisible();
    await expect(page.getByTestId('sos-dialog').locator('input,textarea')).toHaveCount(0);
    const received=panel.locator(`[data-alert-id="${alert.id}"]`); await expect(received).toContainText('Dacio Ramos');
    expect(Date.parse((await received.locator('time').getAttribute('datetime'))!)).toBe(Date.parse(alert.timestamp));
    await page.getByTestId('sos-close').click(); await expect(page.getByTestId('patient-sos')).toBeFocused();
  } finally {await caregiver.close();}
});

test('T1: confirmación de toma y corrección cancelable con datos controlados', async ({ page }) => {
  let fixture: PatientView;
  let writes = 0;
  await page.route('**/patients/pat_001/dashboard', async route => {
    const response = await route.fetch();
    if (!fixture) {
      fixture = await response.json();
      fixture.today = [{ ...fixture.today[0], status: 'PENDING' }];
    }
    await route.fulfill({ response, json: fixture });
  });
  await page.route('**/doses/*/responses', async route => {
    writes++;
    expect(route.request().postDataJSON().response).toBe('TAKEN');
    fixture.today[0].status = 'TAKEN';
    await route.fulfill({ status: 200, json: fixture.today[0] });
  });
  await login(page);
  await expect(page.getByText('Foto de referencia', { exact: true })).toBeVisible();
  await page.getByTestId('dose-taken').click();
  await expect(page.getByRole('status').filter({ hasText: 'registraste que la tomaste' })).toBeFocused();
  await page.getByRole('button', { name: 'Revisar mi respuesta', exact: true }).click();
  await expect(page.getByText('Toma confirmada', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Corregir respuesta de/ }).click();
  await expect(page.getByRole('textbox', { name: /Motivo de la corrección/ })).toBeFocused();
  await page.getByRole('button', { name: 'Cancelar corrección', exact: true }).click();
  await expect(page.getByRole('button', { name: /Corregir respuesta de/ })).toBeFocused();
  expect(writes).toBe(1);
});

test('sin conexión conserva lo escrito y ofrece aviso por texto', async ({ page, context }) => {
  await login(page);
  await page.getByTestId('input-systolic').fill('123');
  await context.setOffline(true);
  await expect(page.getByText('Sin conexión a internet.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Todos los campos', exact: true }).click();
  await expect(page.getByTestId('input-systolic')).toHaveValue('123');
  await context.setOffline(false);
  await expect(page.getByText('Sin conexión a internet.', { exact: true })).toHaveCount(0);
  await expect(page.getByTestId('input-systolic')).toHaveValue('123');
});

test('T5: guardar con teclado persiste en el servidor y se consulta desde el cuidador', async ({ page, browser }, info) => {
  test.skip(info.project.name !== 'desktop', 'Una lectura sintética por ejecución local.');
  const caregiver = await browser.newContext({ baseURL: info.project.use.baseURL });
  const panel = await caregiver.newPage();
  try {
    await login(page);
    await page.getByTestId('input-systolic').focus();
    await page.keyboard.type('123'); await page.keyboard.press('Enter');
    await expect(page.getByTestId('input-diastolic')).toBeFocused();
    await page.keyboard.type('82'); await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: '¿Los valores son correctos?' })).toBeFocused();
    await page.keyboard.press('Tab'); await expect(page.getByTestId('btn-confirm-vitals')).toBeFocused();
    const response = page.waitForResponse(r => r.url().endsWith('/measurements/pressure') && r.request().method() === 'POST');
    await page.keyboard.press('Enter');
    const saved = await response; expect(saved.status()).toBeLessThan(300);
    const record = await saved.json(); expect(record.id).toBeTruthy();
    await expect(page.getByText('Medición guardada. Presión fuera del rango de referencia. Se registró un aviso para tu cuidador.', { exact: true })).toBeFocused();
    await login(panel, true);
    const refreshed = panel.waitForResponse(r => r.url().endsWith('/patients/pat_001/dashboard'));
    await panel.reload(); const data = await (await refreshed).json();
    expect(data.pressures.some((p: { id: string; systolic: number; diastolic: number }) => p.id === record.id && p.systolic === 123 && p.diastolic === 82)).toBe(true);
    await panel.goto('/vitals');
    await expect(panel.getByRole('table', { name: 'Lecturas de presión y pulso' })).toContainText('123/82');
  } finally { await caregiver.close(); }
});
