'use strict';
const en=document.documentElement.lang==='en';
const tr=(zh,english)=>en?english:zh;
document.documentElement.lang=en?'en':'zh-CN';
const el=id=>document.getElementById(id);
const copyButton=el('copy-debug'),copyStatus=el('copy-status');
const status=el('status'), runButton=el('run'), schoolPicker=el('school'),strategyPicker=el('strategy');
for(const [id,value] of Object.entries({
 'school-label':tr('学校','School'),'strategy-label':tr('招募','Recruiting'),'training-label':tr('训练','Training'),
 'management-label':tr('管理与教练团队','Management and staff'),'research-label':tr('研究','Research'),
 run:tr('开始自动试玩','Start autoplay'),'copy-debug':tr('收集调试信息','Copy diagnostic report')
}))el(id).textContent=value;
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
  selectDefaults();
  for(const control of controls)control.disabled=false;
  status.textContent='';
 }catch(error){
  status.textContent=tr('离线包载入失败。','Could not load the offline bundle.')+' '+error.message;
 }
}
loadBundle();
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
  details.append(table([tr('教练','Coach'),tr('分工','Assignment')],event.staff.map(([name,assignment])=>
   [name,({training:tr('训练','Training'),recruiting:tr('招募','Recruiting'),balanced:tr('均衡','Balanced')})[assignment]])));
  break;
 }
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
  if(event.highlights.length)details.append(text('h3',tr('本队前八名项目','Team top-eight finishes')),
   table([tr('项目','Event'),tr('运动员','Swimmer'),tr('名次','Place'),tr('积分','Points')],event.highlights.map(row=>[row.event,row.name,row.place,row.points])));
  break;
 }
 case 'transfer':
  summary=event.name+' · '+teamName(event.from)+' → '+teamName(event.to);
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
runButton.onclick=()=>{
 if(!bundle)return;
 const seed=crypto.getRandomValues(new Uint32Array(1))[0]||1;
 const focus=schoolPicker.value, strategy=Object.fromEntries(Object.entries(pickers).map(([kind,picker])=>[kind,picker.value]));
 report={format:'swim-dynasty-autoplay-debug-v1',school:focus,seed,strategy,status:'running',weeks:0,events:[],recruiting:[]};
 copyButton.disabled=false;
 copyStatus.hidden=true;
 copyStatus.replaceChildren();
 for(const control of controls)control.disabled=true;
 const timeline=el('timeline');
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
   for(const event of data.events||[]){
    const {highlights,...entry}=event;
    report.events.push(entry);
    const row=eventRow(event,focus);
    if(row){
     const later=Array.from(timeline.children).find(element=>element.dataset.date>event.date);
     timeline.insertBefore(row,later??null);
    }
   }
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
 worker.postMessage({bundle,focus,strategy,seed});
};
