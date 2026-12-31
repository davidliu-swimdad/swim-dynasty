'use strict';
const en=document.documentElement.lang==='en';
const tr=(zh,english)=>en?english:zh;
document.documentElement.lang=en?'en':'zh-CN';
const el=id=>document.getElementById(id);
const watchPicker=el('watch-school'),weekPicker=el('watch-week'),watchControls=el('watch-controls');
const takeoverButton=el('takeover'),resumeLink=el('manual-resume');
let runInput,watchRows=[],settledWeek=0,branchBusy=false;
const copyButton=el('copy-debug'),copyStatus=el('copy-status');
const status=el('status'), runButton=el('run'), schoolPicker=el('school'),strategyPicker=el('strategy');
for(const [id,value] of Object.entries({
 'watch-open':tr('在新标签页查看','Open in new tab'),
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
if(el('research')?.parentElement&&typeof Option!=='undefined'){
 const field=document.createElement('label'),select=document.createElement('select');
 select.id='delegation';
 field.append(tr('教练分工','Coach assignments'),select);
 for(const [key,zh,en] of [['','自动分配','Automatic'],['head','主教练亲自负责','Head coach leads'],['assistant','委派助教','Delegate to assistants'],['review','助教执行，主教练监督','Assistants with head coach review']])select.add(new Option(tr(zh,en),key));
 el('research').parentElement.after(field);
 const plan=document.createElement('select'),label=document.createElement('label');
 plan.id='trainingPlan';
 for(const [v,zh,en] of [['','常规','Standard'],['prep','加强备课','Preparation'],['study','加强研究','Research'],['solo','针对性指导','Individual coaching'],['mix','统一强化','Combined'],['adaptive','因人调整','Individualized']])plan.add(new Option(tr(zh,en),v));
 label.append(tr('训练投入','Training resources'),plan);
 field.after(label);
 const load=document.createElement('select'),loadLabel=document.createElement('label');
 load.id='trainingLoad';
 load.add(new Option(tr('常规','Standard'),'standard'));
 load.add(new Option(tr('加量','Increased'),'increased'));
 loadLabel.append(tr('全队默认负荷','Default team load'),load);
 const hint=document.createElement('small');
 hint.id='load-hint';
 hint.textContent=tr('备课提升训练质量。加量能提高训练刺激，也会加重疲劳。个人安排优先。','Preparation improves coaching. Extra load adds stimulus and fatigue. Individual plans take priority.');
 hint.style.flexBasis='100%';
 load.setAttribute('aria-describedby',hint.id);
 plan.setAttribute('aria-describedby',hint.id);
 label.after(loadLabel);
 runButton.parentElement.append(hint);
}
const pickers={recruit:strategyPicker,training:el('training'),management:el('management'),research:el('research')};
const optionName=(kind,value)=>tr(...optionLabels[kind][value]);
for(const [kind,picker] of Object.entries(pickers))
 for(const key of Object.keys(optionLabels[kind]))picker.add(new Option(optionName(kind,key),key));
function selectDefaults(){
 for(const [kind,value] of Object.entries(CoachStrategy.opening()))pickers[kind].value=value;
}

let bundle;
const trainingSettings=[el('trainingPlan'),el('trainingLoad'),el('delegation')].filter(Boolean);
const controls=[runButton,schoolPicker,...Object.values(pickers),...trainingSettings];
function setRunControls(running,spectating){
 if(el('load-hint'))el('load-hint').hidden=!!spectating;
 for(const control of controls)control.disabled=running;
 for(const control of trainingSettings){
  control.disabled=running||spectating;
  control.parentElement.style.display=spectating?'none':'';
 }
}
function demoDeparture(){
 try{
  const w=JSON.parse(localStorage.getItem('swim-dynasty-unified-v1')||'null');
  if((w?.activeSchool||'demo')==='demo')return SchoolOffice.departure('demo',w?.date||'2026-06-15');
 }catch{}
}
async function loadBundle(){
 const demo=demoDeparture();
 if(demo)el('career-status').textContent=careerText(demo)+' · '+tr('演示队已离任。可另选学校自动试玩。','Demo tenure ended. Choose another school for autoplay.');
 status.textContent=tr('正在载入 16 校离线包…','Loading the 16-school offline bundle…');
 try{
  bundle=await BundleImport.loadComplete();
  schoolPicker.replaceChildren(...bundle.recruiting.schools.map(s=>new Option(s.name,s.id)));
  watchPicker.replaceChildren(...bundle.recruiting.schools.map(s=>new Option(s.name,s.id)));
  selectDefaults();
  status.textContent=bundle.cachedFallback?tr('正在使用以前下载的 16 校包。联网后刷新可尝试更新。','Using the previously downloaded 16-school pack. Reconnect and reload to try updating.'):'';
  const career=readCareer();
  setRunControls(false,!!career);
  if(career){
   schoolPicker.value=career.team;
   el('career-status').textContent=careerText(career.departure)+' · '+tr('观战沿用原进度的训练投入、全队负荷和教练分工。','Spectating keeps the saved training resources, team load and coach assignments.');
   runButton.textContent=tr('继续观战','Continue as spectator');
  }
 }catch(error){
  status.textContent=tr('16 校包未载入，联网后刷新重试。仍可用演示队。','16-school pack unavailable. Reconnect and reload to retry. Demo team still available.')+' '+error.message;
 }
}
loadBundle();
function readCareer(){
 try{
  const world=JSON.parse(localStorage.getItem('swim-dynasty-unified-v1')||'null');
  const team=world?.activeSchool;
  const departure=team&&team!=="demo"&&SchoolOffice.departure(team,world.date);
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
function meetPoints(value){return Number.isFinite(value)?String(Number(value.toFixed(2))):'—'}
function dollars(value){return Number.isFinite(value)?(value<0?'−':'')+'$'+Math.round(Math.abs(value)).toLocaleString('en-US'):'—'}
const teamName=id=>id==='outside'?tr('其他学校','Outside program'):bundle.recruiting.schools.find(s=>s.id===id)?.name??id;
function scholarshipOffer(amount,cost,bonus=0,percent,allowanceLabel=tr('年补贴','annual allowance')){
 const fraction=percent??(cost>0?amount/cost*100:0);
 const base=fraction>=99.995?tr('全奖','Full scholarship'):fraction.toLocaleString(undefined,{maximumFractionDigits:1})+'%';
 return base+(bonus>0?' + '+dollars(bonus)+' '+allowanceLabel:'');
}
function recruitingOffer(o){
 return scholarshipOffer(o.amount,o.cost,o.bonus,o.percent,tr('一次性补贴','one-time allowance'));
}
function priorScholarship(event){
 const bonus=event.priorBonus??0;
 if(!(event.priorFullCost>0))return tr('原报价明细未知','Previous offer details unavailable');
 return scholarshipOffer(event.priorAward-bonus,event.priorFullCost,bonus)
  + (bonus>0?'':' · '+tr('无补贴','No allowance'))
  + ' · '+tr('年净自付 ','Annual net out-of-pocket ')+dollars(event.priorFullCost-event.priorAward);
}
function table(headers,rows){
 const node=document.createElement('table');
 const heading=node.createTHead().insertRow();
 for(const header of headers)heading.append(text('th',header));
 const body=node.createTBody();
 for(const row of rows){const line=body.insertRow();for(const value of row)line.append(text('td',value??'—'))}
 return node;
}
const callTopics={training:['训练与特技','Training and specialties'],academics:['学业与专业','Academics and majors'],
 lineup:['出场与排阵','Lineup opportunities'],aid:['奖学金与自付','Scholarship and net cost']};
const callReactions={engaged:['主动追问细节','Asked for specifics'],curious:['愿意了解','Open to hearing more'],
 reserved:['回应简短','Gave a brief response'],familiar:['仍有兴趣，想听新信息','Still interested, wants new information']};
function visitsByAffinity(visits){
 return visits.map((visit,index)=>({visit,index})).sort((a,b)=>{
  const av=Number.isFinite(a.visit.affinity)?a.visit.affinity:-Infinity,bv=Number.isFinite(b.visit.affinity)?b.visit.affinity:-Infinity;
  return av===bv?a.index-b.index:av>bv?-1:1;
 }).map(item=>item.visit);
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
 case 'school-visits':{
  const visits=visitsByAffinity(event.visits);
  const names=visits.slice(0,3).map(visit=>visit.name).join(tr('、',', '));
  const extra=visits.length>3?tr(' 等 '+visits.length+' 人',' and '+(visits.length-3)+' more'):'';
  summary=tr(event.year+' 届'+(event.session==='group'?'团体访校':'专项访校')+' · ',event.year+(event.session==='group'?' group visit · ':' targeted visit · '))+names+extra;
  const estimate=visit=>{const notes=visit.conversation||{},labels={academics:tr('学业','Academics'),training:tr('发展','Development'),lineup:tr('出场','Lineup'),aid:tr('奖学金','Aid')};const evidence=Object.entries(notes).filter(([key,v])=>labels[key]&&v.observedCount>0).map(([key,v])=>[key,Math.max(0,v.observedTotal/v.observedCount)]),total=evidence.reduce((n,[,v])=>n+v,0);if(evidence.length<2||!total)return tr('信息不足','Not enough information');let used=0;return evidence.map(([key,value],i)=>{const n=i===evidence.length-1?100-used:Math.round(100*value/total);used+=n;return labels[key]+' '+n+'%'}).join(' · ')};
  details=document.createElement('div');
  details.append(text('p',tr('教练判断按好感度变化估计；仅包括已谈话题，地域偏好未知。','Coach estimates are based on affinity changes and discussed topics; geographic preference is unknown.')));
  for(const visit of visits){
   const person=document.createElement('details');
   person.append(text('summary',visit.name+' · '+tr('电话 ','Calls ')+(visit.calls??'—')+' · '+tr('本校好感度 ','Our affinity ')+(visit.affinity??'—')+' · '+estimate(visit)));
   const calls=visit.callHistory||[];
   person.append(calls.length?table([tr('日期','Date'),tr('话题','Topic'),tr('队员反应','Response'),tr('本校好感度','Our affinity')],calls.map(call=>[call.date,callTopics[call.topic]?tr(...callTopics[call.topic]):'—',callReactions[call.reaction]?tr(...callReactions[call.reaction]):'—',call.affinityBefore+' → '+call.affinityAfter])):text('p',tr('没有保存逐次电话记录。','Individual call records were not saved.')));
   details.append(person);
  }
  break;
 }
 case 'agreement':{
  summary=event.carried?tr('继承原校方协议','Existing school agreement'):tr('校方谈判 · 接受首价','School agreement · Opening offer accepted');
  const terms=value=>value?[dollars(value.salary),dollars(value.budget),value.rank,value.commitments,value.continuity+'%']:['—','—','—','—','—'];
  details=table([tr('方案','Terms'),tr('工资','Salary'),tr('球队预算','Team budget'),tr('名次目标','Rank target'),
   tr('前100或补缺人数','Top 100 or gap fills'),tr('阵容延续','Roster continuity')],
   [[tr('上份协议','Previous agreement'),...terms(event.prior)],[tr('校方首价','School opening offer'),...terms(event.schoolOffer)],
    [tr('签署方案','Signed agreement'),...terms(event.contract)]]);
  if(event.rankBasis?.source==='roster-projection'){
   const body=document.createElement('div');
   body.append(details,text('p',tr('下季阵容模拟名次 ','Projected finish with next season’s roster ')+event.rankBasis.expected));
   details=body;
  }else if(event.rankBasis?.positions.length){
   const body=document.createElement('div');
   body.append(details,text('p',tr('往届 NCAA 名次 ','Recent NCAA finishes ')+
    event.rankBasis.positions.map(row=>(row.year+1)+' #'+row.rank).join(' · ')+
    tr(' · 预计名次 ',' · Expected finish ')+event.rankBasis.expected+
    (event.rankBasis.rosterLoss?tr(' · 阵容损失例外',' · Roster-loss adjustment'):'')));
   details=body;
  }
  break;
 }
 case 'retention-talk':
  summary=event.name+' · '+tr('挂牌前留队谈判','Pre-portal retention talk')+' · '+
   (event.accepted?tr('接受留队','Accepted'):tr('拒绝','Declined'));
  details=table([tr('原条件','Prior offer'),tr('新条件','New offer'),tr('工时','Hours'),
   tr('新增年支出','New annual cost'),tr('本季余额（谈判前 → 谈判后）','Current-year room (before → after)')],
   [[scholarshipOffer(event.previous-event.previousBonus,event.fullCost,event.previousBonus),
    scholarshipOffer(event.base,event.fullCost,event.bonus),event.hours,dollars(event.increase),
    dollars(event.before)+' → '+dollars(event.after)]]);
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
 case 'signing-summary':{
  const missed=event.actual<event.target;
  summary=event.year+tr(' 届签约小结 · ',' signing recap · ')+event.rows.length+tr(' 人签约 · 达标人数 ',' signed · qualifying ')+event.actual+'/'+event.target+
   (missed?tr(' · 校方要求说明',' · Department requests explanation'):tr(' · 达标',' · Target met'));
  details=document.createElement('div');
  details.append(text('p',tr('按本届招募启动时的合同复核。全国前 100 或直接填补离队缺口，每人只计一次。','Opening contract for this class. Top 100 or a direct replacement, counted once.')),
   table([tr('签约队员','Signed recruit'),tr('届内排名','Class rank'),tr('填补项目','Gaps filled'),tr('计入目标','Counts')],
    event.rows.map(row=>[row.name,row.rank,row.events.join('、')||'—',row.qualified?tr('是','Yes'):tr('否','No')])));
  if(missed)details.append(text('p',tr('校方要求解释签约缺口并提交补强计划。','The department requests an explanation and a replacement plan.')));
  break;
 }
 case 'call-summary':{
  const hours=event.rows.reduce((sum,row)=>sum+row.count,0);
  summary=event.year+tr(' 届秋招电话汇总 · ',' recruiting calls · ')+event.rows.length+tr(' 人 · ',' recruits · ')+hours+tr(' 小时',' hours');
  details=document.createElement('div');
  if(event.plan)details.append(text('p',tr('校方签约目标 / 教练计划（含缓冲）','Signing target / coach plan including buffer')+' '+event.plan.target+' / '+event.plan.desired));
  details.append(text('p',tr('6 月 15 日起至秋招结束，每通 1 小时。好感度含口头承诺加成。','Since June 15, one hour per call. Affinity includes verbal commitments.')));
  const afterOffer=event.rows.flatMap(row=>row.callHistory||[]).filter(call=>call.offerCall);
  if(afterOffer.length){
   const priority=afterOffer.filter(call=>call.offerCall.priority).length;
   const early=afterOffer.filter(call=>call.offerCall.prior<4).length;
   details.append(text('p',tr('待定报价跟进 ','Calls on pending offers ')+afterOffer.length+
    tr(' · 其中第 3–4 通 ',' · Third or fourth calls ')+early+tr(' · 优先安排 ',' · Prioritized ')+priority));
  }
  for(const row of event.rows){
   const person=document.createElement('details');
   person.append(text('summary',row.name+' · '+tr('电话 ','Calls ')+row.count+' · '+tr('工时 ','Hours ')+row.count+' · '+tr('访校 ','Visit ')+(row.visit??'—')+' · '+tr('访校前通话 ','Pre-visit calls ')+(row.prior??'—')+' · '+tr('秋招结束好感度 ','Fall affinity ')+(row.affinity??'—')));
   const calls=row.callHistory||[];
   person.append(calls.length?table([tr('日期','Date'),tr('报价跟进','Offer follow-up'),tr('话题','Topic'),tr('队员反应','Response'),tr('本校好感度','Our affinity')],calls.map(call=>[call.date,
    call.offerCall?(call.offerCall.priority?tr('优先','Priority'):tr('跟进','Follow-up')):'—',callTopics[call.topic]?tr(...callTopics[call.topic]):'—',callReactions[call.reaction]?tr(...callReactions[call.reaction]):'—',(call.affinityBefore??'—')+' → '+(call.affinityAfter??'—')])):text('p',tr('没有保存逐次电话记录。','Individual call records were not saved.')));
   details.append(person);
  }
  break;
 }
 case 'recruit':
  summary=tr(event.year+' 届承诺 · ',event.year+' commitment · ')+event.name;
  details=table([tr('学校','School'),tr('报价','Offer'),tr('学校年度支出','Annual school cost'),tr('队员年净自付','Annual net out-of-pocket')],
   event.offers.map(o=>[teamName(o.schoolId),recruitingOffer(o),dollars(o.amount),dollars(o.cost-o.amount)]));
  if(event.gain){
   const body=document.createElement('div');
   body.append(text('p',tr('口头承诺 · 对本校好感度 ','Verbal commitment · affinity ')+event.gain.before+' → '+event.gain.after),details);
   details=body;
  }
  break;
 case 'recruit-summary':
  summary=tr(event.year+' 届招募小结',event.year+' recruiting summary');
  details=document.createElement('div');
  details.append(table([tr('访校','Visits'),tr('报价','Offers'),tr('承诺','Commitments')],[[event.visits,event.offers,event.commits]]));
  details.append(text('p',tr('承诺名单：','Commitments: ')+(event.names?.join(tr('、',', '))||'—')));
  if(event.top25?.length){
   details.append(text('h3',tr('前 25 名去向','Top 25 destinations')));
   for(const person of event.top25){
    const entry=document.createElement('details');
    const destination=person.destination==='outside'?tr('其他学校','Outside program'):
     person.destination?teamName(person.destination):tr('未决定','Undecided');
    entry.append(text('summary',person.rank+' · '+person.name+' → '+destination));
    entry.append(text('h4',tr('访校','Visits')));
    entry.append(person.visits.length?table([tr('学校','School'),tr('日期','Date'),tr('类型','Type')],
     person.visits.map(v=>[teamName(v.schoolId),v.date,v.session==='group'?tr('团体','Group'):tr('专项','Targeted')])):
     text('p',tr('无访校记录','No recorded visits')));
    entry.append(text('h4',tr('正式报价','Formal offers')));
    entry.append(person.offers.length?table([tr('学校','School'),tr('日期','Date'),tr('报价','Offer'),tr('学校年度支出','Annual school cost'),tr('队员年净自付','Annual net out-of-pocket')],
     person.offers.map(o=>[teamName(o.schoolId),o.date,recruitingOffer(o),dollars(o.amount),dollars(o.cost-o.amount)])):
     text('p',tr('无模拟校正式报价','No modeled-school offers')));
    details.append(entry);
   }
  }
  break;
 case 'flip-contact': {
  const own=event.from===event.team;
  summary=(own?tr('维护 ','Maintain commitment: '):tr('从 ','Contact from ')+teamName(event.from)+tr(' 挖角 ',' for a flip: '))+event.name;
  const affinity=event.affinityBefore+' → '+event.affinityAfter;
  const contacts=event.contactBefore+' → '+event.contactAfter;
  const topic=event.topic?tr(...callTopics[event.topic]):'—';
  const reaction=event.reaction?tr(...callReactions[event.reaction]):'—';
  if(event.topic)summary+=' · '+topic;
  summary+=' · '+tr('对本校好感度 ','Affinity for our school ')+affinity;
  details=table([tr('工时','Hours'),tr('话题','Topic'),tr('队员反应','Recruit response'),tr('本校联系次数','Our contacts'),tr('匹配缺口','Matching needs')],
   [[event.hours,topic,reaction,contacts,event.needs?.join('、')||'—']]);
  break;
 }
 case 'transfer-affinity':
  summary=tr('转会目标联系 · ','Transfer contact · ')+event.name+' · '+teamName(event.from)+tr(' → 本校',' → our school');
  details=text('p',tr('工时 ','Hours ')+event.hours+' · '+(event.topic?tr(...callTopics[event.topic])+' · '+tr(...callReactions[event.reaction])+' · ':'')+tr('对本校好感度 ','Affinity for our school ')+(event.affinityBefore!=null?event.affinityBefore+' → ':'')+event.affinity);
  break;
 case 'ncaa':case 'conference':{
  const index=event.standings.findIndex(row=>row.id===focus);
  summary=event.league+' · '+tr('第 '+(index+1)+' 名','Place '+(index+1))+' · '+meetPoints(event.standings[index].points)+tr(' 分',' points');
  details=document.createElement('div');
  details.append(table([tr('名次','Place'),tr('队伍','Team'),tr('积分','Points')],event.standings.map((row,i)=>[i+1,row.team,meetPoints(row.points)])));
  const highlights=event.highlights.filter(row=>row.team===focus);
  if(highlights.length)details.append(text('h3',tr('本队前八名项目','Team top-eight finishes')),
   table([tr('项目','Event'),tr('运动员','Swimmer'),tr('名次','Place'),tr('积分','Points')],highlights.map(row=>[row.event,row.name,row.place,meetPoints(row.points)])));
  break;
 }
 case 'credit':{
  summary=({draw:tr('校方短期借款','Bridge loan'),repay:tr('释放资金还款','Automatic repayment'),carry:tr('下季预算偿还','Next-season repayment')})[event.type]+' · '+dollars(event.principal);
  details=text('p',[event.name||({visits:tr("访校","Visits"),other:tr("预算缺口","Budget gap")})[event.reason]||event.reason,event.hours?tr('主教练工时 ','Head coach hours ')+event.hours:null,
   event.hours?tr('信用 ','Trust ')+event.score+tr(' · 授信上限 ',' · Limit ')+dollars(event.limit):null,
   tr('未偿余额 ','Outstanding ')+dollars(event.balance)].filter(Boolean).join(' · '));
  break;
 }
 case 'transfer':
  const returned=event.from===event.to;
  summary=event.name+' · '+(returned?teamName(event.from)+tr(' · 门户后留队',' · Returned from portal'):
   (event.originalSchool||teamName(event.from))+' → '+teamName(event.to))+(event.fifth?tr(' · 第五年',' · Fifth year'):'')+(event.simulatedPortal?tr('（模拟）',' (simulated)'):'');
  details=document.createElement('div');
  if(event.rosterGrade)details.append(text('p',tr('名单记录：','Roster record: ')+event.rosterYear+' · '+event.rosterGrade));
  details.append(text('p',teamName(event.from)+' · '+priorScholarship(event)+
   (event.openedOn?' · '+tr('挂牌：','Portal entry: ')+event.openedOn:'')));
  const depth=event.offers[event.to]?.depth?.filter(mark=>mark.rank<=4);
  if(depth?.length){
   details.append(text('h3',tr('预计可进入队内前四的项目','Projected top-four events')));
   const events={Free:tr('自由泳','Free'),Back:tr('仰泳','Back'),Breast:tr('蛙泳','Breast'),Fly:tr('蝶泳','Fly'),IM:tr('混合泳','IM')};
   details.append(table([tr('项目','Event'),tr('成绩（短池码）','Time (SCY)'),tr('成绩日期','Date'),tr('预计队内','Projected team rank')],
    depth.map(mark=>{
     const [distance,stroke]=mark.event.split(' ');
     const hundredths=Math.round(mark.seconds*100);
     const seconds=((hundredths%6000)/100).toFixed(2);
     const time=hundredths>=6000?Math.floor(hundredths/6000)+':'+seconds.padStart(5,'0'):seconds;
     return [distance+' '+events[stroke],time+(mark.converted?tr('（换算）',' (converted)'):'')+
      (mark.relayLeadOff?tr('（接力第一棒）',' (relay lead-off)'):''),mark.date,
      '#'+mark.rank];
    })));
  }
  details.append(table([tr('学校','School'),tr('报价','Offer'),tr('学校年度支出','Annual school cost'),tr('队员年净自付','Annual net out-of-pocket')],
   Object.entries(event.offers).map(([id,o])=>[teamName(id),scholarshipOffer(o.amount-(o.annualBonus??0),o.fullCost,o.annualBonus),dollars(o.amount),dollars(o.fullCost-o.amount)])));
  break;
 case 'portal':summary=event.name+tr(' 进入门户',' entered the portal')+(event.simulatedPortal?tr('（模拟）',' (simulated)'):'');details=text('p',(event.originalSchool?event.originalSchool+' · ':'')+(event.rosterGrade?event.rosterYear+' · '+event.rosterGrade+' · ':'')+priorScholarship(event));break;
 case 'signed':{
  summary=event.name+tr(' · 正式签约 ',' · Signed with ')+teamName(event.final.school);
  const terms=(label,offer)=>[label,teamName(offer.school),scholarshipOffer(offer.aid-(offer.bonus||0)/4,
   offer.cost,offer.bonus,undefined,tr('一次性补贴','one-time bonus')),dollars(offer.cost-offer.aid)];
  const rows=[terms(tr('原承诺','Original'),event.original)];
  if(event.own)rows.push(terms(tr('本校报价未获接受','Our offer declined'),event.own));
  rows.push(terms(tr('最终签约','Signed'),event.final));
  details=document.createElement('div');
  details.append(table([tr('阶段','Stage'),tr('学校','School'),tr('报价','Offer'),tr('年净自付','Annual net cost')],rows),
   text('p',tr('预计入队 ','Arrival ')+event.arrival));
  break;
 }
 case 'review':{
  summary=tr('年度评审 · 下季预算 ','Annual review · Next season budget ')+dollars(event.budget);
  details=document.createElement('div');
  if(Number.isFinite(event.baseBudget)){
   const delta=event.budget-event.baseBudget;
   details.append(text('p',tr('排名基准预算 ','Rank-based budget ')+dollars(event.baseBudget)+' · '+
    tr('相对基准 ','Change from baseline ')+(delta>0?'+':'')+dollars(delta)));
  }
  if(event.review.signingPenalty)details.append(text('p',tr('签约未达标，评审预算单独扣减 ','Separate signing shortfall deduction ')+dollars(event.review.signingPenalty)));
  const labels={rank:tr('NCAA 名次','NCAA place'),relay:tr('接力延续率','Relay continuity'),
   signing:tr('上届正式签约','Prior class signed'),trust:tr('教练信用','Coach credibility'),commitments:tr('符合目标的承诺人数','Recruiting commitments'),
   continuity:tr('阵容缺口填补率','Roster continuity')};
  details.append(table([tr('项目','Metric'),tr('实际','Actual'),tr('目标','Target'),tr('结果','Result')],
   (event.review.components||[]).map(x=>{
    const suffix=x.name==='relay'||x.name==='continuity'?'%':'';
    return [labels[x.name]??x.name,x.actual+suffix,x.target+suffix,x.met?tr('达标','Met'):tr('未达标','Missed')];
   })));
  if(event.review.provisional)details.append(text('p',tr('部分评审资料尚不完整。','Some review evidence is incomplete.')));
  break;
 }
 case 'training':{
  const domains={general:tr('常规训练','General training'),start:tr('出发','Start'),turn:tr('转身','Turns'),
   dolphin:tr('水下海豚腿','Underwater dolphin kick'),Free:tr('自由泳','Freestyle'),
   Back:tr('仰泳','Backstroke'),Breast:tr('蛙泳','Breaststroke'),Fly:tr('蝶泳','Butterfly'),
   exchange:tr('接力交接','Relay exchanges')};
  summary=tr(event.summer?'夏训':'平时训练',event.summer?'Summer training':'In-season training')+
   ' · '+event.weeks[0].date+' – '+event.weeks.at(-1).date;
  details=document.createElement('div');
  for(const week of event.weeks){
   const row=document.createElement('details');
   row.append(text('summary',week.date+' · '+(week.rest?tr('休息','Rest'):optionName('training',week.strategy))));
   if(week.tutored?.length)row.append(text('p',tr('个别指导（每人 2 小时）','Individual coaching (2 h each) ')+week.tutored.join(', ')));
   if(!week.rest&&week.prep!=null)row.append(text('p',tr('教练组备课 ','Staff preparation ')+week.prep+tr(' 小时 · 特技研究 ',' h · Skill research ')+week.study+tr(' 小时',' h')));
   if(!week.rest&&week.trainingLoad)row.append(text('p',tr('全队默认负荷','Default team load')+' · '+
    (week.trainingLoad==='increased'?tr('加量','Increased'):tr('常规','Standard'))+
    tr(' · 实际加量人数 ',' · Swimmers on increased load ')+week.increased+' / '+week.trained));
   if(week.conversations?.length){
    const reasons={lineup:tr('落选','Missed lineup'),fatigue:tr('训练压力','Training strain'),trust:tr('承诺落空','Broken promise')};
    const change=pair=>pair.map(v=>v.toFixed(1)).join(' → ');
    row.append(table([tr('心理支持（每人 2 小时）','Support (2 h each)'),tr('困扰','Concern'),tr('士气','Morale'),tr('自信','Confidence')],
     week.conversations.map(c=>[c.name,reasons[c.issue],change(c.morale),change(c.confidence)])));
   }
   if(!week.rest)row.append(table([tr('按实际训练侧重汇总','Grouped by recorded training focus'),tr('人数','Swimmers'),tr('队员','Roster')],
    week.groups.map(([domain,names])=>[domains[domain]??domain,names.length,names.join(' · ')])));
   details.append(row);
  }
  break;
 }
 default:return null;
 }
 if(event.year&&bundle.recruiting.cohortEvidence?.[String(event.year)]?.state==='estimated')
  summary+=tr('（届别推定）',' (class year estimated)');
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
  copyStatus.textContent=tr('调试信息已复制，请仅在私下排查时分享。','Diagnostics copied. Share only for private troubleshooting.');
 }catch{
  const field=document.createElement('textarea');
  field.rows=7;
  field.readOnly=true;
  field.value=payload;
  field.setAttribute('aria-label',tr('调试信息','Diagnostic report'));
  field.setAttribute('aria-describedby','copy-warning');
  copyStatus.append(text('span',tr('浏览器未允许写入剪贴板，请复制已选中的文字，仅供私下排查。','Clipboard access was unavailable. Copy the selected text for private troubleshooting only.')),field);
  field.focus();
  field.select();
 }
};
const timeline=el('timeline');
function visibleFor(event,view){
 if(event.kind==='flip')return event.team===view||(event.accepted&&event.from===view);
 if(event.team)return event.team===view;
 if(event.kind==='transfer')return event.from===view||event.to===view;
 if(event.teams)return event.teams.includes(view);
 return view===runInput?.focus;
}
const watchTabs=new Map();
function activeWatchLog(tab){
 try{return !tab.closed&&tab.document.getElementById('watch-log')}
 catch{return null}
}
// Group only the visible school's own calls; retain individual events in
// watchRows and the diagnostic report for replay and troubleshooting.
function contactGroup(event,view){
 if(event.kind==='transfer-affinity')return {key:'transfer|'+view+'|'+event.date.slice(0,4),kind:'transfer'};
 if(event.kind==='flip-contact'&&event.team===view){const kind=event.from===view?'maintain':'pursue';return {key:kind+'|'+view+'|'+event.date.slice(0,4),kind}}
 return null;
}
function appendContact(event,view,container,group){
 let row=Array.from(container.children).find(item=>item.dataset.contactGroup===group.key);
 if(!row){
  row=document.createElement('details');row.dataset.contactGroup=group.key;row.dataset.date=event.date;row.dataset.order=1;
  row.append(text('summary',''));
  row._contactEntries=new Map();row._contactPeople=new Set();row._contactCalls=0;row._contactHours=0;row._firstDate=event.date;row._lastDate=event.date;
  const later=Array.from(container.children).find(item=>item.dataset.date>event.date||(item.dataset.date===event.date&&Number(item.dataset.order)>1));
  container.insertBefore(row,later??null);
 }
 // Current traces carry stable IDs. Old replays can still use the name and original team.
 const personKey=event.kind==='transfer-affinity'?event.transferKey:event.id;
 const identity=String(personKey??(event.name+'|'+event.from));
 row._contactPeople.add(identity);row._contactCalls++;row._contactHours+=Number(event.hours)||0;
 if(event.date<row._firstDate)row._firstDate=event.date;if(event.date>row._lastDate)row._lastDate=event.date;
 const title=group.kind==='transfer'?tr('转会目标联系汇总','Transfer contacts'):group.kind==='maintain'?tr('维护已承诺队员汇总','Commitment maintenance'):tr('联系潜在改承诺队员汇总','Potential flip contacts');
 row.querySelector('summary').textContent=(row._firstDate===row._lastDate?row._firstDate:row._firstDate+' – '+row._lastDate)+' · '+title+' · '+row._contactPeople.size+tr(' 人 · ',' swimmers · ')+row._contactCalls+tr(' 次 · ',' calls · ')+row._contactHours+tr(' 小时',' hours');
 const reaction=callReactions[event.reaction],topic=callTopics[event.topic],affinity=event.affinityAfter??event.affinity;
 let person=row._contactEntries.get(identity);
 if(!person){
  person=document.createElement('details');person.dataset.person=event.name;person.dataset.identity=identity;person._calls=0;person._hours=0;
  person.append(text('summary',''),table([tr('日期','Date'),tr('话题','Topic'),tr('队员反应','Response'),tr('工时','Hours'),tr('本校好感度','Our affinity')],[]));
  const later=Array.from(row.children).find(item=>item.dataset.person&&(item.dataset.person.localeCompare(event.name)>0||(item.dataset.person===event.name&&item.dataset.identity>identity)));
  row.insertBefore(person,later??null);row._contactEntries.set(identity,person);
 }
 person._calls++;person._hours+=Number(event.hours)||0;
 person.querySelector('summary').textContent=event.name+' · '+teamName(event.from)+' · '+person._calls+tr(' 次 · ',' calls · ')+person._hours+tr(' 小时',' hours')+' · '+tr('本校好感度 ','Our affinity ')+(affinity??'—');
 const values=[event.date,topic?tr(...topic):'—',reaction?tr(...reaction):'—',event.hours,(event.affinityBefore!=null?event.affinityBefore+' → ':'')+(affinity??'—')];
 const body=person.querySelector('tbody'),line=document.createElement('tr');line.dataset.date=event.date;for(const value of values)line.append(text('td',value??'—'));const later=Array.from(body.children).find(item=>item.dataset.date>event.date);body.insertBefore(line,later??null);
}
function appendTo(event,view,container){
 if(!visibleFor(event,view))return;
 const group=contactGroup(event,view);if(group){appendContact(event,view,container,group);return}
 const row=eventRow(event,view);
 if(!row)return;
 const order=event.kind==='school-visits'?0:event.kind==='recruit'?2:1;
 row.dataset.order=order;
 const later=Array.from(container.children).find(element=>element.dataset.date>event.date||
  (element.dataset.date===event.date&&Number(element.dataset.order)>order));
 container.insertBefore(row,later??null);
}
function appendEvent(event){
 appendTo(event,watchPicker.value,timeline);
 for(const [view,tab] of watchTabs){
  const log=activeWatchLog(tab);
  if(!log){watchTabs.delete(view);continue}
  appendTo(event,view,log);
 }
}
watchPicker.onchange=()=>{
 timeline.replaceChildren();
 for(const event of watchRows)appendTo(event,watchPicker.value,timeline);
};
el('watch-open').onclick=()=>{
 const view=watchPicker.value;
 const existing=watchTabs.get(view);
 if(existing&&activeWatchLog(existing)){existing.focus();return}
 const tab=window.open('','_blank');
 if(!tab){status.textContent=tr('浏览器阻止了新标签页。','The browser blocked the new tab.');return}
 const doc=tab.document;
 doc.title=teamName(view)+' · '+tr('观战日志','Spectator log');
 if(runInput?.seed)doc.title+=' · '+tr('种子 ','Seed ')+runInput.seed;
 doc.documentElement.lang=document.documentElement.lang;
 const viewport=doc.createElement('meta');viewport.name='viewport';viewport.content='width=device-width, initial-scale=1';doc.head.append(viewport);
 const css=doc.createElement('link');css.rel='stylesheet';css.href=new URL('menu.css',location.href).href;doc.head.append(css);
 const main=doc.createElement('main'),log=doc.createElement('section');
 log.id='watch-log';log.className='timeline';
 main.append(text('h1',doc.title),log);doc.body.append(main);
 watchTabs.set(view,tab);
 for(const event of watchRows)appendTo(event,view,log);
};
function showWeeks(count,completedDate){
 if(!completedDate||count<=settledWeek)return;
 const start=Date.parse(completedDate)-count*7*86400000;
 for(let week=settledWeek+1;week<=count;week++){
  const date=new Date(start+week*7*86400000).toISOString().slice(0,10);
  weekPicker.add(new Option(date,String(week)));
 }
 settledWeek=count;
 takeoverButton.disabled=branchBusy;
}
takeoverButton.onclick=()=>{
 if(branchBusy||!runInput||!weekPicker.value)return;
 branchBusy=true;
 takeoverButton.disabled=true;
 const takeover=watchPicker.value,targetWeek=Number(weekPicker.value);
 const worker=new Worker('auto-play-worker.js');
 resumeLink.hidden=true;
 copyStatus.hidden=false;
 copyStatus.textContent=tr('正在生成微操分档…','Building manual branch…');
 const finish=error=>{
  worker.terminate();branchBusy=false;takeoverButton.disabled=!weekPicker.value;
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
 if(branchBusy||!bundle)return;
 const seed=crypto.getRandomValues(new Uint32Array(1))[0]||1;
 const career=readCareer();
 const focus=career?.team??schoolPicker.value, strategy=Object.fromEntries(Object.entries(pickers).map(([kind,picker])=>[kind,picker.value]));
 const trainingPlan=career?null:el('trainingPlan')?.value||'',delegation=career?null:el('delegation')?.value||'';
 const trainingLoad=career?null:el('trainingLoad')?.value||'standard';
 const oldTakeoverDisabled=takeoverButton.disabled;
 takeoverButton.disabled=true;
 setRunControls(true,!!career);
 let origin;
 try{if(career)origin=await SaveManager.capture()}
 catch(error){status.textContent=error.message;takeoverButton.disabled=oldTakeoverDisabled;setRunControls(false,!!career);return}
 // Keep the previous report and timeline until the worker returns actual run data.
 let profileTemplates;if(!origin)try{profileTemplates=JSON.parse(localStorage.getItem('sd.profile.defaults.v1'))||undefined}catch{}
 const input={bundle,focus,strategy,seed,origin,profileTemplates,trainingPlan,trainingLoad,delegation};
 let worker,started=false,finished=false;
 const opening=[];
 function beginReport(){
  if(started)return;
  started=true;
  report={format:'swim-dynasty-autoplay-debug-v1',school:focus,seed,strategy,trainingPlan,trainingLoad,delegation,trainingSettingsSource:career?'saved-career':'selected',status:'running',weeks:0,events:[],recruiting:[],workload:[]};
  runInput=input;
  copyButton.disabled=false;
  copyStatus.hidden=true;
  copyStatus.replaceChildren();
  watchPicker.value=schoolPicker.value;
  watchControls.hidden=false;
  weekPicker.replaceChildren();
  settledWeek=0;takeoverButton.disabled=true;resumeLink.hidden=true;watchRows=[];watchTabs.clear();
  timeline.replaceChildren();
 }
 function unlock(){
  finished=true;
  worker?.terminate();
  setRunControls(false,!!career);
 }
 function fail(message){
  if(finished)return;
  unlock();
  const reason=message||tr('试玩失败','Autoplay failed');
  if(started){report.status='failed';report.error=reason}
  else takeoverButton.disabled=oldTakeoverDisabled;
  status.textContent=reason;
 }
 function receive({data}){
  if(finished)return;
  if(data.type==='error'){fail(data.message);return}
  if(!['progress','events','result'].includes(data.type))return;
  if(!started){
   if(data.type!=='result'&&!(data.count>0)){opening.push(data);return}
   beginReport();
   for(const entry of opening)apply(entry);
   opening.length=0;
  }
  apply(data);
 }
 function apply(data){
  if(data.type==='progress'||data.type==='events'){
   if(data.date){report.date=data.date;status.textContent=tr('已推进 ','Advanced ')+data.date}
   report.weeks=data.count??report.weeks;
   for(const item of data.diagnostics||[])(item.kind==='coach-week'?report.workload:report.recruiting).push(item);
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
  const result=data.result;
  report.status='complete';report.date=result.date;report.weeks=result.count;
  status.textContent=teamName(focus)+' · '+result.date+' · '+tr('已完成 ','Completed ')+result.count+tr(' 周',' weeks');

  const debug=document.createElement('details');debug.append(text('summary',tr('复盘信息','Replay information')),text('p',tr('系统种子 ','Generated seed ')+result.seed));
  timeline.append(debug);
 };
 status.textContent=tr('开始推进赛历…','Advancing the calendar…');
 try{
  worker=new Worker('auto-play-worker.js');
  worker.onmessage=receive;
  worker.onerror=error=>fail(error.message);
  worker.postMessage(input);
 }catch(error){fail(error?.message)}
};
