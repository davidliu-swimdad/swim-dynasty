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
 assert(await p.isDisabled('[data-action=call]'));assert.equal(await p.innerText('#call-count'),before);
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
 await checkCareer(browser,url,lang);
 }
 }catch(e){console.error(e);process.exitCode=1}finally{await browser?.close();server.close()}
})

async function checkCareer(browser,url,lang){
 const c=await browser.newContext({viewport:{width:lang==='zh'?320:390,height:800}});
 const p=await c.newPage(),q=await c.newPage(),errors=[];
 for(const page of [p,q]){
 page.setDefaultTimeout(5000);page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.on('dialog',async d=>{await d.accept()})
 }
 const training=url+'training.'+lang+'.html', school=url+'school.html?lang='+lang;
 const hours=page=>page.evaluate(()=>CoachEnergy.remaining('2026-06-15'));
 await p.goto(school);await p.waitForSelector('#accept');await q.goto(school);await q.waitForSelector('#propose');
 await p.click('#accept');const after=await hours(p);await q.click('#propose');
 assert.match(await q.innerText('#status'),/未扣工时|no coaching hours charged/);
 assert.equal(await hours(q),after);assert.equal(await q.evaluate(()=>SchoolOffice.get('demo',2026).status),'signed');
 await p.evaluate(()=>localStorage.clear());await p.reload();await p.waitForSelector('#accept');
 await p.evaluate(()=>{const k='swim-dynasty-school-office-v1',all=JSON.parse(localStorage.getItem(k));all.demo[2026].school.budget=1900000;localStorage.setItem(k,JSON.stringify(all))});
 const h0=await hours(p);
 await p.click('#accept');assert.match(await p.innerText('#status'),/核对新方案|Review the current terms/);
 assert.equal(await hours(p),h0);assert.equal(await p.evaluate(()=>SchoolOffice.get('demo',2026).status),'negotiating');
 await p.click('#accept');assert.equal(await p.evaluate(()=>SchoolOffice.get('demo',2026).status),'signed');
 console.log(lang,'#61 stale school terms refused without charging, refreshed terms accepted');
 await p.evaluate(()=>localStorage.clear());
 await p.goto(url+'recruit.html?lang='+lang);await p.waitForSelector('#candidates [data-person]');
 const expand=()=>p.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));
 const btn=p.getByRole('button',{name:/Offer retention terms|提出留队方案/}).first();
 await expand();await btn.waitFor();
 const h1=await hours(p);
 const bonus=btn.locator('..').locator('input').nth(1);
 await bonus.fill('1000.005');await btn.click();
 assert.match(await btn.locator('..').locator('[role=status]').innerText(),/美分|in cents/);
 assert.equal(await hours(p),h1);
 assert.equal(await p.evaluate(()=>Object.keys(Dynasty.state().schools.demo.retentionTalks?.[2026]||{}).length),0);
 await bonus.fill('10001');await btn.click();assert.equal(await hours(p),h1);
 await bonus.fill('2000');await btn.click();assert.equal(await hours(p),h1-2);
 const getRetention=()=>p.evaluate(()=>Object.values(Dynasty.state().schools.demo.retentionTalks[2026])[0]);
 const deal=await getRetention();assert.equal(deal.bonus,2000);
 await p.evaluate(()=>Dynasty.recordMajorLineup('demo','conference','2026-06-15',['b'],[]));
 await p.reload();await p.waitForSelector('#candidates [data-person]');assert.deepEqual(await getRetention(),deal);
 await expand();const counselor=p.getByRole('button',{name:/心理支持|Support conversation/}).first();
 await counselor.click();assert.equal(await hours(p),h1-4);
 await p.reload();await p.waitForSelector('#candidates [data-person]');
 assert.equal(await p.evaluate(()=>Dynasty.state().schools.demo.athletes.b.mind.sessions),1);
 assert.equal(await hours(p),h1-4);
 console.log(lang,'#62 demo retention & counseling, 4h total after reload');

 // Exercise the same enrollment path as a real external pool with year-only evidence.
 const receipt=await p.evaluate(()=>{
  localStorage.clear();
  const D=Dynasty;localStorage.setItem(D.key,JSON.stringify({version:1,date:'2027-06-14',activeSchool:'demo',schools:{demo:{athletes:{},trained:[],rested:[]}}}));
  const pool=Array.from({length:8},(_,i)=>({id:'fiction-'+i,name:'Candidate '+i,entryYear:2025,originalSchool:'Example',rosterGrade:'SO',rosterYear:'2026-27',seenSeasons:['30'],marks:[{event:'100 Free',seconds:50,date:'2026-12-01',relay:false}]}));
  D.registerTransferFunding({schools:[],externalTransferPool:pool});D.advance();
  const target=Object.values(D.state().transferPortal)[0].personId;
  D.offerTransfer(target,'demo',D.state().date,70000,70000,100000,1500);
  D.syncDate('2027-08-16');D.advance();return D.state().commitments.demo[target];
 });
 assert.equal(receipt.entryDate,'2025-09-01');assert.equal(receipt.annualBonus,1500);
 console.log(lang,'#60 external transfer eligibility and aid');

 // A separate two-team fixture places the season directly on settlement day.
 await p.evaluate(()=>{
  localStorage.clear();sessionStorage.clear();
  const packs=['stanford','texas'].map((id,j)=>{
   const roster=Array.from({length:6},(_,i)=>({id:id+i,name:'Swimmer '+j+i,discipline:'swimming',year:'Freshman'}));
   const results=roster.flatMap(({id},i)=>[50,100,200].map(d=>({id,event:d+' Free',course:'SCY',seconds:d*0.48+i+j,date:'2026-05-01',relay:false})));
   return {member:'season.json',pack:{id,name:id,version:'qa',schema:1,kind:'season',start:'2029-03-19',schedule:[],staff:[],commitments:[],roster,results,history:results}};
  });
  localStorage.setItem('swim-dynasty-active-season-v1',JSON.stringify(packs[0].pack));
  sessionStorage.setItem('swim-dynasty-pack-catalog',JSON.stringify(packs));
 });
 const showMeet=async()=>{await p.waitForSelector('main:not([inert])');await p.click('[data-view=meet]')};
 await p.goto(training);await showMeet();
 await p.click('[data-ncaa-auto]');await p.waitForFunction(()=>/已生成排阵|Lineup generated/.test(document.getElementById('msg').textContent));
 const relay=p.locator('[data-ncaa-event="400 Free Relay"]');
 await relay.first().evaluate(el=>el.closest('details').open=true);
 const legs=await relay.evaluateAll(xs=>xs.map(x=>x.value));assert.equal(legs.length,4);assert(legs[0]);
 await relay.nth(0).selectOption(legs[1]);await relay.nth(1).selectOption(legs[0]);
 const trySettle=async()=>{await p.click('[data-ncaa-settle]');await p.waitForFunction(()=>/未保存的修改|Save your edited lineup/.test(document.querySelector('[data-ncaa-feedback]')?.textContent))};
 await trySettle();
 await p.evaluate(()=>{window.originalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(){throw Error('QA quota')}})
 await p.click('[data-ncaa-save]');await p.waitForFunction(()=>/无法保存排阵|Could not save the lineup/.test(document.querySelector('[data-ncaa-feedback]')?.textContent));
 await p.evaluate(()=>{IDBObjectStore.prototype.put=window.originalPut});await trySettle();
 await p.click('[data-ncaa-save]');await p.waitForFunction(()=>/排阵已保存|Lineup saved/.test(document.getElementById('msg').textContent));
 await p.reload();await showMeet();assert.equal(await relay.first().inputValue(),legs[1]);await p.click('[data-ncaa-settle]');
 await p.waitForSelector('#ncaaSaved table');await p.reload();await showMeet();await p.waitForSelector('#ncaaSaved table');assert.equal(await p.locator('[data-ncaa-settle]').count(),0);
 console.log(lang,'#63 changed relay blocked before save and after storage failure, retry persisted through settlement & reload');
 assert.deepEqual(errors,[]);await c.close();
}
