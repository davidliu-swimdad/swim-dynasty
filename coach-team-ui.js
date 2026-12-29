'use strict';
(async()=>{
 const en=new URLSearchParams(location.search).get('lang')==='en',T=(z,e)=>en?e:z,el=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),money=n=>(n<0?'-$':'$')+Math.round(Math.abs(n)).toLocaleString('en-US');
 el('home').href=en?'en.html':'index.html';el('home').textContent=T('主菜单','Main menu');el('title').textContent=T('教练团队','Coaching staff');document.documentElement.lang=en?'en':'zh-CN';document.title=T('Swim Dynasty · 教练团队','Swim Dynasty · Coaching staff');
 function dbget(db,store,key){return new Promise((resolve,reject)=>{const q=indexedDB.open(db,1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains(store))q.result.createObjectStore(store)};q.onerror=()=>reject(q.error);q.onsuccess=()=>{const db=q.result,tx=db.transaction(store),r=tx.objectStore(store).get(key);r.onsuccess=()=>{resolve(r.result||null);db.close()};r.onerror=()=>reject(r.error)}})}
 let data;try{data=await dbget('swim-dynasty-recruit-data','data','swim-dynasty-recruit-data-v2')}catch{}
 const world=Dynasty.state(),team=world.activeSchool||'demo',date=world.date;
 const demo={id:'demo',name:T('演示大学','Demo University'),staff:[],roster:[{id:'a',name:'Demo Senior',year:'Senior',discipline:'swimming'},{id:'b',name:'Demo Junior',year:'Junior',discipline:'swimming'}],history:[{id:'a',event:'100 Free',seconds:50,date:'2026-01-01',course:'SCY'},{id:'b',event:'200 Back',seconds:117,date:'2026-01-01',course:'SCY'}],recruits2027:[]};
 const s=team==='demo'?demo:data?.schools?.find(x=>x.id===team);if(!s){el('status').textContent=T('请先导入完整离线包并选择球队。','Import the complete bundle and choose a school first.');return}
 const profiles=CoachEnergy.profiles(s.staff||[]);AssistantTeam.ensure(team,profiles);CoachEnergy.selectTeam(team,s.staff||[]);
 const grades={'Fr.':1,Freshman:1,'1st Year':1,'So.':2,Sophomore:2,'2nd Year':2,'R-So.':2,'Jr.':3,Junior:3,'3rd Year':3,'Sr.':4,Senior:4,'4th Year':4,'Gr.':5,'Fifth Year':5,'5th Year':5};
 let state={};const costs=data?.schoolCosts?.[s.name]||{nonresident:70000};function refreshRecruitState(){try{state=JSON.parse(localStorage.getItem('swim-dynasty-recruit-v2')||'{}')}catch{state={}}}
 const estimates=CoachFinance.rosterAid(s,costs);
 function aid(year){let existing=s.roster.filter(a=>a.discipline==='swimming').reduce((sum,a)=>{const grade=grades[a.year];if(!grade)return sum;const info=state.members?.[team]?.[a.id]||{},max=grade===5||info.retention==='retain'?5:4;return sum+(grade+year-2026<=max?CoachFinance.rosterAidAmount(estimates[a.id],info):0)},0);const incoming=year>=2027&&year<=2030?(s.recruits2027||[]).reduce((sum,a)=>sum+CoachFinance.fixedRecruitAid(a,costs),0):0;return existing+incoming}
 function budgetAt(year,day,w){
  const reserved=CoachFinance.scholarshipReserve(team,year,state,w),extra=CoachFinance.classBuffer(team,year,state);
  return CoachFinance.summary(team,day,CoachEnergy.assistantCount(),aid(year),reserved,extra);
 }
 function minBudget(){
  refreshRecruitState();
  const w=Dynasty.state(),start=AssistantTeam.nextWeek(date),first=CoachFinance.period(start),current=CoachFinance.period(date);
  const entries=[...Object.values(state.people?.[team]||{}),...Object.values(w.commitments?.[team]||{})];
  const lastYear=entries.reduce((last,p)=>Math.max(last,(Number(p.entryYear)||2028)+3),Math.max(2031,first+3));
  return CoachFinance.salaryRoom(start,lastYear,y=>budgetAt(y,y===current?date:y+'-06-15',w).remaining);
 }
 function showStale(current){
  if(current.date===date&&(current.activeSchool||'demo')===team)return false;
  const content=el('content'),status=el('status'),focused=document.activeElement;
  const restoreFocus=content.contains(focused)||panel.contains(focused);
  content.replaceChildren();
  panel.hidden=true;
  status.textContent=T('共享赛历或学校已变化，请刷新。','Calendar or school changed; refresh.');
  if(restoreFocus)status.focus();
  return true;
 }
 function draw(message=''){if(showStale(Dynasty.state()))return;CoachEnergy.selectTeam(team,s.staff||[]);const list=AssistantTeam.future(team,date),available=minBudget(),balance=budgetAt(CoachFinance.period(date),date,Dynasty.state()).remaining,assignLabel={training:T('训练','Training'),recruiting:T('招募','Recruiting'),balanced:T('均衡','Balanced')};el('status').textContent=message;const acting=SchoolOffice.headAt(team,date).sourceId,pending=SchoolOffice.headAt(team,AssistantTeam.nextWeek(date)).sourceId;
 el('content').innerHTML='<p>'+esc(s.name)+' · '+esc(date)+' · '+T('本季预计余额','Projected balance this season')+' <strong id="staff-balance">'+money(balance)+'</strong> · '+T('下周可新增的年薪额度','Annual salary room for changes starting next week')+' '+money(Math.max(0,available))+'</p>'+(balance<0?'<p>'+T('降薪或解雇从下周起节省本季工资。签约前也可以在学校体育部协商预算。','Pay cuts or dismissals save payroll starting next week. Before signing, you can also negotiate the budget with the athletics department.')+' <a href="school.html?lang='+T('zh','en')+'">'+T('查看学校协议','Review the school agreement')+'</a></p>':'')+'<p>' +T('初始人数参考球队公开名单；助教姓名和能力均为虚构。工资计入球队预算，招聘和解雇下周生效。','Initial counts follow the team staff listing; assistant names and abilities are fictional. Salaries use the team budget; hiring and dismissal take effect next week.')+'</p><p>'+T('训练效率提升为待校准的游戏假设；参加训练的教练各记 24 小时。','Training effects are provisional; each attending coach records 24 hours.')+'</p>'+list.map(c=>{const interim=acting===c.id||pending===c.id,lock=interim||c.end?'disabled':'',nextTerms=c.terms?.find(t=>t.start===AssistantTeam.nextWeek(date))??c;return '<article class="panel"><h2>'+esc(c.name)+' · '+esc(c.title==='associate'?T('副主教练','Associate coach'):T('助教','Assistant coach'))+'</h2>'+(interim?'<p>'+T(acting===c.id?'代理主教练任职中，暂不可调整职级或工资，也不可解雇。':'已安排下周代理主教练，暂不可调整职级或工资，也不可解雇。',acting===c.id?'Serving as interim head coach; title, salary and dismissal are locked.':'Scheduled to serve as interim head coach next week; title, salary and dismissal are locked.')+'</p>':'')+'<p>'+T('训练','Training')+' '+c.ability.training+' · '+T('招募','Recruiting')+' '+c.ability.recruiting+' · '+T('管理','Management')+' '+c.ability.management+' · '+T('年薪','Annual salary')+' '+money(c.salary)+'</p><p>'+T('训练经验','Training experience')+' '+Math.round(c.experience.training)+'h · '+T('招募经验','Recruiting experience')+' '+Math.round(c.experience.recruiting)+'h · '+T('训练熟练度','Training proficiency')+' '+Math.round(100*AssistantTeam.proficiency(c,'training'))+'% · '+T('招募熟练度','Recruiting proficiency')+' '+Math.round(100*AssistantTeam.proficiency(c,'recruiting'))+'% · '+T('开始','Starts')+' '+esc(c.start)+(c.end?' · '+T('结束','Ends')+' '+esc(c.end):'')+(c.terms?.some(t=>t.start>date)?' · '+T('待生效','Scheduled')+': '+esc(c.terms.filter(t=>t.start>date).sort((a,b)=>a.start.localeCompare(b.start))[0].start)+' / '+esc(c.terms.filter(t=>t.start>date).sort((a,b)=>a.start.localeCompare(b.start))[0].title==='associate'?T('副主教练','Associate'):T('助教','Assistant'))+' / '+money(c.terms.filter(t=>t.start>date).sort((a,b)=>a.start.localeCompare(b.start))[0].salary):'')+'</p><label>'+T('工作重点','Assignment')+' <select data-assign="'+esc(c.id)+'" '+(c.end?'disabled':'')+'>'+Object.entries(assignLabel).map(([v,label])=>'<option value="'+v+'" '+(c.assignment===v?'selected':'')+'>'+label+'</option>').join('')+'</select></label> <label>'+T('职级','Title')+' <select data-title="'+esc(c.id)+'" '+lock+'><option value="assistant" '+(nextTerms.title!=='associate'?'selected':'')+'>'+T('助教','Assistant')+'</option><option value="associate" '+(nextTerms.title==='associate'?'selected':'')+'>'+T('副主教练','Associate')+'</option></select></label> <label>'+T('年薪','Annual salary')+' <input type="number" min="30000" max="300000" step="1" data-salary="'+esc(c.id)+'" value="'+nextTerms.salary+'" '+lock+'></label> <button data-terms="'+esc(c.id)+'" '+lock+'>'+T('保存职级和工资','Save title and salary')+'</button> <button data-fire="'+esc(c.id)+'" '+lock+'>'+T('解雇','Dismiss')+'</button><p class="note" role="status" tabindex="-1"></p></article>'}).join('')+'<h2>'+T('招聘虚拟助教','Hire fictional assistant')+'</h2><p>'+T('每人年薪 $70,000，按雇用天数计薪；未来访校的教练名单会随之调整。','Annual salary $70,000, prorated by employment days; future visit staff are updated.')+'</p>'+[T('训练专长','Training specialist'),T('招募专长','Recruiting specialist'),T('均衡','Balanced')].map((v,i)=>'<button data-hire="'+i+'" '+(available<70000?'disabled':'')+'>'+v+'</button> ').join('')}
 function updateStaff(action,update){const prior=localStorage.getItem(AssistantTeam.key);const result=action();if(!update(result)){if(prior===null)localStorage.removeItem(AssistantTeam.key);else localStorage.setItem(AssistantTeam.key,prior);throw Error(T('无法更新访校安排。','Unable to update visits.'))}return result}
 function staffMessage(error){
  const messages={
   'Invalid title or salary':T('请输入 30,000 到 300,000 美元之间的整数年薪。','Enter a whole-dollar annual salary from $30,000 to $300,000.'),
   'Insufficient annual budget':T('下周生效的年度预算额度不足，请调低年薪。','The annual salary room is too low for this change. Enter a lower salary.'),
   'At most two associate coaches':T('最多只能有两名副主教练。','A team can have at most two associate coaches.'),
   'Coach unavailable':T('这名教练已不可调整，请刷新。','This coach is no longer available. Refresh the page.'),
   'Invalid assignment':T('请选择有效的工作重点。','Select a valid assignment.')
  };
  return messages[error.message]??error.message;
 }
 function staffNote(control,message){const status=control.closest('article')?.querySelector('[role="status"]')??el('status');status.textContent=message}
 function redrawStaff(control,key,id,message){
  const focused=document.activeElement===control;
  draw();
  const updated=el('content').querySelector('[data-'+key+'="'+CSS.escape(id)+'"]');
  if(!updated){el('status').textContent=message;return}
  staffNote(updated,message);
  if(focused)(updated.disabled?(updated.closest('article')?.querySelector('select:not(:disabled),button:not(:disabled)')??updated.closest('article')?.querySelector('[role="status"]')):updated)?.focus({preventScroll:true});
 }
 el('content').onchange=e=>{const control=e.target,id=control.dataset.assign;if(id){if(showStale(Dynasty.state()))return;try{AssistantTeam.assign(team,id,control.value);redrawStaff(control,'assign',id,T('工作重点已保存。','Assignment saved.'))}catch(error){staffNote(control,staffMessage(error))}}};
 el('content').onclick=e=>{const b=e.target.closest('button');if(!b||showStale(Dynasty.state()))return;try{if(b.dataset.hire!==undefined){updateStaff(()=>AssistantTeam.hire(team,date,minBudget(),Number(b.dataset.hire)),hired=>CoachEnergy.updateUpcomingStaff(hired.id,hired.start,true));const focused=document.activeElement===b,slot=b.dataset.hire;draw(T('助教下周加入。','Assistant joins next week.'));if(focused)(el('content').querySelector('[data-hire="'+CSS.escape(slot)+'"]:not(:disabled)')??el('status')).focus({preventScroll:true})}else if(b.dataset.terms){const id=b.dataset.terms,title=el('content').querySelector('[data-title="'+CSS.escape(id)+'"]').value,pay=Number(el('content').querySelector('[data-salary="'+CSS.escape(id)+'"]').value);AssistantTeam.setTerms(team,id,date,title,pay,minBudget());redrawStaff(b,'terms',id,T('职级和工资下周生效。','Title and salary take effect next week.'))}else if(b.dataset.fire){if(!confirm(T('确认让这名助教下周离队？此操作不能撤销。','Dismiss this assistant effective next week? This cannot be undone.')))return;updateStaff(()=>AssistantTeam.fire(team,b.dataset.fire,date),end=>CoachEnergy.updateUpcomingStaff(b.dataset.fire,end,false));redrawStaff(b,'fire',b.dataset.fire,T('助教下周离队。','Assistant leaves next week.'))}}catch(error){staffNote(b,staffMessage(error))}};
 const panel=document.createElement('section');
 panel.className='panel';
 panel.id='research';
 el('content').after(panel);
 const labels=[T('出发','Start'),T('转身','Turn'),T('海豚腿','Dolphin kick'),T('自由泳','Freestyle'),T('仰泳','Backstroke'),T('蛙泳','Breaststroke'),T('蝶泳','Butterfly'),T('接力交接','Relay exchange')];
 let meetCarePolicy='adaptive';
 function drawSkills(selection=null,restoreFocus=false,trainingFocus=null){
  const w=Dynasty.state();
  if(showStale(w))return;
  const S=window.DynastySkills, staff=Dynasty.skillStaff(team,date);
  const athletes=Object.values(w.schools[team]?.athletes||{});
  const option=(value,label)=>'<option value="'+esc(value)+'">'+esc(label)+'</option>';
  panel.innerHTML='<h2>'+T('研究与特技','Research and skills')+'</h2><form id="skill-plan"><label>'+T('教练','Coach')+' <select name="coach">'+staff.map(c=>option(c.worker,c.name+' · '+T('沟通','Communication')+' '+Dynasty.coachRatings(c).communication+' · '+T('研究基础','Research aptitude')+' '+Dynasty.coachRatings(c).research+' · '+T('研究经验系数','Research proficiency')+' '+S.ability(w.research?.[S.identity(team,c)]).toFixed(1))).join('')+'</select></label> <label>'+T('领域','Domain')+' <select name="domain">'+S.domains.map((d,i)=>option(d,labels[i])).join('')+'</select></label> <label>'+T('总结工时','Review hours')+' <input name="hours" type="number" min="0" max="8" value="0" required></label> <label>'+T('专项培养','Skill practice')+' <select name="athlete">'+option('',T('不改变队员计划','Leave practice unchanged'))+athletes.map(a=>option(a.id,a.name)).join('')+'</select></label> <label><input type="checkbox" name="supervised"> '+T('主教练参与（1 小时）','Head coach participates (1 hour)')+'</label> <button>'+T('应用','Apply')+'</button></form><p class="note" role="status"></p><p>'+T('先安排培养并推进一周，再用工时总结该专项的训练记录。','Schedule practice and advance a week, then spend hours reviewing that specialty’s practice notes.')+'</p><ul>'+
   S.domains.map((d,i)=>'<li>'+labels[i]+' · '+T('团队经验','Team knowledge')+' '+S.knowledge(w,staff.map(c=>S.identity(team,c)),d).toFixed(1)+' / 100 · '+T('可总结','Review available')+' '+(w.schools[team]?.researchNotes?.[d]||0)+' h</li>').join('')+'</ul>'+
   athletes.filter(a=>a.skills||a.skillFocus).map(a=>'<p>'+esc(a.name)+' · '+(a.skillFocus?labels[S.domains.indexOf(a.skillFocus)]+' · ':'')+Object.entries(a.skills||{}).map(([d,v])=>labels[S.domains.indexOf(d)]+' '+v.toFixed(1)).join(' / ')+'</p>').join('');
  const training=document.createElement('section'),club=w.schools[team];
  const phases={adapt:T('适应期','Adjustment'),plateau:T('平台期','Plateau'),break:T('突破期','Breakthrough'),normal:T('稳定期','Steady')};
  const restWeek=Dynasty.rest(date);
  const tutorEligible=athletes.filter(a=>Dynasty.eligible(a,date,null)&&!['out','rehab'].includes(a.health?.stage));
  training.innerHTML='<h3>'+T('本周训练','This week')+'</h3><button type="button">'+T('备课 +2 小时','Prepare +2 hours')+'</button> '+(club.preparation?.date===date?club.preparation.hours:0)+'/10 h <select aria-label="'+T('个别指导','Individual coaching')+'">'+(tutorEligible.length?tutorEligible.map(a=>option(a.id,a.name+' · '+phases[Dynasty.phaseFor(a)]+(club.tutors?.date===date&&club.tutors.ids.includes(a.id)?' ✓':''))).join(''):option('',T('暂无可指导队员','No swimmers available')))+'</select><button type="button">'+T('个别指导 2 小时','Coach individually for 2 hours')+'</button>';
  const tutorChoice=training.querySelector('select');
  tutorChoice.dataset.tutorChoice='';
  tutorChoice.disabled=restWeek||!tutorEligible.length;
  tutorChoice.setAttribute('aria-describedby',restWeek?'rest-week-training-note':'tutor-availability');
  training.querySelectorAll('button')[0].disabled=restWeek;
  training.querySelectorAll('button')[1].disabled=restWeek||!tutorEligible.length;
  if(restWeek){
   const note=document.createElement('p');
   note.id='rest-week-training-note';
   note.textContent=T('本周为休息周：暂停备课、个别指导及训练复核与伤病跟进；仍可进行招募。','Rest week: preparation, individual coaching, weekly training reviews and injury-care scheduling are paused. Recruiting is still available.');
   training.querySelector('h3').after(note);
   for(const control of [tutorChoice,...training.querySelectorAll('button')])control.setAttribute('aria-describedby',note.id);
  }
  const tutorHelp=document.createElement('p');
  tutorHelp.id='tutor-availability';
  tutorHelp.hidden=restWeek;
  tutorHelp.textContent=T('伤停和康复中的队员暂不能安排个别指导；请使用本周伤病跟进。','Swimmers who are injured or in rehab are unavailable for individual coaching; schedule weekly injury care instead.');
  training.append(tutorHelp);
  const trainingStatus=document.createElement('p');
  trainingStatus.id='training-action-status';trainingStatus.className='note';trainingStatus.setAttribute('role','status');
  training.append(trainingStatus);
  const trainingNotice=()=>el('training-action-status');
  training.querySelectorAll('button').forEach((b,i)=>{
   const action=i?'tutor':'prepare';
   b.dataset.trainingAction=action;
   b.onclick=()=>{
    if(showStale(Dynasty.state()))return;
    const id=tutorChoice.value,focused=document.activeElement===b;
    if((i&&!id)||!Dynasty.planTraining(team,date,i?id:null))trainingNotice().textContent=T('请检查休息周、剩余工时或重复安排。','Check rest weeks, available time or duplicate assignments.');
    else{
     drawSkills(new FormData(editor));
     const choice=panel.querySelector('[data-tutor-choice]');
     if(choice&&Array.from(choice.options).some(option=>option.value===id))choice.value=id;
     if(focused)panel.querySelector('[data-training-action="'+action+'"]')?.focus({preventScroll:true});
     trainingNotice().textContent=i?T('已安排个别指导（2 小时）。','Individual coaching scheduled (2 hours).'):T('已安排备课（2 小时）。','Preparation scheduled (2 hours).');
    }
   };
  });
  const loadField=document.createElement('label'),load=document.createElement('select');
  load.id='trainingLoad';
  load.add(new Option(T('常规','Standard'),'standard'));
  load.add(new Option(T('加量','Increased'),'increased'));
  load.value=club.trainingLoad||'standard';
  loadField.append(T('全队默认负荷 ','Default team load '),load);
  const loadHelp=document.createElement('p');
  loadHelp.id='load-help';
  loadHelp.textContent=T('备课提升训练质量。加量能提高训练刺激，也会加重疲劳。个人安排和已安排的恢复优先。','Preparation improves coaching. Extra load adds stimulus and fatigue. Individual plans and scheduled recovery take priority.');
  load.setAttribute('aria-describedby',loadHelp.id);
  training.querySelector('h3').after(loadField,loadHelp);
  load.onchange=()=>{
   if(showStale(Dynasty.state()))return;
   const focused=document.activeElement===load;
   if(!Dynasty.chooseTrainingLoad(team,date,load.value)){draw();return}
   drawSkills(new FormData(editor));
   if(focused)el('trainingLoad')?.focus({preventScroll:true});
  };
  const options={standard:T('常规','Standard'),recover:T('减量恢复','Recovery'),technique:T('技术优先','Technique'),push:T('增加负荷','More load')};
  for(const a of athletes.filter(v=>Dynasty.eligible(v,date,null))){
   const o=a.observations,info=document.createElement('details'),heading=document.createElement('summary'),choice=document.createElement('select');
   heading.textContent=a.name+' · '+(o?.weeks>=6?T('建议','Suggested')+' '+options[Dynasty.developmentPlan(a)]:T('观察中','Observing'));
   if(a.meetPrep)heading.textContent+=T(' · 竞技状态 ',' · Form ')+Math.round(a.meetPrep.form)+T(' · 备战程度 ',' · Preparation ')+Math.round(a.meetPrep.ready);
   const stage=a.health?.stage;
   const screening=a.health?.events?.find(e=>e.date===date&&e.stage==='screen');
   if(screening&&screening.reason!=='miss')heading.textContent+=T(' · 教练发现风险',' · Coach flagged risk');
   if(stage==='out'&&a.health.grade)heading.textContent+=' · '+({minor:T('轻度','Minor'),moderate:T('中度','Moderate'),major:T('严重','Major')})[a.health.grade]+' · '+a.health.left+T(' 周',' weeks');
   if(stage&&stage!=='fit'&&stage!=='warning')heading.textContent+=' · '+({out:T('伤停','Injured'),warning:T('伤病预警','Warning'),rehab:T('康复中','Rehab'),return:T('复出观察','Return monitoring')})[stage];
   if(a.session?.date===date)heading.textContent+=T(' · 已安排',' · Scheduled');
   const feedback={fresh:T('轻松','Fresh'),stable:T('尚可','Manageable'),tired:T('疲劳','Tired')};
   info.append(heading,document.createTextNode([
    o?.weeks>=6?T('近期负荷反应 ','Recent strain ')+(o.strain>.65?T('高','High'):o.strain<.32?T('低','Low'):T('中','Medium')):T('训练观察不足','More practice needed'),
    o?.tests?o.testDate+T(' 八周自测趋势 ',' Eight-week trend ')+(o.progress<0?T('回落','Declining'):o.progress<.00007?T('缓慢','Slow'):T('进步','Improving')):T('等待自测','Awaiting assessment'),
    o?.feedback?o.talkDate+' '+feedback[o.feedback]:T('暂无近期反馈','No recent feedback')
   ].join(' · ')+' '));
   choice.add(new Option(T('跟随全队方案','Follow team plan'),''));
   for(const [v,label] of Object.entries(options))choice.add(new Option(label,v));
   choice.value=a.trainingChoice||'';choice.setAttribute('aria-label',a.name);
   const focusKey=trainingFocus===a.id;
   if(focusKey)info.open=true;
   choice.onchange=()=>{
   if(showStale(Dynasty.state()))return;
    const focused=document.activeElement===choice;
    if(!Dynasty.chooseTraining(team,date,a.id,choice.value))draw();
    else drawSkills(new FormData(editor),false,a.id);
    if(focused)panel.querySelector('select[data-training-focus]')?.focus({preventScroll:true});
   };
   if(focusKey)choice.dataset.trainingFocus='';
   const evidence=document.createElement('p');
   const recent=a.history.filter(w=>!w.rest&&w.scale).slice(-32);
   const progress=recent.reduce((s,w)=>s+w.delta/w.scale,0)/Math.max(1,recent.length);
   const unknown=T('继续观察','Keep observing');
   const tolerance=recent.filter(w=>w.plan==='standard'||w.plan==='push');
   const good=tolerance.filter(w=>w.delta>0).length;
   evidence.textContent=[
    T('成长潜力估计 ','Potential estimate ')+(recent.length<24?unknown:progress>.00015?T('较高','High'):progress>.00007?T('中等','Moderate'):T('暂未显现','Not yet evident')),
    T('训练适应 ','Load tolerance ')+(tolerance.length<8?unknown:good/tolerance.length>.8?T('良好','Good'):T('可能不适应','Possibly struggling')),
    T('恢复 ','Recovery ')+(o?.weeks>=6?(o.strain>.65?T('偏慢','Slow'):o.strain<.32?T('较快','Fast'):T('一般','Moderate')):unknown)
   ].join(' · ');
   const review=document.createElement('p'),r=o?.review;
   review.textContent=(r?r.date+' · '+options[r.plan]+' → '+options[r.next]+' · '+T('进步判断 ','Estimated trend ')+(r.estimate<0?T('退步','Decline'):r.estimate<.00007?T('缓慢','Slow'):T('改善','Improving'))+' · ':'')+
    T('距离复核还剩 ','Training weeks to review ')+(8-(a.planCycle?.weeks||0))+T(' 个训练周。手动加减量到期回到球队方案。','. Manual load changes expire at review.');
   info.append(evidence,review,choice);training.append(info);
  }
  const care=document.createElement('button');
  care.type='button';care.disabled=restWeek;if(restWeek)care.setAttribute('aria-describedby','rest-week-training-note');care.dataset.weeklyCare='';care.textContent=T('安排本周分析与伤病跟进','Schedule weekly reviews and injury care');
  const strategy=document.createElement('select');
  for(const [value,label] of Object.entries({adaptive:T('赛前按风险判断','Assess pre-meet risk'),reduce:T('赛前预警即减量','Reduce on pre-meet alert'),race:T('赛前预警仍备战','Continue on pre-meet alert')})){
   const option=document.createElement('option');option.value=value;option.textContent=label;strategy.append(option);
  }
  strategy.value=meetCarePolicy;
  strategy.onchange=()=>{if(!showStale(Dynasty.state()))meetCarePolicy=strategy.value};
  strategy.disabled=date.slice(5)<'02-01'||date.slice(5)>'03-25';
  strategy.setAttribute('aria-label',T('本周大赛备战','Meet preparation this week'));
  care.onclick=()=>{
   const current=Dynasty.state();
   if(showStale(current))return;
   const focused=document.activeElement===care;
   const previous=new Set(Object.values(current.schools[team]?.athletes||{}).filter(a=>a.session?.date===date).map(a=>a.id));
   const hours=CoachEnergy.remaining(date);
   Dynasty.staffCare(team,date,true,meetCarePolicy);
   const added=Object.values(Dynasty.state().schools[team]?.athletes||{}).filter(a=>a.session?.date===date&&!previous.has(a.id)).length;
   const spent=hours-CoachEnergy.remaining(date);
   drawSkills(new FormData(editor));
   if(focused)panel.querySelector('[data-weekly-care]')?.focus({preventScroll:true});
   el('weekly-care-status').textContent=added
    ?T('本次新增安排 '+added+' 人，共使用 '+spent+' 小时。','New sessions: '+added+' swimmer(s), '+spent+' h used.')
    :T('本次没有新增安排。请查看队员详情和剩余工时。','No new sessions scheduled. Check swimmer details and available hours.');
  };
  const help=document.createElement('p');
  help.textContent=T('每人复核 1 小时，预警处置 2 小时，康复及复出跟进每周 1 小时。','Per swimmer: 1 h for review, 2 h for a warning, 1 h per week for rehab or return.');
  const careStatus=document.createElement('p');
  careStatus.id='weekly-care-status';careStatus.className='note';careStatus.setAttribute('role','status');
  training.prepend(help,strategy,care,careStatus);
  for(const coach of staff){
   const p=Dynasty.recoveryProfile(coach),line=document.createElement('p');
   line.textContent=coach.name+' · '+T('恢复管理 ','Recovery ')+p.management+(p.prevention?T(' · 伤病预防',' · Injury prevention'):'');
   training.append(line);
  }
  panel.prepend(training);
  const editor=el('skill-plan'), notice=()=>panel.querySelector('#skill-plan + [role="status"]');
  if(selection){
   for(const key of ['coach','domain','athlete'])editor.elements[key].value=selection.get(key);
   editor.elements.supervised.checked=selection.has('supervised');
   if(restoreFocus)editor.querySelector('button').focus({preventScroll:true});
  }
  editor.onsubmit=e=>{
   e.preventDefault();
   if(showStale(Dynasty.state()))return;
   const form=new FormData(editor),focused=editor.contains(document.activeElement);
   try{
    const hours=Number(form.get('hours'));
    Dynasty.planSkills(team,date,form.get('coach'),form.get('domain'),hours,form.get('athlete'),form.has('supervised'));
    drawSkills(form,focused);
    notice().textContent=hours?T('已完成研究，已更新剩余记录。','Review recorded. Available notes have been updated.'):
     T('已安排专项培养。推进一周后再查看训练记录。','Practice scheduled. Advance a week to collect notes.');
    draw();
   }catch(error){
    const messages={
     'Complete specialty practice before reviewing it':T('该专项的训练记录不足。先安排专项培养并推进一周，或减少总结工时。','Not enough notes for this specialty. Schedule practice first and advance a week, or reduce the review hours.'),
     'Insufficient research hours':T('该教练在保留训练工时后无法完成总结。请减少工时或换一位教练。','This coach cannot review that long after reserving training time. Reduce the hours or choose another coach.'),
     'Insufficient supervision hours':T('主教练没有额外 1 小时协作。可取消主教练参与再试。','The head coach has no hour available to collaborate. Try again without head coach participation.'),
     'Invalid skill plan':T('请选择合格队员安排专项，或填写 1–8 小时进行总结。','Choose an eligible swimmer for practice, or enter 1–8 hours for a review.')
    };
    notice().textContent=messages[error.message]??T('无法保存计划。请刷新并确认执教学校和日期。','Unable to save the plan. Refresh and check the active school and date.');
   }
  };
 }
 if(team==='demo')Dynasty.register(demo);
 draw();
 drawSkills();
 if(location.hash==='#research')panel.scrollIntoView();
})();
