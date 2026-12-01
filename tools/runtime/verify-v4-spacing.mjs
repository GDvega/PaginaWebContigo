import {chromium} from '../../frontend/node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';
const out = new URL('../../output/final-2026-12-01/text-spacing.json',import.meta.url);
const browser = await chromium.launch({channel:'chrome',headless:true});
const report = {method:'Espaciado WCAG 1.4.12: líneas 1.5, párrafos 2em, letras .12em, palabras .16em; Chrome a 320px y 1280px. Inspección geométrica de controles y desplazamiento horizontal de página.',complete:false,checks:[]};
try{
  for(const width of [320,1280]){
    const page=await browser.newPage({viewport:{width,height:900}});
    await page.goto('http://127.0.0.1:3001/login?cuenta=patient_dacio');
    await page.getByRole('button',{name:'Entrar',exact:true}).click();
    await page.getByRole('heading',{name:'Hola, Dacio'}).waitFor();
    const spacing='* {line-height:1.5 !important;letter-spacing:.12em !important;word-spacing:.16em !important} p {margin-bottom:2em !important}';
    await page.addStyleTag({content:spacing});
    for(const state of ['paciente','lectura','texto-200','formulario-completo','revision']){
      if(state==='lectura') await page.getByRole('button',{name:'Opciones de lectura',exact:true}).click();
      if(state==='texto-200'){await page.getByRole('button',{name:'Texto al 200 %',exact:true}).click();await page.keyboard.press('Escape');}
      if(state==='formulario-completo') await page.getByRole('button',{name:'Todos los campos',exact:true}).click();
      if(state==='revision'){await page.getByTestId('input-systolic').fill('120');await page.getByTestId('input-diastolic').fill('80');await page.getByTestId('btn-save-vitals').click();}
      const metrics=await page.evaluate(()=>({pageWidth:document.documentElement.scrollWidth,viewport:innerWidth,clipped:[...document.querySelectorAll('button,input,select')].filter(e=>e.getClientRects().length && !e.closest('[inert]') && e.scrollWidth>e.clientWidth+2).map(e=>e.textContent||e.getAttribute('aria-label')||e.id)}));
      report.checks.push({width,state,...metrics});
      if(metrics.pageWidth>width+1 || metrics.clipped.length) throw Error('Revisar '+state+' a '+width+'px');
    }
    await page.close();
  }
  report.complete=true;
}catch(error){report.error=error.message;process.exitCode=1;}
finally{await browser.close();await fs.writeFile(out,JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
