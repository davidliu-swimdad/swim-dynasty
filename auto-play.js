'use strict';
const en=document.documentElement.lang==='en';
const tr=(zh,english)=>en?english:zh;
document.documentElement.lang=en?'en':'zh-CN';
const el=id=>document.getElementById(id);
const watchPicker=el('watch-school'),weekPicker=el('watch-week'),watchControls=el('watch-controls');
const takeoverButton=el('takeover'),resumeLink=el('manual-resume');
let runInput,watchRows=[],settledWeek=0;
const copyButton=el('copy-debug'),copyStatus=el('copy-status');
const status=el('status'), runButton=el('run'), schoolPicker=el('school'),strategyPicker=el('strategy');
for(const [id,value] of Object.entries({
 'watch-label':tr('观战学校','Watch school'),'week-label':tr('已结算周','Completed week'),
 takeover:tr('从本周另开微操档','Start manual save from this week'),
 'manual-resume':tr('打开微操存档','Open manual save'),
 'school-label':tr('学校','School'),'strategy-label':tr('招募','Recruiting'),'training-label':tr('训练','Training'),
 'management-label':tr('管理与教练团队','Management and staff'),'research-label':tr('研究','Research'),
 run:tr('开始自动试玩','Start autoplay'),'copy-debug':tr('收集调试信息','Copy diagnostic report')
}))el(id).textContent=value;
const takeoverNote=document.createElement('p');
takeoverNote.id='takeover-note';
takeoverNote.style.flexBasis='100%';
takeoverNote.textContent=tr('接手会替换当前微操档。旧档可在「统一存档」下载，观战不会中断。','Taking over replaces the active manual save. Download the old save in Game saves. Spectating continues.');
watchControls.append(takeoverNote);
takeoverButton.setAttribute('aria-describedby',takeoverNote.id);
const optionLabels={
 recruit:{baseline:['均衡','Balanced'],focus:['重点跟进','Targeted'],broad:['广泛接触','Broad'],adaptive:['按缺口调整','Adaptive']},
 training:{balanced:['均衡','Balanced'],race:['大赛专项','Championship skills'],development:['培养新人','Develop newcomers']},
 management:{retain:['稳定教练团队','Staff continuity'],reinforce:['招募补强','Recruiting reinforcement'],economize:['精简分工','Lean assignments']},
 research:{rotate:['轮换专项','Rotate specialties'],focus:['集中研究','Focused research'],pause:['暂缓总结','Pause research']}
};
const pickers={recruit:strategyPicker,training:el('training'),management:el('management'),research:el('research')};
const optionName=(kind,value)=>tr(...optionLabels[kind][value]);
for(const [kind,picker] of Object.entries(pickers))
 for(const key of Object.keys(optionLabels[kind]))picker.add(new Option(optionName(kind,key),key));
function selectDefaults(){
 for(const [kind,value] of Object.entries(CoachStrategy.opening()))pickers[kind].value=value;
}

let bundle;
const controls=[runButton,schoolPicker,...Object.values(pickers)];
async function loadBundle(){
 status.textContent=tr('正在载入 16 校离线包…','Loading the 16-school offline bundle…');
 try{
  bundle=await BundleImport.loadComplete();
  schoolPicker.replaceChildren(...bundle.recruiting.schools.map(s=>new Option(s.name,s.id)));
  watchPicker.replaceChildren(...bundle.recruiting.schools.map(s=>new Option(s.name,s.id)));
  selectDefaults();
  for(const control of controls)control.disabled=false;
  status.textContent='';
  const career=readCareer();
  if(career){
   schoolPicker.value=career.team;
   el('career-status').textContent=careerText(career.departure);
   runButton.textContent=tr('继续观战','Continue as spectator');
  }
 }catch(error){
  status.textContent=tr('离线包载入失败。','Could not load the offline bundle.')+' '+error.message;
 }
}
loadBundle();
function readCareer(){
 try{
  const world=JSON.parse(localStorage.getItem('swim-dynasty-unified-v1')||'null');
  const team=world?.activeSchool;
  const departure=team&&SchoolOffice.departure(team,world.date);
  return departure?{team,departure}:null;
 }catch{return null}
}
function careerText(departure){
 const reason={performance:tr('绩效解雇','Performance dismissal'),misconduct:tr('违规开除','Misconduct dismissal'),
  nonrenewal:tr('到期不续约','Contract not renewed')}[departure.reason]??departure.reason;
 return tr('原执教生涯结束','Original tenure ended')+' · '+departure.date+' · '+reason+
  ' · '+tr('合同补偿 ','Severance ')+dollars(departure.settlement)+
  (departure.review?.rank?(' · '+tr('最后评审名次 ','Last reviewed rank ')+departure.review.rank):'');
}
function text(tag,value){
 const node=document.createElement(tag);
 node.textContent=value;
 return node;
}
const dollars=value=>Number.isFinite(value)?'$'+Math.round(value).toLocaleString('en-US'):'—';
const teamName=id=>bundle.recruiting.schools.find(s=>s.id===id)?.name??id;
function table(headers,rows){
 const node=document.createElement('table');
 const heading=node.createTHead().insertRow();
 for(const header of headers)heading.append(text('th',header));
 const body=node.createTBody();
 for(const row of rows){const line=body.insertRow();for(const value of row)line.append(text('td',value??'—'))}
 return node;
}
function eventRow(event,focus){
 let summary='',details;
 switch(event.kind){
 case 'opening':case 'strategy':{
  summary=event.kind==='opening'?teamName(focus)+tr(' 开档',' opens'):tr('续约后复核教练策略','Coaching strategy reviewed after renewal');
  details=document.createElement('div');
  details.append(text('p',tr('年度预算 ','Annual budget ')+dollars(event.contract?.budget??event.budget)+
   (event.contract?' · '+tr('排名目标 ','Rank target ')+event.contract.rank+' · '+tr('招募目标 ','Recruit target ')+event.contract.commitments:'')));
  if(event.prior)details.append(text('p',tr('上年预算 ','Prior budget ')+dollars(event.prior.budget)+
   ' · '+tr('上年排名目标 ','Prior rank target ')+event.prior.rank+' · '+tr('上年招募目标 ','Prior recruit target ')+event.prior.commitments));
  details.append(table([tr('策略','Strategy'),tr('原方案','Previous'),tr('现方案','Current')],
   Object.entries(event.strategy).map(([kind,value])=>[el(({recruit:'strategy',training:'training',management:'management',research:'research'})[kind]+'-label').textContent,
    event.previous?optionName(kind,event.previous[kind]):'—',optionName(kind,value)])));

  break;
 }
 case 'staff':
  summary=tr('教练团队分工','Coaching staff assignments');
  details=document.createElement('div');
  details.append(text('p',event.reason==='opening'?tr('按开局管理策略分工。','Opening management strategy.') : tr('续约后复核分工。','Assignments reviewed after renewal.')),
   table([tr('教练','Coach'),tr('职级','Title'),tr('分工','Assignment')],event.assignments.map(([name,assignment,title])=>
    [name,title==='associate'?tr('副主教练','Associate head coach'):tr('助教','Assistant coach'),
     ({training:tr('训练','Training'),recruiting:tr('招募','Recruiting'),balanced:tr('均衡','Balanced')})[assignment]])));
  break;
 case 'school-progress':
  summary=teamName(event.team)+' · '+tr(event.year+' 届进度',event.year+' recruiting progress');
  details=table([tr('访校','Visits'),tr('报价','Offers'),tr('承诺','Commits'),tr('当年预算余额','Annual budget room')],[[event.visits,event.offers,event.recruits,dollars(event.room)]]);
  if(event.names.length){const body=document.createElement('div');body.append(details,text('p',event.names.join(' · ')));details=body}
  break;
 case 'agreement':{
  summary=event.carried?tr('继承原校方协议','Existing school agreement'):tr('校方谈判 · 接受首价','School agreement · Opening offer accepted');
  const terms=value=>value?[dollars(value.salary),dollars(value.budget),value.rank,value.commitments,value.continuity+'%']:['—','—','—','—','—'];
  details=table([tr('方案','Terms'),tr('工资','Salary'),tr('球队预算','Team budget'),tr('名次目标','Rank target'),
   tr('招募目标','Recruiting target'),tr('阵容延续','Roster continuity')],
   [[tr('上份协议','Previous agreement'),...terms(event.prior)],[tr('校方首价','School opening offer'),...terms(event.schoolOffer)],
    [tr('签署方案','Signed agreement'),...terms(event.contract)]]);
  if(event.rankBasis?.positions.length){
   const body=document.createElement('div');
   body.append(details,text('p',tr('往届 NCAA 名次 ','Recent NCAA finishes ')+
    event.rankBasis.positions.map(row=>(row.year+1)+' #'+row.rank).join(' · ')+
    tr(' · 预计名次 ',' · Expected finish ')+event.rankBasis.expected+
    (event.rankBasis.rosterLoss?tr(' · 阵容损失例外',' · Roster-loss adjustment'):'')));
   details=body;
  }
  break;
 }
 case 'practice':
  summary=tr('专项训练计划','Specialty training plan')+' · '+event.name;
  details=text('p',optionName('training',event.strategy)+' · '+event.domain+' · '+tr('自动试玩记录个人专项安排。','Autoplay records individual specialty assignments.'));
  break;
 case 'fifth':{
  const outcome={accepted:tr('接受留队','Accepted'),declined:tr('婉拒','Declined'),skipped:tr('未发邀请','No invitation')}[event.status];
  const reason={'returning lineup contributor':tr('预计能继续贡献阵容','Projected lineup contributor'),
   'limited projected contribution':tr('预计阵容贡献有限','Limited projected contribution'),
   'low loyalty':tr('留队意愿较低','Low loyalty'),
   'insufficient scholarship room':tr('奖学金预算不足','Insufficient scholarship room'),
   'insufficient coach time':tr('教练工时不足','Insufficient coaching hours')}[event.reason];
  summary=event.name+' · '+tr('第五年留队','Fifth year')+' · '+outcome;
  details=table([tr('原因','Reason'),tr('工时','Hours'),tr('拟给奖学金','Proposed aid'),tr('可用预算','Available budget'),tr('计入预算','Charged')],
   [[reason,event.hours,dollars(event.aid),dollars(event.budgetRoom),dollars(event.cost)]]);
  break;
 }
 case 'relationship':{
  const action={talk:tr('一对一谈话','One-on-one'),promise:tr('谈话并承诺出场','Lineup promise'),
   support:tr('专项支持','Individual support'),team:tr('团建','Team building')}[event.action];
  const reason={'lineup confidence':tr('改善对出场前景的信心','Improve confidence in lineup prospects'),
   'competitive swimmer with low loyalty':tr('支持忠诚度下降的有竞争力队员','Support a competitive swimmer whose loyalty fell'),
   'several swimmers with low loyalty':tr('多位队员忠诚度下降','Several swimmers lost loyalty')}[event.reason];
  summary=(event.name?event.name+' · ':'')+action;
  details=table([tr('原因','Reason'),event.action==='team'?tr('每位教练工时','Hours per coach'):tr('工时','Hours'),
   tr('费用','Cost'),tr('队员人数','Swimmers'),tr('忠诚度合计变化','Total loyalty change')],
   [[reason,event.hours,dollars(event.cost),event.participants,event.gain]]);
  break;
 }
 case 'promise-result':
  summary=event.name+' · '+(event.status==='kept'?tr('出场承诺兑现','Lineup promise kept'):tr('出场承诺跳票','Lineup promise broken'));
  details=text('p',tr('承诺日 ','Promised ') +event.promisedOn+' · '+tr('忠诚度变化 ','Loyalty change ')+event.gain+
   (event.status==='broken'?tr(' · 教练信用 -7',' · Coach credibility -7'):''));
  break;
 case 'research':
  summary=tr('研究工时小结','Research hours summary');
  details=table([tr('专项','Specialty'),tr('工时','Hours')],Object.entries(event.hours));
  break;
 case 'recruit':
  summary=tr(event.year+' 届承诺 · ',event.year+' commitment · ')+event.name;
  details=table([tr('学校','School'),tr('访校','Visit'),tr('报价日','Offer'),tr('奖学金','Aid'),tr('补贴','Allowance')],
   event.offers.map(o=>[teamName(o.schoolId),o.visit,o.date,o.percent+'%',dollars(o.bonus??0)]));
  break;
 case 'recruit-summary':
  summary=tr(event.year+' 届招募小结',event.year+' recruiting summary');
  details=table([tr('访校','Visits'),tr('报价','Offers'),tr('承诺','Commitments')],[[event.visits,event.offers,event.commits]]);
  break;
 case 'flip':
  summary=event.name+' · '+tr(event.accepted?'改承诺成功':'改承诺未成',event.accepted?'Commitment flipped':'Flip declined');
  details=table([tr('原校','From'),tr('新校','To'),tr('原年奖额','Prior annual aid'),tr('新年奖额','New annual aid'),
   tr('接受概率','Acceptance odds'),tr('固定随机值','Seeded roll')],
   [[teamName(event.from),teamName(event.team),dollars(event.priorAid),dollars(event.aid),
    (event.chance*100).toFixed(2)+'%',(event.roll*100).toFixed(2)+'%']]);
  break;
 case 'ncaa':case 'conference':{
  const index=event.standings.findIndex(row=>row.id===focus);
  summary=event.league+' · '+tr('第 '+(index+1)+' 名','Place '+(index+1))+' · '+event.standings[index].points+tr(' 分',' points');
  details=document.createElement('div');
  details.append(table([tr('名次','Place'),tr('队伍','Team'),tr('积分','Points')],event.standings.map((row,i)=>[i+1,row.team,row.points])));
  const highlights=event.highlights.filter(row=>row.team===focus);
  if(highlights.length)details.append(text('h3',tr('本队前八名项目','Team top-eight finishes')),
   table([tr('项目','Event'),tr('运动员','Swimmer'),tr('名次','Place'),tr('积分','Points')],highlights.map(row=>[row.event,row.name,row.place,row.points])));
  break;
 }
 case 'transfer':
  summary=event.name+' · '+teamName(event.from)+' → '+teamName(event.to)+(event.fifth?tr(' · 第五年',' · Fifth year'):'');
  details=table([tr('学校','School'),tr('报价日','Offer date'),tr('年度奖学金','Annual aid'),tr('预留','Reserved')],
   Object.entries(event.offers).map(([id,o])=>[teamName(id),o.date,dollars(o.amount),dollars(o.reserved)]));
  break;
 case 'portal':summary=event.name+tr(' 进入门户',' entered the portal');details=text('p',tr('原年度资助 ','Prior annual aid ')+dollars(event.priorAward));break;
 case 'signed':summary=event.name+tr(' 正式签约',' signed');details=text('p',tr('预计入队 ','Arrival ')+event.arrival+' · '+dollars(event.aid));break;
 case 'review':summary=tr('年度评审','Annual review')+' · '+dollars(event.budget);details=table([tr('项目','Metric'),tr('实际','Actual'),tr('目标','Target')],
  (event.review.components||[]).map(x=>[tr(({rank:'排名',relay:'接力',trust:'信用',commitments:'承诺',continuity:'延续'})[x.name]??x.name,x.name),x.actual,x.target])); break;
 case 'training':summary=tr('夏训','Summer training');details=table([tr('周次','Week'),tr('计划','Plan')],event.weeks.map(w=>[w.date,w.rest?tr('休息','Rest'):tr('训练','Training')])); break;
 default:return null;
 }
 const row=document.createElement('details');row.dataset.date=event.date;row.append(text('summary',event.date+' · '+summary),details);
 return row;
}
let report;
copyButton.onclick=async()=>{
 if(!report)return;
 const payload='Swim Dynasty autoplay diagnostics\n'+JSON.stringify(report,null,2);
 copyStatus.hidden=false;
 copyStatus.replaceChildren();
 try{
  await navigator.clipboard.writeText(payload);
  copyStatus.textContent=tr('调试信息已复制，可以直接粘贴到对话。','Diagnostics copied. Paste them into the conversation.');
 }catch{
  const field=document.createElement('textarea');
  field.rows=7;
  field.readOnly=true;
  field.value=payload;
  field.setAttribute('aria-label',tr('调试信息','Diagnostic report'));
  copyStatus.append(text('span',tr('浏览器未允许写入剪贴板，请复制已选中的文字。','Clipboard access was unavailable. Copy the selected text.')),field);
  field.focus();
  field.select();
 }
};
const timeline=el('timeline');
function visibleFor(event,view){
 if(event.kind==='school-progress'||event.kind==='portal')return event.team===view;
 if(event.kind==='transfer')return event.from===view||event.to===view;
 if(event.teams)return event.teams.includes(view);
 return view===runInput?.focus;
}
function appendEvent(event){
 const view=watchPicker.value;
 if(!visibleFor(event,view))return;
 const row=eventRow(event,view);
 if(!row)return;
 const later=Array.from(timeline.children).find(element=>element.dataset.date>event.date);
 timeline.insertBefore(row,later??null);
}
watchPicker.onchange=()=>{
 timeline.replaceChildren();
 for(const event of watchRows)appendEvent(event);
};
function showWeeks(count,completedDate){
 if(!completedDate||count<=settledWeek)return;
 const start=Date.parse(completedDate)-count*7*86400000;
 for(let week=settledWeek+1;week<=count;week++){
  const date=new Date(start+week*7*86400000).toISOString().slice(0,10);
  weekPicker.add(new Option(date,String(week)));
 }
 settledWeek=count;
 takeoverButton.disabled=false;
}
takeoverButton.onclick=()=>{
 if(!runInput||!weekPicker.value)return;
 takeoverButton.disabled=true;
 const takeover=watchPicker.value,targetWeek=Number(weekPicker.value);
 const worker=new Worker('auto-play-worker.js');
 resumeLink.hidden=true;
 copyStatus.hidden=false;
 copyStatus.textContent=tr('正在生成微操分档…','Building manual branch…');
 const finish=error=>{
  worker.terminate();takeoverButton.disabled=false;
  if(error)copyStatus.textContent=error.message??error;
 };
 worker.onmessage=async({data})=>{
  if(data.type==='error'){finish(data.message);return}
  if(data.type!=='fork')return;
  try{
   await SaveManager.activateBranch(data.result);
   copyStatus.textContent=tr('微操档已启用，原观战仍可继续。','Manual branch is active. The original timeline is still available.');
   resumeLink.href=en?'training.en.html':'training.zh.html';
   resumeLink.target='_blank';
   resumeLink.rel='noopener';
   resumeLink.hidden=false;
   finish();
  }catch(error){finish(error)}
 };
 worker.onerror=event=>finish(event.message);
 worker.postMessage({...runInput,targetWeek,takeover});
};
runButton.onclick=async()=>{
 if(!bundle)return;
 const seed=crypto.getRandomValues(new Uint32Array(1))[0]||1;
 const career=readCareer();
 const focus=career?.team??schoolPicker.value, strategy=Object.fromEntries(Object.entries(pickers).map(([kind,picker])=>[kind,picker.value]));
 report={format:'swim-dynasty-autoplay-debug-v1',school:focus,seed,strategy,status:'running',weeks:0,events:[],recruiting:[]};
 copyButton.disabled=false;
 copyStatus.hidden=true;
 copyStatus.replaceChildren();
 for(const control of controls)control.disabled=true;
 let origin;
 try{if(career)origin=await SaveManager.capture()}
 catch(error){status.textContent=error.message;for(const control of controls)control.disabled=false;return}
 runInput={bundle,focus,strategy,seed,origin};
 watchPicker.value=schoolPicker.value;
 watchControls.hidden=false;
 weekPicker.replaceChildren();
 settledWeek=0;takeoverButton.disabled=true;resumeLink.hidden=true;watchRows=[];
 timeline.replaceChildren();
 status.textContent=tr('开始推进赛历…','Advancing the calendar…');
 const worker=new Worker('auto-play-worker.js');
 function unlock(){
  worker.terminate();
  for(const control of controls)control.disabled=false;
 }
 worker.onmessage=({data})=>{
  if(data.type==='progress'||data.type==='events'){
   if(data.date){report.date=data.date;status.textContent=tr('已推进 ','Advanced ')+data.date}
   report.weeks=data.count??report.weeks;
   report.recruiting.push(...(data.diagnostics||[]));
   showWeeks(data.count,data.date);
   for(const event of data.events||[]){
    const {highlights,...entry}=event;
    if(visibleFor(event,focus))report.events.push(entry);
    watchRows.push(event);appendEvent(event);
   }
   for(const event of data.watch||[]){watchRows.push(event);appendEvent(event);}
   return;
  }
  unlock();
  if(data.type==='error'){report.status='failed';report.error=data.message;status.textContent=data.message;return}
  const result=data.result;
  report.status='complete';report.date=result.date;report.weeks=result.count;
  status.textContent=teamName(focus)+' · '+result.date+' · '+tr('已完成 ','Completed ')+result.count+tr(' 周',' weeks');

  const debug=document.createElement('details');debug.append(text('summary',tr('复盘信息','Replay information')),text('p',tr('系统种子 ','Generated seed ')+result.seed));
  timeline.append(debug);
 };
 worker.onerror=error=>{unlock();report.status='failed';report.error=error.message;status.textContent=error.message||tr('试玩失败','Autoplay failed')};
 worker.postMessage(runInput);
};
