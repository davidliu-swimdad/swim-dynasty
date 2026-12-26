// From repository root with Playwright and Chrome. Uses isolated contexts and fictional records.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('http'),fs=require('fs');
const server=http.createServer((req,res)=>{
 const file=decodeURI(req.url.split('?')[0].slice(1))||'index.html';
 if(!/^(?:[\w.-]+\.(?:html|css|js)|docs\/[\w.-]+\.html|packs\/complete-16\.zip)$/.test(file)||!fs.existsSync(file)){res.writeHead(404).end();return}
 res.setHeader('Content-Type',({js:'text/javascript',html:'text/html',css:'text/css'})[file.split('.').pop()]||'application/octet-stream');fs.createReadStream(file).pipe(res)
});
server.listen(0,'127.0.0.1',async()=>{
 let browser;
 try{
 const url='http://127.0.0.1:'+server.address().port+'/';
 browser=await chromium.launch({channel:'chrome',headless:true});
 for(const lang of ['zh','en']){
 const c=await browser.newContext({viewport:{width:lang==='zh'?320:390,height:800}});
 const p=await c.newPage(),q=await c.newPage(),errors=[],dialogs=[];
 for(const page of [p,q]){
 page.setDefaultTimeout(5000);page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.on('dialog',async d=>{dialogs.push(d.message());await d.accept()})
 }
 const training=url+'training.'+lang+'.html';
 await p.goto(training);await p.waitForSelector('main:not([inert])');
 await q.goto(training);await q.waitForSelector('main:not([inert])');
 await q.click('[data-view=squads]');await q.click('[data-count="3"]');
 await q.waitForSelector('[data-count="3"][aria-pressed=true]');
 await p.click('#advanceFour');await p.waitForSelector('main[inert]');assert(dialogs.length);
 await p.reload();await p.click('[data-view=squads]');await p.waitForSelector('[data-count="3"][aria-pressed=true]');
 console.log(lang,'stale rejected');
 await p.goto(training+'?quick=1');await p.waitForSelector('[data-taper]');
 const set=async n=>p.evaluate(n=>{let r=document.querySelector('[data-load=recovery]');if(r){r.value=0;r.dispatchEvent(new Event('input',{bubbles:true}))}let t=document.querySelector('[data-load=speed]');t.value=n;t.dispatchEvent(new Event('input',{bubbles:true}))},n);
 await set(22);await p.click('[data-taper]');await set(14);await p.waitForFunction(async()=>{const db=await new Promise(r=>{const req=indexedDB.open('swim-dynasty-quick-demo-db');req.onsuccess=()=>r(req.result)});try{return await new Promise(r=>{const req=db.transaction('seasons').objectStore('seasons').getAll();req.onsuccess=()=>r(req.result.some(x=>x.training?.groups[0]?.load.speed===14))})}finally{db.close()}});await p.reload();await p.click('[data-view=training]');assert.equal(await p.inputValue('[data-load=speed]'),'14');
 await p.click('#advance');await p.click('[data-view=training]');assert.equal(await p.inputValue('[data-load=speed]'),'22');console.log(lang,'taper restored');
 await p.goto(url+'recruit.html?lang='+lang);
 await p.waitForSelector('#candidates [data-person]');
 await p.evaluate(()=>Dynasty.syncDate('2026-08-17'));await p.reload();
 await p.click('#candidates [data-person]');const before=await p.innerText('#call-count');
 await p.click('[data-action=call]');assert.equal(await p.innerText('#call-count'),before);
 assert.match(await p.innerText('#detail-status'),/暂停期|shutdown/);
 await p.evaluate(()=>Dynasty.syncDate('2026-08-24'));await p.reload();
 await p.click('#candidates [data-person]');await p.click('[data-action=call]');
 assert.equal(+await p.innerText('#call-count'),+before+1);console.log(lang,'shutdown then resume');
 await q.evaluate(()=>BundleImport.saveRecruiting({schools:[{id:'demo',name:'Demo'}],people:[{id:'unique',name:'Local One'}]}));
 await p.goto(url+'profile-editor.html?lang='+lang);await p.waitForSelector('#kind:enabled');await p.selectOption('#kind','recruit');await p.waitForSelector('#person option[value=unique]',{state:'attached'});console.log(lang,'local recruit');
 await p.evaluate(async()=>{await navigator.serviceWorker.ready});await c.setOffline(true);
 await p.goto(url+(lang==='zh'?'index':'en')+'.html');await p.click('a[href="docs/design.'+lang+'.html"]');await p.click('a[href*="#2029"]');
 assert(await p.locator('h3:target').count());assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.click('nav a[href^="design"]');await p.click('a[href^="SKILLS"]');assert(await p.locator('main h1').count());console.log(lang,'offline help');
 assert.deepEqual(errors,[]);await c.close()
 }
 }catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
})
