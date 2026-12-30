'use strict';
const english=new URLSearchParams(location.search).get('lang')==='en';document.documentElement.lang=english?'en':'zh-CN';document.title=english?'Swim Dynasty · Recruiting':'Swim Dynasty · 招募';
const T=(zh,en)=>english?en:zh, el=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), money=n=>(n<0?'-$':'$')+Math.round(Math.abs(n||0)).toLocaleString('en-US');
const demo={schoolCosts:{'Demo University':{state:'CA',resident:40000,nonresident:70000}},schools:[{id:'demo',name:'Demo University',roster:[{id:'a',name:'Demo Senior',year:'Senior',discipline:'swimming'},{id:'b',name:'Demo Junior',year:'Junior',discipline:'swimming'}],history:[{id:'a',event:'100 Free',seconds:50,date:'2026-01-01',course:'SCY'},{id:'b',event:'200 Back',seconds:117,date:'2026-01-01',course:'SCY'}],recruits2027:[]}],people:[{id:'d1',name:'Demo Candidate A',marks:[{event:'100 Free',seconds:49,date:'2026-02-01',course:'SCY'}]},{id:'d2',name:'Demo Candidate B',marks:[{event:'200 Back',seconds:115,date:'2026-02-01',course:'SCY'}]},{id:'d3',name:'Demo Candidate C',marks:[{event:'100 Free',seconds:49.5,date:'2026-02-01',course:'SCY'}]}]};
const storage='swim-dynasty-recruit-v2', dataKey='swim-dynasty-recruit-data-v2';let data=demo,state,referencePeople=demo.people;let db;let savedRevision=localStorage.getItem(storage),shownCalendar=null;
const defaultState=()=>({date:'2026-06-15',school:data.schools[0].id,energy:10,operating:20000,people:{},members:{},visits:{},buffers:{},log:[]});
function openDB(){return new Promise((resolve,reject)=>{let q=indexedDB.open('swim-dynasty-recruit-data',1);q.onupgradeneeded=()=>q.result.createObjectStore('data');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)})}
function dbop(mode,value){return new Promise((resolve,reject)=>{let tx=db.transaction('data',mode==='get'?'readonly':'readwrite'),store=tx.objectStore('data'),q=mode==='get'?store.get(dataKey):mode==='delete'?store.delete(dataKey):store.put(value,dataKey);q.onsuccess=()=>{if(mode==='get')resolve(q.result)};tx.oncomplete=()=>{if(mode!=='get')resolve()};tx.onerror=()=>reject(tx.error)})}
const school=()=>data.schools.find(s=>s.id===state.school)||data.schools[0], person=id=>data.people.find(p=>p.id===id);function ps(id){state.people[state.school]??={};return state.people[state.school][id]??={calls:0,interest:'new',offered:false,committed:false}}
function save(){localStorage.setItem(storage,JSON.stringify(state));savedRevision=localStorage.getItem(storage)}function currentTab(){if(!state)return false;if(localStorage.getItem(storage)!==savedRevision){fail('另一个标签页已更新招募存档，请刷新后再操作。','Recruiting was changed in another tab. Refresh before continuing.');return false}if(shownCalendar!==null&&Dynasty.calendarStamp()!==shownCalendar){fail('共享赛历或执教学校已变化，请刷新后再操作。','The shared calendar or active school changed. Refresh before continuing.');return false}return true}function note(a,b){state.log.unshift({date:state.date,zh:a,en:b});state.log.length=Math.min(100,state.log.length)}
function fit(p,g=gaps()){return Object.values(best(p.marks)).filter(m=>(g[m.event]||[]).some(x=>m.seconds<=x.t)).map(m=>m.event)}
function cost(p){let c=data.schoolCosts?.[school().name];if(!c)return 70000;return p.locationState&&p.locationState===c.state?c.resident:c.nonresident}
function fmt(t){return t>=60?Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0'):Number(t).toFixed(2)}
function resolutionIndex(world){
 const resolved=new Map(Object.entries({...world.recruitSolo?.decisions,...world.recruitAI?.decisions}));
 for(const [team,people] of Object.entries(world.commitments||{})){
  for(const id of Object.keys(people))resolved.set(id,team);
 }
 return resolved;
}
function decisionRequestWeek(prospect,date){
 const week=CoachEnergy.week(date);
 return prospect.lastDecisionWeek===week?null:week;
}
function tuitionLabel(a,estimate){
 const audit=a.tuitionResidency;
 if(estimate.rate==='same-rate')return T('统一学费','Single tuition rate')+(audit?.hometown?' · '+esc(audit.hometown):'');
 if(estimate.rate==='resident')return T('州内资格已核实','Verified in-state tuition');
 if(audit?.status==='verified-nonresident'&&audit.source)return T('州外资格已核实','Verified out-of-state tuition');
 if(audit?.hometown)return (audit.hometownState&&audit.hometownState===data.schoolCosts?.[school().name]?.state?T('本州家乡，资格待核','In-state hometown · residency unverified'):T('仅核实家乡','Hometown only'))+' · '+esc(audit.hometown)+' · '+T('暂按州外价','Out-of-state estimate');
 return T('州内资格待核，暂按州外价','Residency unverified · out-of-state estimate');
}
function expireOffers(){
 const world=Dynasty.state(),resolved=resolutionIndex(world);
 let changed=false;
 for(const [team,entries] of Object.entries(state.people))for(const [id,p] of Object.entries(entries)){
  if(!p.offered||p.committed)continue;
  const decision=resolved.get(id),name=(person(id)||referencePeople.find(x=>x.id===id))?.name||id;
  if(decision&&decision!==team)note(name+' 已选择其他去向，释放报价预留。',name+' chose another destination; offer reservation released.');
  else if(!CoachFinance.offerOpen(p,world,state.date))note(name+' 的报价已失效，释放奖学金预留。',name+"'s offer is closed; scholarship funds released.");
  else continue;
  p.offered=false;
  delete p.bonus;
  delete p.deadline;
  p.interest='unsure';
  changed=true;
 }
 if(changed)save();
}
function renderCredit(){
 const box=el('bridge'),team=state.school,date=state.date,y=CoachFinance.period(date);
 const active=Dynasty.state().activeSchool||'demo';
 box.hidden=team!==active;
 if(box.hidden)return;
 const book=Dynasty.state().credit?.[team]?.[y];
 box.innerHTML='<summary>'+T('校方短期授信 · 待还 ','Department credit · Outstanding ')+money(book?.debt||0)+'</summary>';
 const category=document.createElement('select'),amount=document.createElement('input'),result=document.createElement('p'),button=document.createElement('button');
 for(const [id,zh,en] of [['visits','访校','Visits'],['retention','留队','Retention'],['payroll','工资','Payroll'],['equipment','设备','Equipment'],['travel','差旅','Travel'],['aid','奖学金','Aid'],['support','队员支持','Athlete support'],['other','其他','Other']])category.add(new Option(T(zh,en),id));
 category.setAttribute('aria-label',T('用途','Purpose'));
 amount.type='number';amount.min=0;amount.value=0;
 const label=document.createElement('label');
 label.append(T('本季待支付金额（填 0 可补赤字）','Current expense (0 to cover deficit)'),amount);
 button.textContent=T('申请借款','Request loan');
 box.append(category,label,result,button);
 const balances=()=>[budgetFor(y).remaining,budgetFor(y+1).remaining];
 const quote=()=>[2,4,8].map(h=>Dynasty.expenseQuote(Dynasty.state(),team,date,h,amount.valueAsNumber,balances(),category.value)).find(Boolean);
 function preview(){
  const q=quote();
  button.disabled=!q;button.dataset.principal=String(q?.principal);
  result.textContent=T('本季可用 ','Available ')+money(balances()[0])+' · '+(q?
   T('借款及下季预留 ','Loan and next-year hold ')+money(q.principal)+' · '+q.hours+T(' 主教练小时。借款到账后另行支付。',' head hours. Pay the expense separately.'):
   T('无缺口或超过信用及下季预算。','No shortfall or insufficient credit or future funds.'));
 }
 amount.oninput=category.onchange=preview;preview();
 button.onclick=()=>{
  if(!currentTab())return;
  const q=quote();
  if(String(q?.principal)!==button.dataset.principal){preview();return}
  if(!q||!confirm(T('确认申请？','Apply?')+' '+result.textContent))return;
  if(!currentTab()||quote()?.principal!==q.principal||!Dynasty.financeExpense(team,date,q.hours,q.target,balances(),q.reason))return fail('请核对预算和主教练工时','Check funds and head coach hours');
  render();box.open=true;box.querySelector('summary').focus();
 };
}
function loanTerms(q){
 return [T('本季现金 ','Cash now ')+money(q.cash),T('借款 ','Loan ')+money(q.principal),
  T('下季预算减少（含续奖） ','Next-year reduction incl. continuing aid ')+money(q.next),
  T('主教练工时 ','Head coach hours ')+q.hours].join(' · ');
}
function renderCoachHours(){
 renderCredit();
 const cards=CoachEnergy.hours(state.date).map(c=>'<div>'+esc((c.role==='head'?T('主教练','Head coach'):T('助教','Assistant coach'))+(c.name?' · '+c.name:''))+'<strong>'+c.remaining+' / '+c.capacity+' '+T('小时可用','hours available')+'</strong>'+T('已安排访校接待：','Visit hosting booked: ')+c.hosting+' '+T('小时','hours')+'</div>');
 el('coach-hours-title').textContent=T('本周各教练工时','This week’s hours by coach');
 el('coach-hours').innerHTML=cards.join('');
}
function render(keepRosterControls=false){if(!currentTab())return;state.date=Dynasty.syncDate(state.date);shownCalendar=Dynasty.calendarStamp();let currentWorld=Dynasty.state();for(const item of data.schools){if(item.id==='demo'||currentWorld.schools?.[item.id]?.baselineVersion)continue;Dynasty.register({...item,commitments:(item.recruits2027||[]).map(p=>({entryYear:2027,athleteId:p.id,name:p.name,openingEvidence:{marks:p.marks||[]}}))});currentWorld=Dynasty.state()}if(state.school==='demo'&&!currentWorld.schools?.demo?.baselineVersion){Dynasty.register(school());currentWorld=Dynasty.state()}if((Array.isArray(data.externalTransferPool)&&!currentWorld.externalTransferPool)||data.schools.some(item=>item.id!=='demo'&&!currentWorld.schools?.[item.id]?.bundleTransferFunding)){Dynasty.registerTransferFunding(data);currentWorld=Dynasty.state()}let currentAI=currentWorld.recruitAI,entry=currentAI?.entryYear||Math.max(2028,CoachFinance.period(state.date)+2);if(entry>2028&&!currentAI){Dynasty.ensureSoloClass(entry,state.school);currentWorld=Dynasty.state();state.cohortSeed??=Math.floor(Math.random()*4294967295)||1;data.people=data.cohorts?.[String(entry)]?.length?data.cohorts[String(entry)]:RecruitSeasonAI.generateClass(referencePeople,entry,state.cohortSeed^entry)}else if(entry>2028)data.people=currentAI.people;else data.people=referencePeople;setVisitWindow(entry-2);el('intro').textContent=entry+(english?' class · team recruiting':' 届 · 球队招募')+(entry>2028?((data.people||[]).some(p=>p.synthetic)?T('（游戏生成的虚拟候选人）',' (fictional game-generated candidates)'):(data.people||[]).some(p=>p.estimatedClass)?T('（真实选手，届别为推定）',' (real swimmers; class year estimated)'):T('（真实名单，成绩收集中）',' (real roster, results incomplete)')):'');expireOffers();const active=currentWorld.activeSchool;if(active&&data.schools.some(s=>s.id===active))state.school=active;el('school').disabled=!!(active&&data.schools.some(s=>s.id===active));let s=school();CoachEnergy.selectTeam(s.id,s.staff||[]);renderCoachHours();const payroll=budgetFor(CoachFinance.period(state.date)),future=budgetFor(entry);el('school').innerHTML=data.schools.map(x=>`<option value="${esc(x.id)}" ${x.id===s.id?'selected':''}>${esc(x.name)}</option>`).join('');let available=Math.max(0,yearBudget()-reserved());el('summary').innerHTML=[[T('日期','Date'),state.date],[T('可用工时','Available hours'),CoachEnergy.remaining(state.date)+' / '+CoachEnergy.capacity()],[T('副教练','Assistant coaches'),CoachEnergy.assistantCount()],[T('年度副教练工资支出（模拟）','Annual assistant payroll (simulated)'),money(payroll.expense)],[T('球队年度总预算','Annual team budget'),money(payroll.budget)],[T('本季奖学金','Current scholarships'),money(payroll.aid+payroll.reserved)],[T('本季访校开支','Visit expenses this season'),money(payroll.expenses.visits)],[T('本季其他开支','Other expenses this season'),money(payroll.spent-payroll.expenses.visits)],[T('短期授信净额','Net bridge credit'),money(payroll.credit||0)],[T('本季预算余额','Current budget remaining'),money(payroll.remaining)],[T(entry+'年度预算余额',entry+' budget remaining'),money(future.remaining)],[T('预计奖学金余额','Projected aid available'),money(available)]].map(([a,b])=>`<div>${a}<strong>${b}</strong></div>`).join('');el('budget-warning').hidden=payroll.remaining>=0;
if(payroll.remaining<0){
 const lang=english?'en':'zh';
 const active=currentWorld.activeSchool||'demo',teamActions=active===s.id?
  '<a href="coach-team.html?lang='+lang+'">'+T('调整助教工资','Adjust assistant payroll')+'</a> · <a href="school.html?lang='+lang+'">'+T('查看学校协议','Review the school agreement')+'</a>':
  T('教练团队和学校协议只对应当前执教队伍。要管理这所学校，请先在','Staff and school agreements apply to the active team. To manage this school, first open ')+
  '<a href="training.'+lang+'.html#packs">'+T('数据包','Packs')+'</a>'+T('中选择该校赛季。',' and select its season.');
 el('budget-warning').innerHTML='<strong>'+T('本季预算缺口','Current season shortfall')+' '+money(-payroll.remaining)+'</strong> · '+T('需要预算的新增开支会被拦截。招募电话只占用工时。','New spending that needs funding is blocked. Recruiting calls only use coaching hours.')+' '+teamActions;
}
// Aid and projection edits retain the table and staff disclosure; only rebuild dependent sections.
const roster=el('roster');if(keepRosterControls===true){while(roster.children.length>2)roster.lastElementChild.remove()}else{const rosterAid=CoachFinance.rosterAid(s,data.schoolCosts?.[s.name]);roster.innerHTML='<div class="scroll"><table>'+s.roster.filter(a=>a.discipline==='swimming'&&!(currentWorld.schools?.[s.id]?.athletes?.[a.id]?.departedOn<=state.date)).map(a=>`<tr><td>${esc(a.name)} <small>${esc(a.year)}</small><br><small>${tuitionLabel(a,rosterAid[a.id])}</small></td><td>${T('模拟资助','Estimated aid')} <input type="number" min="0" step="1000" data-aid="${esc(a.id)}" aria-label="${esc(T('模拟资助：','Estimated aid: ')+a.name)}" value="${memberAid(a,rosterAid)}" style="width:110px"></td><td>${years[a.year]>=3?T('第五年','Fifth year'):''} ${years[a.year]>=3?`<span data-projection="${esc(a.id)}">${esc(projectionLabel(ms(a).retention))}</span>`:''} ${!(years[a.year]>=3)?'':years[a.year]>=5?T('（本季已是第五年）',' (already in fifth year)'):`<button data-return="${esc(a.id)}" aria-label="${esc(T('调整预测：','Change projection: ')+a.name)}">${T('调整预测','Change projection')}</button>`}</td></tr>`).join('')+'</table></div>';el('roster').innerHTML+=`<details><summary>${T('官网教练名单','Official coaching staff')} (${(s.staff||[]).length})</summary><p class="note">${T('部分教练兼顾男女队，分工仍待核实；不含明确列为跳水教练的人员。','Some staff serve both teams; individual allocation is unverified. Explicit diving coaches are excluded.')}</p>${(s.staff||[]).map(a=>`<p>${esc(a.name)} · ${esc(a.position)}</p>`).join('')||T('未核实','Not verified')}</details>`}renderAnnualAid(currentWorld);const query=normalizeSearch(el('search').value);let people=data.people.filter(p=>matchesCandidateSearch(p,query));const resolved=resolutionIndex(Dynasty.state()),needs=gaps(),matches=new Map(people.map(p=>[p.id,fit(p,needs)]));people.sort((a,b)=>matches.get(b.id).length-matches.get(a.id).length);el('candidates').innerHTML=people.map(p=>{let x=ps(p.id),events=matches.get(p.id),marks=candidateDisplayMarks(p,query).slice(0,4);return `<tr><td>${esc(p.name)}${rankBadge(p)}</td><td>${marks.map(candidateMarkText).join(' ')||T('暂无已知成绩','No known marks')}</td><td>${events.map(esc).join(', ')||T('暂无已知缺口','No known gap')}</td><td>${esc(resolved.get(p.id)==='outside'?T('选择其他出路','Chose another path'):resolved.get(p.id)===s.id?T('口头承诺','Committed'):resolved.has(p.id)?T('已承诺其他学校','Committed elsewhere'):({new:T('未联系','Not contacted'),interested:T('愿意交流','Interested'),unsure:T('观望','Considering'),offer:T('等待答复','Offer pending'),committed:T('口头承诺','Committed')})[x.interest]||x.interest)}</td><td>${money(cost(p))}</td><td><button data-person="${esc(p.id)}">${T('查看','Open')}</button></td></tr>`}).join('')||(query?'<tr><td colspan="6">'+T('没有符合搜索条件的候选人。','No candidates match your search.')+'</td></tr>':'');renderTodos(resolved);el('log').innerHTML=state.log.map(x=>`<p><small>${esc(x.date)}</small>${esc(T(x.zh,x.en))}</p>`).join('')}
let visitStart='2026-09-05',visitEnd='2026-11-28';
function setVisitWindow(year){const first=new Date(year+'-09-01T12:00:00Z'),last=new Date(year+'-11-30T12:00:00Z');first.setUTCDate(first.getUTCDate()+(6-first.getUTCDay()+7)%7);last.setUTCDate(last.getUTCDate()-(last.getUTCDay()+1)%7);visitStart=first.toISOString().slice(0,10);visitEnd=last.toISOString().slice(0,10)}
function nextVisitDate(today){
 const d=new Date((today>visitStart?today:visitStart)+'T12:00:00Z');
 if(!Number.isFinite(d.getTime()))return '';
 d.setUTCDate(d.getUTCDate()+(6-d.getUTCDay()+7)%7);
 const date=d.toISOString().slice(0,10);
 return date<=visitEnd?date:'';
}
function candidateMarkText(m){return esc(m.event)+' '+fmt(m.seconds)+' <small>'+esc(m.date)+(m.kind==='converted'?T(' · 换算',' · converted'):m.kind==='simulated'?T(' · 模拟',' · simulated'):'')+'</small>'}
function rankBadge(person){
 const rank=Number(person.ranking2028);
 return Number.isInteger(rank)&&rank>0?' <small>'+esc((person.synthetic?T('模拟排序 #','Simulated rank #'):T('数据包排名 #','Pack rank #'))+rank)+'</small>':'';
}
function offerDeadline(value,date,current){
 if(value==='keep')return current||null;
 const days=Number(value);
 if(![14,28].includes(days))return null;
 const next=new Date(date+'T12:00:00Z');
 next.setUTCDate(next.getUTCDate()+days);
 return next.toISOString().slice(0,10);
}
const callTopics={training:['训练与特技','Training and specialties'],academics:['学业与专业','Academics and majors'],
 lineup:['出场与排阵','Lineup opportunities'],aid:['奖学金与自付','Scholarship and net cost']};
const callReactions={engaged:['主动追问细节','Asked for specifics'],curious:['愿意了解','Open to hearing more'],
 reserved:['回应简短','Gave a brief response'],familiar:['仍有兴趣，想听新信息','Still interested, wants new information']};
function callTopicSelect(p,team,world){
 const select=document.createElement('select');
 select.setAttribute('aria-label',T('电话话题','Call topic'));
 for(const [topic,label] of Object.entries(callTopics))select.add(new Option(T(...label),topic));
 select.value=Dynasty.suggestedRecruitTopic(world,p,team);
 return select;
}
function callNotes(world,p,team){
 const notes=Object.entries(Dynasty.recruitConversation(world,p,team));
 const reactions=notes.map(([topic,note])=>T(...callTopics[topic])+' · '+T(...callReactions[note.reaction]));
 const interests=notes.filter(([,note])=>note.signal==='strong').map(([topic])=>T(...callTopics[topic]));
 const enough=notes.reduce((count,[,note])=>count+note.count,0)>=2;
 if(enough&&interests.length)reactions.push(T('目前较关心：','Appears to care most about: ')+interests.join('、'));
 return reactions.join('；');
}
function callFeedback(result){
 return T(...callTopics[result.topic])+' · '+T(...callReactions[result.reaction])+' · '+
  T('对本校好感度 ','Affinity for our school ')+result.affinityBefore+' → '+result.affinityAfter;
}
let candidateOpener=null;
function visitControls(prospect,date){
 const button=el('detail').querySelector('[data-action=visit]'),input=el('visit-date');
 const completed=Boolean(prospect.visit&&prospect.visit<date);
 button.textContent=completed?T('访校已完成','Visit completed'):prospect.visit?T('改期（不再收取差旅费）','Reschedule (no additional travel charge)'):T('安排访校（$1,500，接待教练各 8 小时）','Schedule visit ($1,500, 8 hours per host)');
 if(completed){input.value=prospect.visit;input.disabled=true;button.disabled=true}
}
function show(id){const status=el('detail-status');status.textContent='';let p=person(id),x=ps(id),c=cost(p);el('detail').dataset.id=id;el('detail').innerHTML=`<h2 id="candidate-dialog-heading">${esc(p.name)}${rankBadge(p)}</h2><details id="candidate-marks"><summary>${T('截至游戏日期的各项最佳成绩','Known best marks as of the game date')} (${Object.keys(best(p.marks)).length})</summary>${candidateDisplayMarks(p,normalizeSearch(el('search').value)).map(m=>'<p>'+candidateMarkText(m)+'</p>').join('')||'<p>'+T('暂无已知成绩','No known marks')+'</p>'}</details><p>${T('匹配缺口','Matched needs')}: ${esc(fit(p).join(', ')||T('暂无','None'))}</p><p>${T('通话','Calls')}: <span id="call-count">${x.calls}</span> · ${T('全奖成本','Full annual cost')}: ${money(c)}</p><div class="row"><button data-action="call">${T('联系（1 小时）','Call (1 hour)')}</button><input type="date" id="visit-date" aria-describedby="visit-instructions" min="${visitStart}" max="${visitEnd}" aria-label="${T('选择访校日期','Choose visit date')}" value="${esc(x.visit&&x.visit>=state.date?x.visit:nextVisitDate(state.date))}"><button data-action="visit">${T('安排访校（$1,500，接待教练各 8 小时）','Schedule visit ($1,500, 8 hours per host)')}</button></div><p id="visit-instructions" class="note">${T('先在不同的游戏周各联系一次（同一候选人每周最多一次），再选 9 月至 11 月尚未过去的周六。差旅费按人计，每位候选人 $1,500；每位接待教练只计 8 小时；没有助教的队伍由主教练独自接待。','Make two calls in separate game weeks (one per recruit per week) before choosing a Saturday from September through November that has not passed. Travel costs $1,500 per recruit; each host spends 8 hours per session. On a team without assistants, the head coach hosts alone.')}</p><p>${T('访校日期','Visit')}: <span id="booked-visit-date">${esc(x.visit||T('尚未安排','Not scheduled'))}</span></p><label>${T('俱乐部（数据缺失时可填写）','Club (optional when missing)')} <input id="trust-club" value="${esc(x.club||p.club||p.clubName||'')}"></label><div class="row"><label>${T('奖学金比例','Scholarship %')} <input id="fraction" type="number" min="0" max="100" value="${x.percent??100}" style="width:75px"></label><label>${T('截止时间','Deadline')} <select id="deadline">${x.offered&&x.deadline?`<option value="keep">${T('保留截止日期','Keep deadline')} · ${esc(x.deadline)}</option>`:''}<option value="0">${T('不设','None')}</option><option value="14">${T('两周','Two weeks')}</option><option value="28">${T('四周','Four weeks')}</option></select></label><button data-action="offer">${T('提出报价','Make offer')}</button><label>${T('一次性补贴美元','One-time allowance USD')} <input id="offer-bonus" type="number" min="500" max="10000" step="500" value="${(x.offered&&x.bonus)||2000}"></label><button data-action="bonus">${T('调研并追加（3 小时）','Research and add (3 hours)')}</button>${x.offered&&x.bonus?`<span>${T('已有补贴','Allowance offered')} ${money(x.bonus)}</span>`:''}<button data-action="decide">${T('请求决定','Request decision')}</button><button data-action="buffer">${T('向校方申请缓冲','Request school funding')}</button>${x.committed?`<button data-action="revoke">${T('撤销承诺（影响信用）','Revoke commitment (damages trust)')}</button>`:''}</div><p class="note">${T('报价、留队意愿和结果均为游戏模拟。','Offers, retention and outcomes are simulated.')}</p>`;const world=Dynasty.state(),topic=callTopicSelect(p,state.school,world);topic.id='candidate-call-topic';const call=el('detail').querySelector('[data-action=call]');call.before(topic);const notes=document.createElement('p');notes.id='candidate-call-notes';notes.textContent=T('对本校好感度 ','Affinity for our school ')+Dynasty.recruitAffinity(world,p,state.school)+' · '+callNotes(world,p,state.school);call.parentElement.before(notes);el('visit-instructions').before(status);visitControls(x,state.date);if(Dynasty.recruitingClosed(state.date)){status.textContent=T('游泳招募暂停期：本周仍可查看资料和报价截止日期，不能联系、访校、报价或请求决定。','Swimming recruiting shutdown: you can review profiles and deadlines, but contact, visits, offers and decision requests are paused.');for(const action of ['call','visit','offer','bonus','decide'])el('detail').querySelector('[data-action='+action+']').disabled=true}el('dialog').showModal()}
function renderTodos(resolved){
 const week=CoachEnergy.week(state.date),affinity=Dynasty.state().recruitAffinity||{};
 const calledThisWeek=new Set(data.people.filter(p=>affinity[p.id]?.[state.school]?.lastCallWeek===week).map(p=>p.id));
 const tasks=RecruitTodos.build(data.people,state.people[state.school],resolved,state.date,calledThisWeek);
 el('todo-title').textContent=T('本周待办','This week');
 el('todo-note').textContent=T('点击候选人查看并决定下一步；到期提醒涵盖未来七天。本周已经联系的人，其第二次联系待办将在下周出现。','Open a candidate to choose the next action; deadline reminders cover the next seven days. After a first call this week, the second-call reminder appears next week.');
 const shutdown=Dynasty.recruitingClosed(state.date);
 if(shutdown)el('todo-note').textContent=T('游泳招募暂停期。本周可查看候选人和报价截止日期；联系与报价待办将在恢复后办理。','Swimming recruiting shutdown. Review candidates and offer deadlines; contact and offer follow-ups are paused until recruiting reopens.');
 const label=t=>t.kind==='deadline'?T('报价截止：','Offer deadline: ')+t.deadline:(t.kind==='offer'?T('访校已完成，考虑报价','Visit completed; review offer'):T('需要第二次联系','Second call needed'))+(shutdown?T('（暂停）',' (paused)'):'');
 el('todos').innerHTML=tasks.length?'<ul class="todo-list">'+tasks.map(t=>'<li><button data-todo="'+esc(t.id)+'">'+esc(t.name)+'</button><span>'+esc(label(t))+'</span></li>').join('')+'</ul>':'<p class="note">'+T('本周暂无待办。','No follow-ups this week.')+'</p>';
}
el('todos').onclick=e=>{const b=e.target.closest('[data-todo]');if(b&&currentTab()&&person(b.dataset.todo)){candidateOpener={id:b.dataset.todo,source:'todo'};show(b.dataset.todo)}};
function setText(){for(const [id,zh,en] of [['home','主菜单','Main menu'],['docs','招募说明','Recruiting guide'],['title','招募看板','Recruiting dashboard'],['intro','2028 届 · 球队招募','Class of 2028 · team recruiting'],['reestimate-aid','重新估算球队资助','Re-estimate team aid'],['expense-spend','支付开支','Pay expense'],['advance','推进一周','Advance one week'],['reset','重开招募','Restart recruiting'],['demo','重置招募并载入演示','Reset recruiting to demo'],['roster-title','阵容与第五年预测','Roster and fifth-year projections'],['roster-note','留队为预测，不是未来队员的已知决定。资助金额按队内成绩估算；2027 预留按排名估算，均不代表实际金额。','Retention is a projection, not a known future decision. Aid is estimated from team results; 2027 reservations use recruiting rank and are simulated.'],['candidates-title','候选人','Candidates'],['log-title','最近动态','Recent activity'],['close','关闭','Close']])el(id).textContent=T(zh,en);el('home').href=english?'en.html':'index.html';el('docs').href=english?'docs/RECRUITING.en.html':'docs/RECRUITING.zh.html';el('search').placeholder=T('搜索姓名或项目','Search name or event');el('search').setAttribute('aria-label',el('search').placeholder);el('expense-label').prepend(document.createTextNode(T('类别 ','Category ')));el('amount-label').prepend(document.createTextNode(T('金额 $','Amount $')));el('school-label').prepend(document.createTextNode(T('执教学校 ','School ')));el('import-label').prepend(document.createTextNode(T('导入招募数据 ','Import recruiting data ')));el('head').innerHTML='<tr>'+[T('候选人','Candidate'),T('已知成绩','Known marks'),T('球队缺口','Team needs'),T('状态','Status'),T('年度全奖成本','Full annual cost'),T('行动','Action')].map(x=>'<th>'+x+'</th>').join('')+'</tr>';for(const [id,value,zh,en] of [['expense-category','equipment','设备','Equipment'],['expense-category','travel','差旅','Travel'],['ai-mode','depth','梯队','Depth'],['ai-mode','top','头部','Top']])el(id).querySelector('option[value="'+value+'"]').textContent=T(zh,en);el('notice').textContent=T('招募与训练共享日历及教练工时，推进一周会结算所有球队的逐人训练。球队预算以 $2,000,000 为基准，按模拟排名和年度评审调整，签约后按合同执行；副教练工资、奖学金及招募等开支共同计入，助教初始年薪按 $70,000、副主教练按 $95,000 估算，可由主教练调整，兼顾男女队的教练暂不分摊；每年设备 $30,000、全队赛季差旅 $75,000 自动计入。成绩按游戏日期筛选；报价和最终去向均为模拟，不使用真实去向。候选人数据包可在本机导入。','Recruiting and training share a calendar and coaching hours. Advancing one week updates each athlete’s training for all teams. The $2,000,000 budget reference is adjusted by simulated rank and annual review. Signed agreements set the actual team budget, shared by assistant pay, scholarships and recruiting expenses. Initial annual pay is estimated at $70,000 for assistants and $95,000 for associates and can be adjusted; shared staff are not prorated. The game automatically charges $30,000 for equipment and $75,000 for team travel each season. Marks are filtered by game date; offers and destinations are simulated, not actual commitments. Import a local recruiting pack.');}
function fail(zh,en){el(el('dialog').open?'detail-status':'status').textContent=T(zh,en)}
function renderRetainingSwimmers(world,team,year){
 const members=state.members[team];
 const candidates=Dynasty.retentionCandidates(team,state.date,members);
 const talks=Object.values(world.schools[team]?.retentionTalks?.[year]||{});
 if(!candidates.length&&!talks.length)return;
 const section=document.createElement('section');
 const title=document.createElement('h3');
 title.textContent=T('挂牌前留队谈判','Pre-portal retention talks');
 section.append(title);
 for(const result of talks){
  const row=document.createElement('p');
  row.textContent=result.name+' · '+(result.accepted?T('接受留队','Accepted'):T('拒绝','Declined'))+
   ' · '+T('新增年支出 ','New annual cost ')+money(result.increase);
  section.append(row);
 }
 for(const candidate of candidates.filter(p=>p.base<p.fullCost||p.bonus<10000)){
  const row=document.createElement('div');
  const roundUpCent=n=>Math.ceil(n*100-1e-7)/100;
  row.innerHTML=esc(candidate.name)+' · '+T('原年度资助','Prior annual aid')+' '+money(candidate.award)+
   ' · <label>'+T('年度基本奖学金','Annual base scholarship')+' <input type="number" step="0.01" value="'+roundUpCent(candidate.base)+
   '"></label> <label>'+T('年度补贴','Annual allowance')+' <input type="number" step="0.01" value="'+roundUpCent(candidate.bonus)+
   '"></label> <button>'+T('提出留队方案（2 小时）','Offer retention terms (2 hours)')+'</button><p class="note" role="status"></p>';
  const status=row.querySelector('[role="status"]');
  row.querySelector('button').onclick=()=>{
   if(!currentTab())return;
   try{
    const [base,bonus]=row.querySelectorAll('input');
    if(base.value===''||bonus.value==='')throw Error('Missing offer');
    const cents=n=>Number.isFinite(n)&&Number.isSafeInteger(Math.round(n*100))&&Math.abs(n*100-Math.round(n*100))<1e-6;
    if(!cents(base.valueAsNumber)||!cents(bonus.valueAsNumber)){
     status.textContent=T('奖学金及补贴请精确到美分。','Enter scholarship and allowance in cents, with at most two decimal places.');
     (!cents(base.valueAsNumber)?base:bonus).focus();
     return;
    }
    const room=Math.min(...Array.from({length:candidate.years},(_,i)=>budgetFor(year+i).remaining));
    const result=Dynasty.negotiateRetention(team,candidate.id,state.date,Number(base.value),Number(bonus.value),room,members);
    render();fail(result.accepted?'队员接受留队。':'队员拒绝，奖学金预留不变。',result.accepted?'Swimmer accepted.':'Swimmer declined. No aid was reserved.');
   }catch(error){
    const messages={
     'Missing offer':T('请填写两个金额。','Enter both amounts.'),
     'Invalid retention precision':T('奖学金及补贴请精确到美分。','Enter scholarship and allowance in cents, with at most two decimal places.'),
     'Protected aid cannot be reduced':T('奖学金和补贴都不能低于原金额，也不能超过各自上限。','Neither amount can go below its previous value or above its cap.'),
     'Insufficient scholarship room':T('至少提高一项金额，且每个剩余赛季都要有足够预算。','Raise at least one amount and stay within the budget for every remaining season.'),
     'Insufficient hours':T('没有教练能腾出 2 小时。请先查看本周教练工时。','No coach has two hours available. Check this week’s coaching hours.'),
     'Retention negotiation unavailable':T('当前无法谈判。请刷新并确认赛季日期。','Retention talks are unavailable. Refresh and check the season date.')
    };
    status.textContent=messages[error.message]||T('未能提出留队方案。','Unable to offer these terms.');
   }
  };
  section.append(row);
 }
 el('roster').append(section);
}
function renderAnnualAid(world){
 const year=CoachFinance.period(state.date), team=state.school;
 if((world.activeSchool||'demo')===team)renderRelationships(world,team,year);
 if((world.activeSchool||'demo')===team){renderPreSigning(world,team);renderRetainingSwimmers(world,team,year);}
 renderTransfers(world,year,team);
 renderTransferContacts(world,year,team);
 const recruits=Object.entries(world.commitments?.[team]||{}).filter(([,p])=>Dynasty.firstTeamSeason(p)<year&&year<=p.entryYear+4&&(!p.departedOn||CoachFinance.period(p.departedOn)===year));
 if(!recruits.length)return;
 const section=document.createElement('section');
 section.innerHTML='<h3>'+T('招募生年度奖学金复核','Annual scholarship review for recruits')+'</h3><p>'+
  T('现有体育奖学金受保护。训练进步可供加奖参考；未复核时按原金额进入续留判定。第五年留队仍需双方同意。','Existing athletics aid is protected. Training progress can inform increases. Unreviewed awards carry forward for retention. A fifth year still requires mutual agreement.')+'</p>';
 for(const [id,p] of recruits){
  const fifth=year===p.entryYear+4, review=p.retentionReviews?.[year];
  const allowance=Dynasty.protectedBonus(p);
  const previous=CoachFinance.annualRecruitAid(p,year-1)-allowance;
  const roundUpCent=n=>Math.ceil(n*100-1e-7)/100;
  const offerBase=roundUpCent(previous),offerAllowance=roundUpCent(allowance);
  const history=world.schools[team]?.athletes?.[p.id]?.history||[];
  const last=history.filter(w=>CoachFinance.period(w.date)===year-1&&!w.rest);
  const improvement=100*last.reduce((sum,w)=>sum+w.delta,0);
  const row=document.createElement('p');
  const outcome={staying:T('续留','Staying'),'transfer-out':T('转出','Transferring out'),'fifth-year':T('同意第五年留队','Accepted fifth year'),'declined-fifth':T('拒绝第五年','Declined fifth year')}[review?.outcome];
  row.innerHTML=esc(p.name)+' · '+T('上季训练进步估计','Prior season estimated training improvement')+' '+(last.length?improvement.toFixed(2)+'%':T('暂无','Unavailable'))+' · '+
   T('忠诚度','Loyalty')+' '+(p.loyalty??100)+' / 100 · '+
   (fifth&&!review&&(p.loyalty??100)<70?T('留队意愿低，通常不建议发邀约。','Low interest in returning. Usually skip the invitation.')+' · ':'')+
   (review?esc(outcome)+' · '+(fifth?T('拒绝邀约概率','Chance to decline offer'):T('转出概率','Transfer-out chance'))+' '+Math.round(review.chance*100)+'%':
    p.annualAid?.[year]!=null?money(p.annualAid[year]):'<input type="number" min="'+offerBase+'" step="0.01" value="'+offerBase+'" aria-label="'+T('年度基本奖学金','Annual base scholarship')+'"> <label>'+T('年度额外补贴','Annual allowance')+' <input type="number" min="'+offerAllowance+'" max="10000" step="0.01" value="'+offerAllowance+'"></label> <button>'+(fifth?T('提出第五年报价','Offer a fifth year'):T('确认本年资助','Confirm annual aid'))+'</button>');
  const button=row.querySelector('button');
  if(button)button.onclick=()=>{
   if(!currentTab())return;
   try{
    const room=Math.min(...Array.from({length:fifth?1:p.entryYear+4-year},(_,i)=>budgetFor(year+i).remaining));
    const prices=data.schoolCosts?.[school().name];
    const [base, bonus]=row.querySelectorAll('input');
    if(base.value===''||bonus.value==='')throw Error('Missing award');
    const cents=n=>Number.isFinite(n)&&Number.isSafeInteger(Math.round(n*100))&&Math.abs(n*100-Math.round(n*100))<1e-6;
    if(!cents(base.valueAsNumber)){fail('年度基本奖学金金额请精确到美分。','Enter the annual base scholarship in cents, with at most two decimal places.');base.focus();return}
    if(!cents(bonus.valueAsNumber)){fail('年度额外补贴金额请精确到美分。','Enter the annual allowance in cents, with at most two decimal places.');bonus.focus();return}
    const annualBonus=Number(bonus.value);
    Dynasty.renewRecruitAid(team,id,state.date,Number(base.value)+annualBonus,room,p.annualFullCost??p.fullCost??prices?.nonresident,annualBonus);
    render();
    fail('本年奖学金已确认。','Annual scholarship confirmed.');
   }catch(error){
    if(error.code==='PROTECTED_AID')fail('体育奖学金受保护，本校续签不得低于上一学年。','Athletics aid is protected. A renewal at this school cannot be below last year’s award.');
    else fail('资助须涵盖已承诺的补贴，且不得超过全奖或可用预算。','Award must cover any promised allowance and stay within full cost and available funds.');
   }
  };
  section.append(row);
 }
 el('roster').append(section);
}
function renderRelationships(world,team,year){
 const club=world.schools?.[team], date=state.date;
 const recruits=new Map(Object.values(world.commitments?.[team]||{}).map(p=>[p.id,p]));
 const members=state.members?.[team]||{};
 const estimates=CoachFinance.rosterAid(school(),data.schoolCosts?.[school().name]);
 const fixed=new Map((school().recruits2027||[]).map(a=>['fixed-'+a.id,a]));
 const cycle=date.slice(5)>='06-15'&&date.slice(5)<'07-13'?year:year+1;

 const athletes=Object.values(club?.athletes||{}).filter(a=>{
  const p=recruits.get(a.id);
  if(a.departedOn&&date>=a.departedOn)return false;
  return p?Dynasty.recruitEligible(p,date):a.entryDate?Dynasty.recruitEligible({...a,entryYear:Number(a.entryDate.slice(0,4))},date):
   !years[a.openingYear]||years[a.openingYear]+year-2026<=(a.openingYear==='5th Year'||years[a.openingYear]===5||members[a.id]?.retention==='retain'?5:4);
 });
 if(!athletes.length)return;
 const box=document.createElement('details');
 box.innerHTML='<summary>'+T('队员关系','Swimmer relationships')+'</summary>';
 function button(label,action,id,choice,review){
  const b=document.createElement('button');b.textContent=label;
  b.onclick=()=>{
   if(!currentTab())return;
   const restoreDiscussionFocus=(action==='role'||action==='departure')&&document.activeElement===b;
   if(action==='promise'&&!confirm(T('承诺让队员在本赛季下一场实际结算的大赛出场。兑现加 5 点，跳票扣 7 点。继续？','Promise a lineup spot in the next scored major meet this season? Keeping it adds five loyalty points. Breaking it costs seven.')))return;
   try{
    let result;
    if(action==='counsel'){
     if(!Dynasty.counsel(team,id,date,choice?.value||null,review?.checked))throw Error('No session available');
    }else if(action==='role'||action==='departure'){
     if(action==='departure'&&club.roleDiscussions?.[id]?.[cycle]?.requests&&
        !confirm(T('再次提出离队会降低教练信用。继续？','Asking again costs coach credibility. Continue?')))return;
     result=Dynasty.discussRole(team,id,date,action,members,
      fixed.has(id)?recruit2027Aid(fixed.get(id)):memberAid({id},estimates));
    }else Dynasty.relationshipAction(team,id,date,action,{members,aid:aidFor(year),reserved:annualReserved(year),extra:buffer(year)});
    render();el('roster').querySelector('[data-relationships]')?.setAttribute('open','');
    if(result==='accepted')fail('队员同意在门户开放后寻求转会。名额和资助仍保留。','The swimmer agreed to seek a transfer when the portal opens. Her spot and aid stay reserved.');
    else if(result==='declined')fail('队员拒绝离队。','The swimmer declined to leave.');
    else fail('已记录。','Recorded.');
    if(restoreDiscussionFocus)el('roster').querySelector('[data-discussion-status="'+CSS.escape(id)+'"]')?.focus({preventScroll:true});
   }catch{fail('行动不可用。请检查工时、预算和使用次数。','Check coaching hours, budget and action limits.')}
  };
  return b;
 }
 box.dataset.relationships='';
 box.append(button(T('团建（每位教练 4 小时，$15,000）','Team building (4 hours per coach, $15,000)'),'team',''));
 for(const a of athletes){
  const row=document.createElement('p');
  const record=club.relationships?.[year]?.people?.[a.id];
  const status={pending:T('承诺待核验','Promise pending'),kept:T('已兑现','Promise kept'),broken:T('已跳票','Promise broken')}[record?.promise?.status];
  const discussion=club.roleDiscussions?.[a.id]?.[cycle];
  const answer={accepted:T('同意寻求转会','Agreed to seek a transfer'),declined:T('拒绝离队','Declined to leave')}[discussion?.answer];
  const outlook=discussion?.roleOn?({1:T('主力前景','Starting outlook'),0.6:T('轮换前景','Rotation outlook'),0.2:T('出场机会有限','Limited race opportunities')})[discussion.opportunity]||T('出场前景待定','Race outlook uncertain'):null;
  const entry=recruits.get(a.id)?.entryYear??(a.entryDate?Number(a.entryDate.slice(0,4)):2027-years[a.openingYear]);
  row.textContent=[a.name,T('忠诚度','Loyalty')+' '+(recruits.get(a.id)?.loyalty??a.loyalty??100)+' / 100',
   T('士气','Morale')+' '+Math.round(a.mind?.morale??65),T('自信','Confidence')+' '+Math.round(a.mind?.confidence??65),
   ({lineup:T('大赛落选','Missed the lineup'),trust:T('出场承诺落空','Broken lineup promise'),fatigue:T('训练压力','Training strain')})[a.mind?.issue],
   status,outlook,answer].filter(Boolean).join(' · ')+' ';
  row.append(button(T('一对一谈话（1 小时）','One-on-one (1 hour)'),'talk',a.id),
   button(T('谈话并承诺出场（1 小时）','Talk and promise a lineup spot (1 hour)'),'promise',a.id),
   button(T('专项支持（2 小时，$2,500）','Individual support (2 hours, $2,500)'),'support',a.id));
  if(a.mind?.issue){
   const choice=document.createElement('select'),review=document.createElement('input'),label=document.createElement('label');
   choice.setAttribute('aria-label',T('谈话教练','Counseling coach'));
   for(const coach of Dynasty.skillStaff(team,date)){
    const bond=a.coachBonds?.[DynastySkills.identity(team,coach)]||0;
    choice.add(new Option(coach.name+' · '+T('沟通','Communication')+' '+Dynasty.coachRatings(coach).communication+' · '+T('熟悉度','Rapport')+' '+Math.round(bond),coach.worker));
   }
   review.type='checkbox';label.append(review,T('主教练参与（另计 1 小时）','Head coach review (+1 h)'));
   choice.onchange=()=>{review.disabled=choice.value==='head';if(review.disabled)review.checked=false};
   choice.onchange();
   row.append(choice,label,button(T('心理支持（2 小时）','Support conversation (2 hours)'),'counsel',a.id,choice,review));
  }
  const discussedThisWeek=discussion?.week===CoachEnergy.week(date);
  if(discussedThisWeek){
   const note=document.createElement('small');
   note.dataset.discussionStatus=a.id;
   note.tabIndex=-1;
   note.textContent=T(' 本周已谈过竞技定位或离队；每名队员每周限一次。',' Role or departure discussed this week; one such conversation per swimmer per week.');
   row.append(note);
  }
  if(!discussion?.roleOn&&!discussedThisWeek)row.append(button(T('谈竞技定位（1 小时）','Discuss role (1 hour)'),'role',a.id));
  if(cycle<entry+4&&discussion?.answer!=='accepted'&&(discussion?.requests||0)<2&&(recruits.get(a.id)??a).transferIntentFor!==cycle&&(recruits.get(a.id)??a).retentionReviews?.[cycle]===undefined&&
     !discussedThisWeek)
   row.append(button(T('协商自愿离队（2 小时）','Discuss voluntary departure (2 hours)'),'departure',a.id));
  box.append(row);
 }
 el('roster').append(box);
}
function renderPreSigning(world,team){
 const entries=Object.entries(world.commitments||{}).flatMap(([from,people])=>
  Object.entries(people).filter(([,p])=>!Dynasty.flipLocked(p,state.date)).map(([id,p])=>({from,id,p})));
 if(!entries.length)return;
 const section=document.createElement('details');
 section.dataset.preSigning='';
 section.innerHTML='<summary>'+T('签约前承诺','Pre-signing commitments')+'</summary>';
 for(const {from,id,p} of entries){
  const row=document.createElement('p'), own=from===team;
  row.dataset.preSigningRecruit=id;
  const feedback=document.createElement('span');
  feedback.className='note';
  feedback.setAttribute('role','status');
  feedback.style.display='block';
  row.textContent=p.name+' · '+(data.schools.find(s=>s.id===from)?.name||from)+' · '+Dynasty.signingDate(p)+' · '+T('对本校好感度 ','Affinity for our school ')+Dynasty.recruitAffinity(world,p,team)+' ';
  const topic=callTopicSelect(p,team,world);
  row.append(topic);
  const notes=callNotes(world,p,team);
  if(notes)row.append(document.createTextNode(' · '+notes+' '));
  const actions=own?[['contact','联系','Contact'],['sign','按原约签','Honor terms'],['condition','设成绩条件','Set time condition'],['gap','提议延后一年','Propose gap year']]:
   [['contact','私下联系','Contact privately'],['flip','争取改承诺','Make flip offer']];
  for(const [action,zh,en] of actions){
   const button=document.createElement('button');
   const pending=action==='flip'&&p.preSigning?.offers?.[team], contact=p.preSigning?.contacts?.[team];
   const needsContact=action==='flip'&&!contact?.count;
   const week=CoachEnergy.week(state.date);
   const contactedThisWeek=action==='flip'&&(contact?.week===week||
     world.recruitAffinity?.[String(p.personId??p.id)]?.[team]?.lastCallWeek===week);
   button.textContent=pending?T('改承诺报价待签约','Flip offer pending'):
     needsContact?T('先私下联系','Contact privately first'):
     contactedThisWeek?T('下周可报价','Offer available next week'):T(zh,en);
   button.disabled=!!(pending||needsContact||contactedThisWeek);
   button.dataset.preSigningAction=action;
   button.onclick=()=>{
    if(!currentTab())return;
    try{
     const opts=action==='contact'?{topic:topic.value}:{};
     if(action==='flip'){
      opts.cost=cost(person(id)||p);
      const entered=prompt(T('年度奖学金（美元）','Annual scholarship in USD'),opts.cost);
      if(entered===null||!entered.trim())return;
      opts.aid=Number(entered);
      opts.room=Math.min(...[0,1,2,3].map(n=>budgetFor(p.entryYear+n).remaining));
     }
     if(action==='gap')opts.room=budgetFor(p.entryYear+4).remaining;
     if(action==='condition'){
      if(!confirm(T('单方面改条件会扣信用。继续吗？','Changing terms unilaterally costs trust. Continue?')))return;
      const raw=prompt(T('短池码个人项目，例如 100 蛙泳','Individual SCY event, e.g. 100 Breast'));
      if(raw===null)return;
      opts.event=Dynasty.signingEvent(raw);
      if(!opts.event){alert(T('无效的个人项目，未修改签约条件。','Invalid individual event. Signing terms unchanged.'));return}
      opts.seconds=Number(prompt(T('成绩门槛（秒）','Time standard in seconds')));
      if(!opts.seconds)return;
      opts.deadline=prompt(T('截止日期','Deadline'),Dynasty.signingDate(p));
      if(!opts.deadline)return;
     }
     const result=Dynasty.preSignAction(from,id,team,state.date,action,opts);
     render();
     const updated=el('roster').querySelector('[data-pre-signing]');
     if(!updated)return;
     updated.open=true;
     const updatedRow=[...updated.querySelectorAll('[data-pre-signing-recruit]')].find(item=>item.dataset.preSigningRecruit===id);
     if(!updatedRow)return;
     const actionButton=[...updatedRow.querySelectorAll('button:not(:disabled)')].find(item=>item.dataset.preSigningAction===action);
     (actionButton??updatedRow.querySelector('button:not(:disabled)'))?.focus({preventScroll:true});
     updatedRow.querySelector('[role="status"]').textContent=action==='contact'?callFeedback(result):
      ({pending:T('报价已送出，将于正式签约前统一决定','Offer submitted for the signing decision'),
        declined:T('队员未接受','Swimmer declined'),gap:T('同意推迟一年','Accepted a one-year deferral')})[result]||T('已记录','Recorded');
    }catch(error){
     feedback.textContent=error.message==='Contact limit'?
      T('本周已联系或报价，下周可再操作。','Already contacted or made an offer this week. Try again next week.'):
      T('未能执行，请检查签约日、工时、预算和接触次数。','Check signing date, coaching hours, budget and prior contacts.');
    }
   };
   row.append(button);
  }
  row.append(feedback);
  section.append(row);
 }
 el('roster').append(section);
}
function renderTransfers(world,year,team){
 const entries=Object.entries(world.transferPortal||{}).filter(([,p])=>CoachFinance.period(p.openedOn)===year);
 if(!entries.length)return;
 const section=document.createElement('section');
 section.innerHTML='<h3>'+T('转学名单','Transfer portal')+'</h3>';
 section.append(document.createTextNode(T('游戏赛历（不是 NCAA 规定）：8 月 16 日结算去向，9 月 1 日入队。','Game calendar (not NCAA rules): decisions settle August 16; swimmers arrive September 1.')));
 const plans=Dynasty.transferReplacements(world,team,state.date);
 if(plans.length&&world.activeSchool===team){
  const panel=document.createElement('details');
  panel.dataset.replacementPlans='';
  panel.innerHTML='<summary>'+T('准备即战力递补','Prepare transfer replacements')+'</summary>';
  const hint=document.createElement('p');
  hint.textContent=T('每次联系用 2 小时。原队员去向确认后才可报价。首选和备选仍可接受别校报价。',
   'Each contact costs two hours. Offers open after the outgoing swimmer’s destination is confirmed. Both targets can still accept other offers.');
  panel.append(hint);
  const used=new Set(plans.flatMap(p=>Object.values(p.choices)));
  const eventTimes={};
  const club=world.schools[team], members=state.members?.[team]||{};
  for(const a of Object.values(club?.athletes||{})){
   const grade=years[a.openingYear],limit=grade===5||members[a.id]?.retention==='retain'?5:4;
   if(a.departedOn&&a.departedOn<=state.date)continue;
   if(a.entryDate?!Dynasty.recruitEligible({...a,entryYear:Number(a.entryDate.slice(0,4))},state.date):
      grade&&grade+year-2026>limit)continue;
   for(const m of Object.values(best(a.marks)))(eventTimes[m.event]??=[]).push(m.seconds);
  }
  function targetLabel(p){
   const swimmer=world.schools[p.from]?.athletes?.[p.athleteId]||p.source;
   const marks=Object.values(best(swimmer?.marks)).filter(m=>Ncaa2029.individual.includes(m.event));
   const ranked=marks.map(m=>({...m,rank:1+(eventTimes[m.event]||[]).filter(time=>time<m.seconds).length}))
    .sort((a,b)=>a.rank-b.rank||a.event.localeCompare(b.event));
   const m=ranked[0];
   return m?p.name+' · '+m.event+' '+fmt(m.seconds)+' · '+T('队内预计第 ','Projected team #')+m.rank:p.name;
  }
  for(const plan of plans){
   const row=document.createElement('div'), title=document.createElement('p');
   title.textContent=plan.name+' · '+({
    pending:T('等待去向确认','Departure pending'),ready:T('去向已确认','Departure confirmed'),staying:T('留在本队','Staying')
   })[plan.status];
   row.append(title);
   for(const [slot,label] of [['primary',T('首选','First choice')],['backup',T('备选','Backup')]]){
    const chosen=world.transferPortal[plan.choices[slot]];
    if(chosen){
     const saved=document.createElement('p');
     saved.textContent=label+' · '+chosen.name+(chosen.to&&chosen.to!==team?' · '+T('已去别处','Chose another destination'):'');
     if(!chosen.closed)saved.append(T(' · 8 月 16 日统一决定',' · Decision on August 16'));
     row.append(saved);
     if(!Dynasty.replaceableTransfer(world,team,plan.choices[slot]))continue;
    }
    if(plan.status==='staying'||state.date>=year+'-08-16')continue;
    const choices=entries.filter(([key,p])=>!used.has(key)&&p.from!==team&&!p.closed&&!p.to&&!p.offers[team]&&
     !world.commitments?.[team]?.[p.personId]&&year<p.entryYear+(p.fifthYear?5:4));
    if(!choices.length)continue;
    const select=document.createElement('select'), name=document.createElement('label'), button=document.createElement('button');
    for(const [key,p] of choices)select.add(new Option(targetLabel(p),key));
    name.append(label+' ',select);button.textContent=T('联系（2 小时）','Contact (2 hours)');
    button.onclick=()=>{
     if(!currentTab())return;
     try{
      Dynasty.prepareTransfer(team,plan.outgoing,select.value,slot,state.date);
      render();el('roster').querySelector('[data-replacement-plans]')?.setAttribute('open','');
      fail('已记录联系。','Contact recorded.');
     }catch{fail('候选人或工时不可用。','Candidate or coaching hours unavailable.')}
    };
    row.append(name,button);
   }
   panel.append(row);
  }
  section.append(panel);
 }
 for(const [key,p] of entries){
  const row=document.createElement('p');
  const from=(p.simulatedPortal?p.source?.originalSchool:null)||data.schools.find(s=>s.id===p.from)?.name||(p.from==='outside'?T('外校','Outside school'):p.from);
  const destination=p.to==='outside'?T('外校','Outside school'):data.schools.find(s=>s.id===p.to)?.name||p.to;
  const waiting=Dynasty.replacementStatus(world,team,key,year)==='waiting';
  const canOffer=!waiting&&!p.to&&!p.closed&&!p.offers[team]&&(state.date<year+'-08-16'||(p.playerReplacement?.date===state.date&&p.playerReplacement.team===team));
  row.innerHTML=esc(p.name)+(p.simulatedPortal?T('（模拟转学）',' (simulated transfer)'):'')+' · '+esc(from)+' · '+(p.to?esc([destination,p.arrivalOn].filter(Boolean).join(' · ')):
   p.closed?T('窗口已关闭','Window closed'):p.offers[team]?.accepted===false?T('本校报价已落选，预算已释放','Our offer was declined and funds released'):
    p.offers[team]?T('本校报价待比较','Our offer is pending'):waiting?T('递补暂不能报价','Replacement offer on hold'):T('等待转学','Seeking a transfer'));
  row.append(document.createTextNode(' · '+T('对本校好感度 ','Affinity for us ')+Dynasty.transferAffinity(world,key,team)));
  if(p.playerReplacement?.date===state.date&&p.playerReplacement.team===team&&!p.closed&&plans.some(plan=>Object.values(plan.choices).includes(key))){
   const deadline=document.createElement('small');
   deadline.textContent=' · '+T('去向将在本周报价机会结束后结算','Decision follows this week’s offer opportunity');
   row.append(deadline);
  }
  row.id='portal-'+key;row.tabIndex=-1;
  const terms=p.offers[team]?.creditTerms;
  if(terms)row.append(document.createTextNode(' · '+T('已借款升级全奖 · ','Full aid financed · ')+loanTerms(terms)));
  if(!p.closed&&!p.to&&p.from!==team&&p.offers?.[team]?.amount<p.offers?.[team]?.fullCost){
   const balances=Array.from({length:Math.max(2,p.entryYear+(p.fifthYear?5:4)-year)},(_,i)=>budgetFor(year+i).remaining);
   for(const extra of [0,1500]){
    for(const hours of [2,4,8]){
     const q=Dynasty.creditQuote(world,team,key,state.date,hours,extra,balances);
     if(!q)continue;
     const b=document.createElement('button');
     b.textContent=T('借 '+money(q.principal)+' 升至全奖','Borrow '+money(q.principal)+' for full aid')+(extra?' + '+money(extra):'')+' · '+hours+T(' 小时',' h');
     b.title=T('主教练信用 ','Coach trust ')+q.score+T(' · 授信上限 ',' · Limit ')+money(q.limit);
     b.onclick=()=>{
      if(!currentTab())return;
      if(!confirm(p.name+' · '+loanTerms(q))||!currentTab())return;
      const fresh=balances.map((_,i)=>budgetFor(year+i).remaining);
      const updated=Dynasty.creditQuote(Dynasty.state(),team,key,state.date,hours,extra,fresh);
      if(!updated||updated.principal!==q.principal||updated.delta!==q.delta||updated.next!==q.next||!Dynasty.financeTransfer(team,key,state.date,hours,extra,fresh))return fail('请核对预算和主教练工时','Check funds and head coach hours');
      render();document.getElementById(row.id)?.focus();
     };
     row.append(b);break;
    }
   }
  }
  if(canOffer){
   const source=p.source??Object.values(world.commitments?.[p.from]||{}).find(candidate=>candidate.id===p.athleteId);
   const full=cost(source??world.schools[p.from]?.athletes?.[p.athleteId]??{});
   const protectedExtra=p.from===team?Dynasty.protectedBonus(source):0;
   row.innerHTML+=' <label>'+T('年度奖学金','Annual scholarship')+
    ' <input data-transfer-aid type="number" min="0" max="'+full+'" value="'+Math.min(full,p.priorAward-protectedExtra)+'" step="0.01"></label>'+
    ' <label>'+T('年度额外补贴','Annual allowance')+' <input data-transfer-bonus type="number" min="'+protectedExtra+
    '" max="10000" value="'+protectedExtra+'" step="0.01"></label> <button>'+T('报价','Offer')+'</button> <span class="note" role="status" data-transfer-feedback></span>';
   const input=row.querySelector('[data-transfer-aid]'), bonus=row.querySelector('[data-transfer-bonus]'), feedback=row.querySelector('[data-transfer-feedback]');
   row.querySelector('button').onclick=()=>{
    if(!currentTab())return;
    feedback.textContent='';
    if(input.value===''){
     feedback.textContent=T('请填写年度奖学金；没有奖学金时填 0。','Enter an annual scholarship. Enter 0 if offering none.');input.focus();return;
    }
    if(!Number.isFinite(input.valueAsNumber)||input.valueAsNumber<0||input.valueAsNumber>full){
     feedback.textContent=T('年度奖学金必须介于 $0 与 '+money(full)+' 之间。','Annual scholarship must be between $0 and '+money(full)+'.');input.focus();return;
    }
    if(input.validity.stepMismatch){
     feedback.textContent=T('年度奖学金金额请精确到美分。','Enter the annual scholarship in cents, with at most two decimal places.');input.focus();return;
    }
    if(bonus.value===''){
     feedback.textContent=T('请填写年度额外补贴；不提供补贴时填 0（须满足受保护资助下限）。','Enter an annual allowance. Enter 0 if offering none, subject to protected aid minimums.');bonus.focus();return;
    }
    if(!Number.isFinite(bonus.valueAsNumber)||bonus.valueAsNumber<protectedExtra||bonus.valueAsNumber>10000){
     feedback.textContent=T('年度额外补贴必须介于 '+money(protectedExtra)+' 与 $10,000 之间。','Annual allowance must be between '+money(protectedExtra)+' and $10,000.');bonus.focus();return;
    }
    if(bonus.validity.stepMismatch){
     feedback.textContent=T('年度额外补贴金额请精确到美分。','Enter the annual allowance in cents, with at most two decimal places.');bonus.focus();return;
    }
    try{
     const room=Math.max(0,Math.min(...Array.from({length:p.entryYear+(p.fifthYear?5:4)-year},(_,i)=>budgetFor(year+i).remaining)))+
      (p.from===team&&!p.fifthYear?p.priorAward:0);
     Dynasty.offerTransfer(key,team,state.date,Number(input.value),full,room,Number(bonus.value));
     const resolved=Dynasty.state().transferPortal?.[key]?.to;
     render();
     if(resolved===team)fail('队员已接受报价。','The swimmer accepted the offer.');
     else if(resolved)fail('队员选择了其他去向。','The swimmer chose another destination.');
     else fail('已预留资助，队员会比较报价，最迟在窗口关闭时决定。','Aid reserved. The swimmer will compare offers by the window close.');
    }catch(error){
     feedback.textContent={
      'Transfer offer exceeds budget':T('奖学金加补贴须在每个剩余赛季的预算之内。','The scholarship and allowance must fit the budget in each remaining season.'),
      'Protected aid cannot be reduced':T('不能降低本队队员受保护的资助。','The swimmer’s protected aid cannot be reduced.')
     }[error.message]||T('当前无法报价。刷新后确认队员仍可接收报价。','This offer is unavailable. Refresh and confirm the swimmer is still eligible for an offer.');
    }
   };
  }
  if(!p.closed&&!p.to&&state.date<year+'-08-16')transferCallControls(row,world,key,p.from,p.athleteId,team);
  section.append(row);
 }
 el('roster').append(section);
}
function transferCallControls(row,world,key,from,id,team){
  const button=document.createElement('button');
  const topic=document.createElement('select');
  topic.setAttribute('aria-label',T('转会联系话题','Transfer call topic'));
  for(const [value,zh,en] of [['training','训练发展','Training'],['lineup','出场机会','Lineup'],['academics','学业','Academics'],['aid','奖学金','Scholarship']]){
   const option=document.createElement('option');option.value=value;option.textContent=T(zh,en);topic.append(option);
  }
  const person=world.transferPortal?.[key]||Object.values(world.commitments?.[from]||{}).find(p=>p.id===id);
  const calledThisWeek=world.recruitAffinity?.[person?.personId??id]?.[team]?.lastCallWeek===CoachEnergy.week(state.date);
  button.textContent=calledThisWeek?T('本周已联系','Contacted this week'):T('私下联系（2 小时）','Contact privately (2 hours)');
  button.disabled=calledThisWeek;
  button.onclick=()=>{
   if(!currentTab())return;
   try{
    const result=Dynasty.contactTransfer(from,id,team,state.date,topic.value,key);
    render();
    if(!key)el('roster').querySelector('[data-transfer-contacts]')?.setAttribute('open','');
    fail(callFeedback(result),callFeedback(result));
   }
   catch{fail('本周已联系、候选人不可用或工时不足。','Already contacted this week, unavailable swimmer, or insufficient hours.')}
  };
  row.append(topic,button);
}
function renderTransferContacts(world,year,team){
 const candidates=Object.entries(world.commitments||{}).flatMap(([from,people])=>from===team?[]:
  Object.values(people).filter(p=>Dynasty.recruitEligible(p,state.date)&&year+1<p.entryYear+4).map(p=>({from,p})));
 if(!candidates.length)return;
 const box=document.createElement('details');
 box.dataset.transferContacts='';
 box.innerHTML='<summary>'+T('私下接触其他队队员','Private transfer contacts')+'</summary><p>'+
  T('每次 2 小时，同一队员每周最多联系一次。联系会影响下个休赛期的挂牌意愿，也会提高对本校的好感度，后续加成递减。','Each call takes two hours. Call the same swimmer at most once a week. Calls affect willingness to enter next offseason’s portal and build affinity for your school, with diminishing returns.')+'</p>';
 for(const {from,p} of candidates){
  const row=document.createElement('p'), count=world.transferContacts?.[from+':'+p.id+':'+(year+1)]?.[team]?.count||0;
  row.textContent=p.name+' · '+(data.schools.find(s=>s.id===from)?.name||from)+' · '+count+T(' 次 · 对本校好感度 ',(count===1?' call':' calls')+' · affinity for us ')+Dynasty.transferAffinity(world,from+':'+p.id+':'+(year+1),team,p)+' ';
  transferCallControls(row,world,null,from,p.id,team);
  box.append(row);
 }
 el('roster').append(box);
}
el('expense-spend').onclick=()=>{
 if(!currentTab())return;
 const input=el('expense-amount'),status=el('expense-status');
 if(input.value===''&&!input.validity.badInput&&status.dataset.paid==='true')return;
 const amount=input.valueAsNumber,category=el('expense-category').value,year=CoachFinance.period(state.date);
 if(!Number.isSafeInteger(amount)||amount<1||!input.validity.valid){
  delete status.dataset.paid;
  status.textContent=T('金额无效：请输入至少 1 美元的整数金额。','Invalid amount: enter a whole-dollar amount of at least $1.');
  input.focus();
  return;
 }
 if(!CoachFinance.spend(state.school,state.date,category,amount,CoachEnergy.assistantCount(),aidFor(year),annualReserved(year),buffer(year))){
  delete status.dataset.paid;
  status.textContent=T('金额无效或球队预算不足。','Invalid amount or insufficient team budget.');
  return;
 }
 const labels={travel:['差旅','travel'],equipment:['设备','equipment']};
 const [zhCategory,enCategory]=labels[category]||[category,category];
 const zh='已支付'+zhCategory+'开支 $'+amount+'。',en='Paid $'+amount+' for '+enCategory+'.';
 note(zh,en);save();render();
 input.value='';
 status.dataset.paid='true';
 status.textContent=T(zh,en);
};
el('expense-amount').addEventListener('input',()=>{const status=el('expense-status');delete status.dataset.paid;status.textContent=''});
el('reestimate-aid').onclick=()=>{if(!currentTab())return;if(!confirm(T('重新计算本队全部队员的估算资助，并覆盖手动修改；第五年预测保留。继续吗？','Recalculate all estimated aid for this team and overwrite manual aid edits; fifth-year projections are kept. Continue?')))return;let estimates=initialAid();for(const a of school().roster.filter(a=>a.discipline==='swimming'))Object.assign(ms(a),{aid:estimates[a.id]||0,aidSource:'estimated'});note('已按当前规则重新估算球队资助。','Re-estimated team aid under current rules.');save();render()};
el('school').onchange=()=>{if(!currentTab())return;state.school=el('school').value;const expense=el('expense-status');delete expense.dataset.paid;expense.textContent='';save();render()};el('search').oninput=render;el('close').onclick=()=>el('dialog').close();
el('dialog').addEventListener('close',()=>{
 if(!candidateOpener||el('dialog').open)return;
 const {id,source}=candidateOpener;candidateOpener=null;
 const button=document.querySelector('[data-'+source+'="'+CSS.escape(id)+'"]');
 (button||el(source==='todo'?'todo-title':'search')).focus();
});
el('candidates').onclick=e=>{let b=e.target.closest('[data-person]');if(b&&currentTab()){candidateOpener={id:b.dataset.person,source:'person'};show(b.dataset.person)}};
function projectionLabel(value){return T(({unknown:'待评估',retain:'预测留队',leave:'预计离队'})[value],({unknown:'Undecided',retain:'Projected return',leave:'Projected departure'})[value])}
el('roster').onchange=e=>{if(!currentTab())return;let a=school().roster.find(a=>a.id===e.target.dataset.aid);if(a){const field=e.target,n=field.valueAsNumber,status=el('roster-edit-status');if(!Number.isFinite(n)||n<0){field.value=field.defaultValue;status.textContent=T('请输入非负资助金额；如不提供资助，请明确输入 0。原金额已保留。','Enter a non-negative aid amount; enter 0 explicitly for no aid. The previous amount was kept.');return}status.textContent='';Object.assign(ms(a),{aid:n,aidSource:'manual'});field.defaultValue=String(n);save();render(true)}};el('roster').onclick=e=>{if(!currentTab())return;let b=e.target.closest('[data-return]');if(!b)return;let a=school().roster.find(a=>a.id===b.dataset.return),v=ms(a);v.retention=({unknown:'retain',retain:'leave',leave:'unknown'})[v.retention];note(a.name+' 的第五年预测已更新。',a.name+': fifth-year projection updated.');el('roster').querySelector('[data-projection="'+CSS.escape(a.id)+'"]').textContent=projectionLabel(v.retention);el('roster-edit-status').textContent=T(a.name+'：第五年预测已更新。',a.name+': fifth-year projection updated.');save();render(true)};
el('detail').onclick=e=>{let action=e.target.dataset.action;if(!action||!currentTab())return;let p=person(el('detail').dataset.id),x=ps(p.id);x.club=el('trust-club')?.value.trim()||p.club||p.clubName||'';
 if(action!=='buffer'&&action!=='revoke'){
  const decision=resolutionIndex(Dynasty.state()).get(p.id);
  if(decision==='outside'){fail('该候选人已选择其他出路。','This candidate chose another path.');return}
  if(decision&&decision!==state.school){fail('该候选人已承诺其他学校。','This candidate already committed elsewhere.');return}
  if(x.committed||decision===state.school){fail('该候选人已承诺本校。','This candidate already committed to your school.');return}
 }
 if(action==='revoke'){if(!confirm(T('撤销已作出的承诺会伤害球队、教练及相关俱乐部的信用。继续？','Revoking a commitment damages school, coach and associated club trust. Continue?')))return;try{Dynasty.revokeCommitment(state.school,p.id,state.date,x.club||null);x.committed=false;x.offered=false;x.interest='unsure';delete x.deadline;note('撤销对 '+p.name+' 的承诺；信用事件已记录。','Revoked the commitment to '+p.name+'; trust incident recorded.')}catch(err){fail('无法撤销：'+err.message,'Unable to revoke: '+err.message);return}}
 if(['call','offer','bonus','decide','visit'].includes(action)&&Dynasty.recruitingClosed(state.date)){
  fail('游泳招募暂停期，不能联系或报价，不扣工时。','Swimming recruiting shutdown. No contact or offers. No hours charged.');return
 }
 if(action==='call'){if(Dynasty.state().recruitAffinity?.[p.id]?.[state.school]?.lastCallWeek===CoachEnergy.week(state.date)){fail('本周已经联系过，请下周再打。','Already called this week. Try again next week.');return}if(CoachEnergy.remaining(state.date)<1){fail('本周体力不足。','Insufficient energy.');return}if(!CoachEnergy.spend(state.date,1,{keep:Dynasty.rest(state.date)?0:CoachEnergy.trainingHours})){fail('需为本周训练留出工时。','Leave enough hours for this week’s training.');return}x.calls++;let quality=RecruitSeasonAI.contactQuality(Dynasty.state(),state.school,state.date,p,window.AssistantTeam?.recruitingFactor(state.school,state.date,CoachEnergy.lastWorker?.())??1,x.club||undefined);const result=Dynasty.recordManualAffinityCall(p,state.school,state.date,el('candidate-call-topic').value,quality);x.recruitingQuality=((x.recruitingQuality??1)*(x.calls-1)+quality)/x.calls;if(!x.offered)x.interest=Math.random()<Math.min(.9,.7*quality)?'interested':'unsure';const feedback=callFeedback(result);el('candidate-call-notes').textContent=feedback+' · '+callNotes(Dynasty.state(),p,state.school);note(p.name+' · '+feedback,p.name+' · '+feedback)}
 if(action==='buffer'){state.buffers??={};if(CoachEnergy.remaining(state.date)<2){fail('本周体力不足。','Insufficient energy.');return}if(buffer()>=20000){fail('已达到本阶段缓冲上限。','This phase’s funding buffer is exhausted.');return}if(!CoachEnergy.spend(state.date,2,{keep:Dynasty.rest(state.date)?0:CoachEnergy.trainingHours,headOnly:true,kind:'administration'})){fail('没有任何一位教练能在预留训练后腾出两小时。','No coach has two free hours after reserving training.');return}let rank={'Virginia':1,'Stanford':2,'Texas':3,'California':4,'Tennessee':5,'Michigan':6,'Indiana':7,'Louisville':8,'NC State':9,'Florida':10,'Alabama':11,'Ohio St':12,'Wisconsin':13,'Southern California':14,'Georgia':15,'Minnesota':16}[school().name]||16;let ok=Math.random()<(.35+(16-rank)*.025);if(ok){const value=state.buffers[state.school],world=Dynasty.state(),entry=world.recruitAI?.entryYear||world.recruitSolo?.entryYear||2028;if(typeof value==='number')state.buffers[state.school]={2028:value};state.buffers[state.school]??={};state.buffers[state.school][entry]=Math.min(20000,buffer(entry)+5000)}note(ok?'校方同意增加 $5,000 预算。':'校方未批准追加预算。',ok?'The school approved $5,000 in additional funding.':'The school declined additional funding.')}
 if(action==='visit'){
  if(Dynasty.recruitingClosed(el('visit-date').value,true)){fail('该日不能访校。','Visits restricted on this date.');return}
  const date=el('visit-date').value,d=new Date(date+'T12:00:00Z');
  if(x.calls<2||date<state.date||date<visitStart||date>visitEnd||d.getUTCDay()!==6){fail('请先在不同的游戏周各联系一次，再选择 9 月至 11 月尚未过去的周六。','Make two calls in separate game weeks and choose a Saturday from September through November that has not passed.');return}
  if(x.visit===date){fail('这个日期已经预约。','This visit is already scheduled.');return}
  if(x.visit&&x.visit<state.date){fail('已完成的访校不能改期。','A completed visit cannot be rescheduled.');return}
  const visits=state.visits?.[p.id]||[],aiVisits=Dynasty.state().recruitAI?.contacts?.[p.id]||[];
  if(visits.some(v=>v.date===date&&v.school!==state.school)||aiVisits.some(v=>v.date===date&&v.school!==state.school)||(!x.visit&&visits.length+aiVisits.length>=5)){fail('候选人同一周末只能访一校，最多访校五次。','One visit per weekend and at most five visits per candidate.');return}
  const visitWorld=Dynasty.state();
  const visitSeed=visitWorld.recruitAI?.outsideSeed??visitWorld.recruitSolo?.outsideSeed??1;
  if(!RecruitSeasonAI.acceptsVisit(visitWorld,visitSeed,state.school,p,date,x.club||undefined)){
   fail('候选人考虑招募信用后婉拒了这次访校。','The recruit declined this visit after weighing recruiting credibility.');return;
  }
  const training=Dynasty.rest(CoachEnergy.week(date))?0:CoachEnergy.trainingHours;
  if(!CoachEnergy.canReserveVisit(p.id,date,training)){fail('访校当周必须保留训练工时。主教练需有 8 小时；有助教的队伍还需至少一名助教有 8 小时。','Keep the week’s training hours free. The head coach needs 8 hours; if the team has assistants, at least one also needs 8 hours.');return}
  const y=CoachFinance.period(state.date),funds=[CoachEnergy.assistantCount(),aidFor(y),annualReserved(y),buffer(y)];
  const bookingNew=!x.visit;
  if(bookingNew&&CoachFinance.summary(state.school,state.date,...funds).remaining<RecruitSeasonAI.visitCost){fail('安排访校的 $1,500 差旅预算不足。','Insufficient team funds for the $1,500 visit travel cost.');return}
  const previous=CoachEnergy.visitReservation(p.id);
  if(!CoachEnergy.reserveVisit(p.id,date,training,p)){fail('无法保存访校工时。','Unable to save visit hours.');return}
  let paid=!bookingNew;
  if(bookingNew)try{paid=CoachFinance.spend(state.school,state.date,'visits',RecruitSeasonAI.visitCost,...funds)}catch{}
  if(!paid){
   CoachEnergy.restoreVisit(p.id,previous);
   fail('安排访校的 $1,500 差旅预算不足。','Insufficient team funds for the $1,500 visit travel cost.');return
  }
  state.visits??={};state.visits[p.id]=visits.filter(v=>v.school!==state.school);
  state.visits[p.id].push({school:state.school,date});x.visit=date;Dynasty.recordRecruitVisit(p.id,date,state.school);
  note('安排 '+p.name+' 于 '+date+' 访校（接待教练各 8 小时）。','Scheduled '+p.name+' for '+date+' (8 hours per host).');
  save();render();
  el('booked-visit-date').textContent=date;
  visitControls(x,state.date);
  el('detail-status').textContent=bookingNew
   ?T('访校已安排：','Visit scheduled for ')+date
   :T('访校已改期至：','Visit rescheduled to ')+date;
  return;
 }
 if(action==='bonus'){
  const engine=window.RecruitSeasonAI, ai=Dynasty.state().recruitAI;
  const amount=Number(el('offer-bonus').value);
  if(!x.offered||!x.visit||x.visit>state.date||(x.deadline&&x.deadline<state.date)||
     !engine.canAddBonus(ai,p.id,state.school,x,state.date,state)||
     !engine.validBonus(amount,yearBudget()-reserved())){
   fail('需要两份有效全奖报价、可用预算，且每份报价只能追加一次。','Requires two valid full offers, available funds and no existing allowance.');return;
  }
  if(!CoachEnergy.spend(state.date,engine.bonusHours,{keep:Dynasty.rest(state.date)?0:CoachEnergy.trainingHours,split:false,kind:'bonusResearch'})){
   fail('没有足够的调研工时。','Insufficient research hours.');return;
  }
  x.bonus=amount;
  note('追加一次性补贴 '+money(amount)+'。','Added a one-time allowance of '+money(amount)+'.');
 }
 if(action==='offer'){if(Dynasty.state().recruitAI?.teams?.[state.school]?.offers.some(o=>o.person===p.id&&o.status==='pending')){fail('该候选人已有接手前发出的有效报价。','An inherited offer is still active for this recruit.');return}const bonus=x.offered?(Number(x.bonus)||0):0;const entered=el('fraction').value.trim();if(!entered){fail('请输入奖学金比例（0–100%）。不提供奖学金请明确输入 0。','Enter a scholarship percentage (0–100%). For no scholarship, enter 0 explicitly.');return}let q=Number(entered),c=cost(p),amount=c*q/100+(q===100?bonus/4:0),remaining=yearBudget()-reserved()+(x.offered?x.cost*x.percent/100+(Number(x.bonus)||0)/4:0);if(!x.visit||x.visit>state.date){fail('完成访校后才能报价。','A visit must be completed before an offer.');return}if(q>0&&!fit(p).length&&!x.offered){fail('目前没有匹配的已知项目缺口。','No known event need is currently open.');return}if(!Number.isFinite(q)||q<0||q>100||amount>Math.max(0,remaining)){fail('比例无效或超过预计可用预算。','Invalid percentage or insufficient projected aid.');return}if(bonus&&q!==100){fail('已承诺补贴的报价须维持全奖。','An offer with an allowance must remain a full scholarship.');return}if(!x.offered){delete x.bonus;delete x.deadline}x.cost=c;x.percent=q;x.entryYear=p.entryYear||2028;x.offered=true;x.interest='offer';x.deadline=offerDeadline(el('deadline').value,state.date,x.deadline);note('向 '+p.name+' 报价 '+q+'%。','Offered '+p.name+' '+q+'%.')}
 if(action==='decide'){if(!x.offered){fail('请先提出报价。','Make an offer first.');return}const week=decisionRequestWeek(x,state.date);if(!week){fail('本校本周已询问过这名候选人，请推进一周后再试。','Your school already asked this week. Advance a week before asking again.');return}x.lastDecisionWeek=week;const result=Dynasty.requestRecruitDecision(p,state.school,school().name,state.date,state);if(result===state.school)note(p.name+' 口头承诺 '+school().name+'。',p.name+' verbally committed to '+school().name+'.');else if(result)note(p.name+' 已选择其他学校或校外机会。',p.name+' chose another school or an outside opportunity.');else note(p.name+' 决定继续考虑。',p.name+' continues to consider the offers.');}

 save();
 if(action==='call'){
  render();el('call-count').textContent=x.calls;
  fail('已记录通话（1 小时）。','Call logged (1 hour).');
  return;
 }
 el('dialog').close();render()};
el('advance').onclick=()=>{if(!currentTab())return;const result=Dynasty.advance();if(!result.ok){fail('本周教练工时不足，无法推进训练。','Not enough coaching hours to advance training.');return}try{state=JSON.parse(localStorage.getItem(storage))||state}catch{}state.date=result.date;shownCalendar=Dynasty.calendarStamp();expireOffers();save();window.SchoolWatch?.evaluate(data,Dynasty.state().activeSchool||state.school,result.date);render()};
el('reset').onclick=()=>{if(!currentTab())return;if(confirm(T('清除本浏览器的招募进度并取消尚未发生的访校？已完成的访校和比赛日历不变。','Clear recruiting progress in this browser and cancel upcoming visits? Completed visits and the game date will stay.'))){Dynasty.clearUpcomingRecruitVisits();state=retainCompletedVisitsAfterReset(defaultState(),Dynasty.state(),data.schools);save();render()}};
function validate(value){
 if(!value||!Array.isArray(value.schools)||!value.schools.length||!Array.isArray(value.people)||!value.schools.every(s=>s?.id&&s.name&&Array.isArray(s.roster)&&Array.isArray(s.history))||!value.people.every(p=>p?.id&&p.name&&Array.isArray(p.marks)))throw Error(T('数据格式不受支持。','Unsupported data format.'));
 const unique=items=>new Set(items.map(item=>String(item.id))).size===items.length;
 if(!unique(value.schools))throw Error(T('招募数据包含重复的学校 ID。','Recruiting data contains duplicate school IDs.'));
 if(!unique(value.people))throw Error(T('招募数据包含重复的候选人 ID。','Recruiting data contains duplicate candidate IDs.'));
 return value;
}
async function readRecruitFile(file){
 if(file.size>16*1024*1024)throw Error(T('数据包过大。','Data pack is too large.'));
 if(!file.name.toLowerCase().endsWith('.zip'))return file.text();
 const bytes=new Uint8Array(await file.arrayBuffer()),v=new DataView(bytes.buffer);if(bytes.length<30||v.getUint32(0,true)!==0x04034b50)throw Error('Invalid ZIP');
 const flags=v.getUint16(6,true),method=v.getUint16(8,true),size=v.getUint32(18,true),plain=v.getUint32(22,true),nameLen=v.getUint16(26,true),offset=30+nameLen+v.getUint16(28,true),name=new TextDecoder().decode(bytes.slice(30,30+nameLen));
 if(flags&9||![0,8].includes(method)||name!=='recruiting.json'||plain>16*1024*1024||offset+size>bytes.length)throw Error('Invalid recruiting ZIP');
 let content=bytes.slice(offset,offset+size);if(method===8){let stream=new Blob([content]).stream().pipeThrough(new DecompressionStream('deflate-raw'));content=new Uint8Array(await new Response(stream).arrayBuffer())}if(content.length!==plain)throw Error('Corrupt recruiting ZIP');return new TextDecoder('utf-8',{fatal:true}).decode(content)
}
el('import').onchange=async e=>{if(!currentTab())return;try{let file=e.target.files[0];if(!file)return;let raw=await readRecruitFile(file);if(!currentTab())return;let text=raw.trim().replace(/^window\.RECRUIT_DATA\s*=\s*/,'').replace(/;\s*$/,'');let next=validate(JSON.parse(text));if(!db)throw Error(T('浏览器离线存储不可用。','Browser offline storage is unavailable.'));await dbop('put',next);data=next;Dynasty.registerTransferFunding(data);referencePeople=data.people;if(!state||!data.schools.some(s=>s.id===state.school))state=defaultState();save();fail('已导入招募数据。','Recruiting data imported.');render()}catch(err){fail('导入失败：'+err.message,'Import failed: '+err.message)}e.target.value=''};
el('demo').onclick=async()=>{if(!currentTab())return;if(!confirm(T('载入演示会重置本机招募进度、移除导入的招募数据，并取消尚未发生的访校。继续吗？','Loading the demo resets local recruiting progress, removes imported recruiting data, and cancels upcoming visits. Continue?')))return;try{if(db)await dbop('delete')}catch{}Dynasty.clearUpcomingRecruitVisits();data=demo;referencePeople=demo.people;state=defaultState();save();render()};
(async()=>{setText();el('status').textContent=T('正在载入招募存档…','Loading recruiting save…');let stored=null;try{db=await openDB();stored=await dbop('get')}catch{data=demo}if(stored!==null&&stored!==undefined){try{data=validate(stored)}catch(err){el('status').textContent=T('无法加载本机招募数据：','Cannot load saved recruiting data: ')+err.message+T('。原数据未删除。请从统一存档导出备份，恢复修正后的存档。',' Original data was kept. Export a backup from Game saves, then restore a corrected save.');return}}referencePeople=data.people;try{state=JSON.parse(localStorage.getItem(storage))||defaultState();state.visits??={};state.buffers??={};state.cohortSeed??=Math.floor(Math.random()*4294967295)||1}catch{state=defaultState()}if(!data.schools.some(s=>s.id===state.school))state=defaultState();el('status').textContent='';render();for(const control of document.querySelectorAll('[data-recruit-loading]'))control.disabled=false})();

// This preview uses game budget and gap calculations and does not alter the save.
el('ai-title').textContent=T('16 校 AI 招募试算','16-school AI recruiting simulation');
el('ai-note').textContent=T('按开档资料和当前资助预测试算，不写入正式存档；预算和策略只影响试算，随机种子也用于启用正式对手 AI。2027 年赤字尚未解决的学校不能给出有奖学金的报价。','Uses opening data and current aid estimates without changing the save. Budget and strategy are preview-only; the seed is also used to enable live opponent AI. Schools with an unresolved 2027 deficit cannot make funded offers.');
el('ai-budget-label').prepend(document.createTextNode(T('试算年度预算 $ ','Preview annual budget $ ')));
el('ai-seed-label').prepend(document.createTextNode(T('随机种子 ','Seed ')));
el('ai-mode-label').prepend(document.createTextNode(T('试算策略 ','Preview strategy ')));
el('ai-run').textContent=T('运行 AI 试算','Run AI simulation');
const aiLive=document.createElement('div');el('ai-result').before(aiLive);
function showLiveAI(){
 let ai=Dynasty.state().recruitAI;if(!ai){aiLive.textContent=T('正式存档的对手 AI 尚未启用。','Opponent AI is not enabled in this save.');return}
 const people=Object.fromEntries(ai.people.map(p=>[p.id,p.name])),top=ai.people.filter(p=>p.ranking2028>=1&&p.ranking2028<=25),results={inside:0,outside:0,undecided:0};
 for(const p of top){const d=ai.decisions[p.id];results[d==='outside'?'outside':d?'inside':'undecided']++}
 const summary=T('前 25 名：16 校 ','Top 25: modeled schools ')+results.inside+T(' · 其他学校 ',' · other schools ')+results.outside+T(' · 未决定 ',' · undecided ')+results.undecided;
 const rows=ai.log.slice(-10).reverse().map(x=>{const target=x.team==='outside'?T('其他学校（模拟）','Other school (simulated)'):(ai.teams[x.team]?.name||x.team),aid=Number.isFinite(x.percent)?' · '+x.percent+'%':'';return '<p>'+esc(x.date)+' · '+esc(people[x.person]||x.person)+' · '+esc(target)+esc(aid+(x.bonus?' · '+T('一次性补贴 ','One-time allowance ')+money(x.bonus):''))+'</p>'}).join('');
 aiLive.innerHTML='<p>'+T('对手 AI 已启用；最近决定','Opponent AI enabled; recent decisions')+'</p><p>'+esc(summary)+'</p>'+rows;
}
const renderWithLive=render;render=(keepRosterControls=false)=>{renderWithLive(keepRosterControls);showLiveAI()};showLiveAI();
el('ai-start').textContent=T('在正式存档启用对手 AI','Enable opponent AI in save');
function aiInputs(preview){
 const status=el('ai-input-status');status.textContent='';
 const budget=el('ai-budget'),seed=el('ai-seed');
 const amount=budget.valueAsNumber,number=seed.valueAsNumber;
 if(preview&&(!Number.isSafeInteger(amount)||amount<500000)){
  status.textContent=T('年度预算须为至少 $500,000 的整数金额。','Enter a whole-dollar budget of at least $500,000.');budget.focus();return null;
 }
 if(!Number.isInteger(number)||number<1||number>4294967295){
  status.textContent=T('随机种子须为 1 至 4294967295 的整数。','Enter a whole number from 1 to 4294967295 for the seed.');seed.focus();return null;
 }
 return {budget:amount,seed:number};
}
el('ai-start').onclick=()=>{if(!currentTab())return;const inputs=aiInputs(false);if(!inputs)return;let oldSchool=state.school,oldDate=state.date;try{if(data.schools.length!==16)throw Error(T('请先导入 16 校招募数据。','Import the 16-school recruiting data first.'));if(Dynasty.state().date!=='2026-06-15')throw Error(T('只能在开档日启用。','Enable only on opening day.'));let base={};state.date='2026-06-15';for(const s of data.schools){state.school=s.id;CoachEnergy.selectTeam(s.id,s.staff||[]);let gs=gaps();base[s.id]={remaining26:budgetFor(2026).remaining,remaining27:budgetFor(2027).remaining,years:Object.fromEntries([2028,2029,2030,2031].map(y=>[y,budgetFor(y).remaining])),pool:releasedBudget(),gaps:Object.fromEntries(Object.entries(gs).map(([e,a])=>[e,a.map(x=>x.t)])),capacity:CoachEnergy.capacity(),coaches:CoachEnergy.roster()}}let ai=RecruitSeasonAI.init(data,base,{seed:inputs.seed,player:Dynasty.state().activeSchool||oldSchool});Dynasty.configureRecruitAI(ai);showLiveAI();fail('对手 AI 已启用，随后每周推进时自动行动并写入统一存档。','Opponent AI enabled. It acts each week and is stored in the unified save.')}catch(e){fail('启用失败：'+e.message,'Unable to enable: '+e.message)}finally{state.school=oldSchool;state.date=oldDate;CoachEnergy.selectTeam(school().id,school().staff||[])}};
el('ai-run').onclick=()=>{if(!currentTab())return;const inputs=aiInputs(true);if(!inputs)return;let oldSchool=state.school,oldDate=state.date;try{let base={};state.date='2026-06-15';for(const s of data.schools){state.school=s.id;CoachEnergy.selectTeam(s.id,s.staff||[]);let gs=gaps();base[s.id]={remaining26:budgetFor(2026).remaining,remaining27:budgetFor(2027).remaining,years:Object.fromEntries([2028,2029,2030,2031].map(y=>[y,budgetFor(y).remaining])),pool:releasedBudget(),gaps:Object.fromEntries(Object.entries(gs).map(([e,a])=>[e,a.map(x=>x.t)])),capacity:CoachEnergy.capacity(),coaches:CoachEnergy.roster()}}let result=RecruitAI.run(data,base,{budget:inputs.budget,seed:inputs.seed,mode:el('ai-mode').value});if(!result.candidateCount){el('ai-result').textContent=T('当前数据没有带排名的候选人可供试算。内置演示仍可手动招募；要比较策略，请从训练与比赛的数据包页导入 16 校完整离线包。','No ranked candidates are available for this preview. Manual recruiting still works in the built-in demo. To compare strategies, import the complete 16-school bundle in Training and meets → Packs.');return}let list=Object.values(result.teams);el('ai-result').innerHTML='<p>'+T('本次试算：','Preview parameters: ')+money(result.budget)+' · '+T('随机种子 ','Seed ')+result.seed+' · '+(result.mode==='depth'?T('梯队','Depth'):T('头部','Top'))+'</p><p>'+T('候选人','Candidates')+': '+result.candidateCount+' · '+T('有成绩','With marks')+': '+result.knownCount+'</p><div class="scroll"><table><thead><tr>'+[T('学校','School'),T('访校','Visits'),T('承诺','Commits'),T('全奖 / 部分 / 自费','Full / partial / none'),T('2027 余额','2027 balance'),T('2028 余额','2028 balance')].map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+list.map(t=>'<tr><td>'+esc(t.name)+'</td><td>'+t.visits.length+'</td><td>'+t.commitments.length+'</td><td>'+[t.commitments.filter(c=>c.percent===100).length,t.commitments.filter(c=>c.percent>0&&c.percent<100).length,t.commitments.filter(c=>c.percent===0).length].join(' / ')+'</td><td>'+money(t.remaining27)+'</td><td>'+money(t.years[2028])+'</td></tr>').join('')+'</tbody></table></div>'}catch(e){fail('AI 试算失败：'+e.message,'AI simulation failed: '+e.message)}finally{state.school=oldSchool;state.date=oldDate;CoachEnergy.selectTeam(school().id,school().staff||[])}};
