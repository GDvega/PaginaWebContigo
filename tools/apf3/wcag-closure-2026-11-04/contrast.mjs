/** Review historical axe incomplete colour-contrast nodes with conservative, per-node rendered backgrounds. */
import {chromium} from '../node_modules/playwright/index.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const root=path.resolve(import.meta.dirname,'../../..');
const output=path.join(root,'output/wcag-closure-2026-11-04/contrast');
await fs.mkdir(output,{recursive:true});
const baseUrl=process.argv[2]??'http://127.0.0.1:3001';
if(!/^http:\/\/(127\.0\.0\.1|localhost):3001$/.test(baseUrl))throw Error('Only local development server port3001 is allowed.');
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext({viewport:{width:1280,height:960},locale:'es-PE',deviceScaleFactor:1,reducedMotion:'reduce'});
const page=await context.newPage();
const captureSession=await context.newCDPSession(page);
const report={metadata:{date:new Date().toISOString(),baseUrl,browser:await browser.version(),playwright:require('playwright/package.json').version,method:'Original CDP document-coordinate clip, temporary foreground-only transparency/visibility probe, exact inline-style restoration, per-pixel conservative sRGB contrast over text-layout bounding rectangles expanded1pixel. Each node is measured separately.',historicalSource:'output/apf3/evidence/after/audit.json',limitations:['Not Stark and not a complete WCAG audit.','A minimum over text-layout rectangles is conservative: failing this bound does not establish a failure at glyph pixels.','No antialiasing text pixels are used to estimate the foreground. CSS computed ink is composited over rendered background pixels.','Ancestor opacity below1 or text clipping/overlap prevents an unqualified pass.','No participant, screen-reader or native zoom claim.'],sourceFiles:{}},screens:[],nodes:[]};
for(const file of ['frontend/src/features/auth/LoginPage.tsx','frontend/src/components/ui/MedicationImage.tsx','frontend/src/features/vitals/TrendPlot.tsx','frontend/src/styles/index.css'])report.metadata.sourceFiles[file]=crypto.createHash('sha256').update(await fs.readFile(path.join(root,file))).digest('hex');
const rel=file=>path.relative(root,file).replaceAll('\\','/');
async function ready(){await page.locator('main h1').waitFor();await page.waitForTimeout(160);}
async function actor(id,route){
  await page.goto(baseUrl+'/login');
  await page.locator('main h1').waitFor();
  const switchAccount=page.getByRole('button',{name:'Cerrar sesión y usar otra cuenta',exact:true});
  if(await switchAccount.count())await switchAccount.click();
  await page.getByText('Cambiar cuenta de prueba',{exact:true}).click();
  await page.getByTestId('login-'+id).click();
  await page.getByRole('button',{name:'Entrar',exact:true}).click();
  await page.waitForURL('**'+(id==='patient_dacio'?'/patient-app':'/dashboard'));
  if(new URL(page.url()).pathname!==route)await page.goto(baseUrl+route);
  await ready();
}
async function tab(name){await page.getByRole('navigation',{name:'Navegación del paciente'}).getByRole('button',{name,exact:true}).click();await ready();}
async function measureScreen(id,locator,expected){
  const count=await locator.count();
  const original=path.join(output,id+'-original-page.png');await page.screenshot({path:original,fullPage:true,animations:'disabled'});
  report.screens.push({id,url:page.url(),expectedHistoricalNodeCount:expected,currentNodeCount:count,viewport:page.viewportSize(),original:rel(original)});
  for(let i=0;i<count;i++){
    const target=locator.nth(i);
    await target.evaluate(el=>el.scrollIntoView({block:'center',inline:'center'}));await page.waitForTimeout(90);
    const prefix=id+'-node-'+String(i+1).padStart(2,'0');
    const originalElement=path.join(output,prefix+'-original.png'),probe=path.join(output,prefix+'-background-probe.png'),restored=path.join(output,prefix+'-restored.png');
    const measured=await target.evaluate(el=>{
      const s=getComputedStyle(el),r=el.getBoundingClientRect(),anc=[];
      const ranges=[];const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
      while(walker.nextNode())if(walker.currentNode.textContent.trim()){
        const range=document.createRange();range.selectNodeContents(walker.currentNode);
        for(const box of range.getClientRects())ranges.push({x:box.x-r.x,y:box.y-r.y,width:box.width,height:box.height});
      }
      for(let x=el;x;x=x.parentElement){const c=getComputedStyle(x);anc.push({tag:x.tagName,opacity:c.opacity,background:c.backgroundColor,backgroundImage:c.backgroundImage,blend:c.mixBlendMode});}
      const points=ranges.flatMap(box=>[[r.x+box.x+box.width/2,r.y+box.y+box.height/2],[r.x+box.x+Math.min(2,box.width/3),r.y+box.y+Math.min(2,box.height/3)],[r.x+box.x+box.width-Math.min(2,box.width/3),r.y+box.y+box.height-Math.min(2,box.height/3)]]);
      const overlap=points.map(([x,y])=>{const at=document.elementFromPoint(x,y);return {x,y,tag:at?.tagName,text:at?.textContent?.trim().slice(0,80),withinTarget:!!at&&(at===el||el.contains(at))};});
      const activeDialog = document.querySelector('dialog[open], [role="dialog"][aria-modal="true"], .MuiDialog-root [role="dialog"]');
      const hiddenByModal = !!activeDialog && !activeDialog.contains(el) && !!el.closest('[aria-hidden="true"]');
      return {hiddenByModal,text:el.textContent?.trim(),tag:el.tagName,html:el.outerHTML,color:s.color,fill:s.fill,fontSize:s.fontSize,fontWeight:s.fontWeight,textOpacity:s.opacity,rect:{x:r.x,y:r.y,width:r.width,height:r.height},pageX:r.x+scrollX,pageY:r.y+scrollY,textLayoutRectangles:ranges,ancestors:anc,pointHits:overlap};
    });
    async function captureTarget(file) {
      const capture=await captureSession.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:true,clip:{x:measured.pageX,y:measured.pageY,width:measured.rect.width,height:measured.rect.height,scale:1}});
      await fs.writeFile(file,Buffer.from(capture.data,'base64'));
    }
    await captureTarget(originalElement);
    // The probe removes only the ink (and decorative foreground descendants) of this target. Backgrounds/images/layout remain unchanged.
    const computedBefore=await target.evaluate(el=>[el,...el.querySelectorAll('*')].map(x=>{const s=getComputedStyle(x);return [s.color,s.fill,s.stroke,s.opacity,s.webkitTextFillColor,s.textShadow];}));
    const previous=await target.evaluate(el=>{
      const elements=[el,...el.querySelectorAll('*')];const old=elements.map(x=>x.getAttribute('style'));
      elements.forEach(x=>{x.style.setProperty('color','transparent','important');x.style.setProperty('-webkit-text-fill-color','transparent','important');x.style.setProperty('fill','transparent','important');x.style.setProperty('stroke','transparent','important');x.style.setProperty('text-shadow','none','important');if(el.tagName==='tspan')x.style.setProperty('opacity','0','important');});
      return old;
    });
    let fullSvgProbe;
    try{
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await captureTarget(probe);
    }
    finally{await target.evaluate((el,old)=>[el,...el.querySelectorAll('*')].forEach((x,j)=>old[j]===null?x.removeAttribute('style'):x.setAttribute('style',old[j])),previous);}
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await captureTarget(restored);
    const [first,last]=await Promise.all([fs.readFile(originalElement),fs.readFile(restored)]);
    const inlineStylesRestored=await target.evaluate((el,old)=>[el,...el.querySelectorAll('*')].every((x,j)=>x.getAttribute('style')===old[j]),previous);
    const computedAfter=await target.evaluate(el=>[el,...el.querySelectorAll('*')].map(x=>{const s=getComputedStyle(x);return [s.color,s.fill,s.stroke,s.opacity,s.webkitTextFillColor,s.textShadow];}));
    const computedStylesRestored=JSON.stringify(computedBefore)===JSON.stringify(computedAfter);
    report.nodes.push({computedStylesRestored,id:prefix,screen:id,...measured,foregroundProperty:measured.tag==='tspan'?'fill':'color',original:rel(originalElement),backgroundProbe:rel(probe),backgroundFullPage:fullSvgProbe?rel(fullSvgProbe):null,restored:rel(restored),inlineStylesRestored,restoredBytesEqual:crypto.createHash('sha256').update(first).digest('hex')===crypto.createHash('sha256').update(last).digest('hex')});
    console.log(prefix+' '+measured.text.slice(0,50));
  }
  await fs.writeFile(path.join(output,'raw-measurements.json'),JSON.stringify(report,null,2));
}
async function incomplete(id) {
  await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
  const targets=await page.evaluate(async()=>{
    const result=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});
    return result.incomplete.filter(r=>r.id==='color-contrast').flatMap(r=>r.nodes.map(n=>n.target.join(' ')));
  });
  for(const [index,target] of targets.entries())await measureScreen(id+'-target-'+index,page.locator(target),1);
  report.screens.push({id,reviewedIncompleteTargets:targets.length});
}
try {
  for(const route of ['/landing','/clinic']){await page.goto(baseUrl+route);await ready();await incomplete(route.slice(1));}
  await actor('patient_dacio','/patient-app');
  await page.getByRole('button',{name:'Opciones de lectura',exact:true}).click();await incomplete('reading');await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Comunicarme',exact:true}).click();
  await page.getByRole('button',{name:'Prefiero comunicarme por escrito',exact:true}).click();
  await page.getByRole('button',{name:'Mostrar mensaje grande',exact:true}).click();await incomplete('communication-large');
  await page.getByRole('button',{name:'Escribir una respuesta',exact:true}).click();await incomplete('communication-response');await page.keyboard.press('Escape');
  let fail=true;
  await page.route('**/alerts/sos',route=>route.fulfill(fail?{status:503,json:{message:'Fallo controlado de contraste'}}:{json:{id:'contrast-fixture',patientId:'pat_001',type:'PANIC_BUTTON',patientName:'Dacio Ramos',timestamp:new Date().toISOString(),severity:'CRITICAL',isResolved:false}}));
  await page.getByTestId('patient-sos').click();await page.getByRole('button',{name:'Reintentar envío',exact:true}).waitFor();await incomplete('sos-error');
  fail=false;await page.getByRole('button',{name:'Reintentar envío',exact:true}).click();await page.getByRole('heading',{name:'SOS enviado',exact:true}).waitFor();await incomplete('sos-confirmation');await page.keyboard.press('Escape');
  await actor('caregiver_demo','/dashboard');await incomplete('dashboard');
  await page.goto(baseUrl+'/vitals');await ready();await page.locator('table').waitFor();await incomplete('vitals');
  await page.goto(baseUrl+'/dashboard');await ready();await page.locator('summary').filter({hasText:'Mi cuenta'}).click();await page.getByTestId('link-patient').click();await page.getByRole('dialog').waitFor();await incomplete('pairing');
  report.complete=true;
} catch(error){report.fatal={message:error.message};process.exitCode=1;}
finally {report.metadata.finishedAt=new Date().toISOString();await fs.writeFile(path.join(output,'raw-measurements.json'),JSON.stringify(report,null,2));await browser.close();}
if(report.complete)execFileSync(process.env.CONTIGO_AUDIT_PYTHON || 'C:/Users/vegac/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe',[path.join(import.meta.dirname,'contrast.py')],{cwd:root,stdio:'inherit'});
