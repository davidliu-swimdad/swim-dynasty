'use strict';
const english=new URLSearchParams(location.search).get('lang')==='en',T=(a,b)=>english?b:a,$=id=>document.getElementById(id);
document.documentElement.lang=english?'en':'zh-CN';$('home').href=english?'en.html':'index.html';$('home').textContent=T('主页','Home');$('title').textContent=T('档案编辑器','Profile editor');
document.title=T('档案编辑器 · Swim Dynasty','Profile editor · Swim Dynasty');
$('intro').textContent=T('编辑当前存档。游泳诉求的四项合计必须为 100；教练研究特技按等级显示。','Edit the current save. Swimmer preference weights must sum to 100; coach research is shown as skill level.');
for(const [id,zh,en] of [['school-label','学校','School'],['kind-label','档案','Profile'],['person-label','选择人员','Person'],['save','保存修改','Save changes']])$(id).textContent=T(zh,en);
for(const [id,zh,en] of [['athlete','现役队员','Swimmer'],['recruit','高中候选人','Recruit'],['coach','教练','Coach']])$('kind').add(new Option(T(zh,en),id));
const fields=$('fields'),status=$('status');let chosen=[],catalog=null,packs=[],shownStorage=null;
// Guard the rendered form against a save or calendar change in another tab.
// Use exact stored values so even partial edits cannot restore stale fields.
const storageStamp=()=>JSON.stringify([Dynasty.key,Dynasty.defaultsKey,AssistantTeam.key,SchoolOffice.key].map(key=>localStorage.getItem(key)));
function currentForm(){
 if(shownStorage!==null&&shownStorage===storageStamp())return true;
 status.textContent=T('其他页面已更改存档或默认配置。未保存本次修改，请重新载入页面后再编辑。','Another page changed the save or defaults. No changes were saved. Reload this page before editing again.');
 return false;
}
function option(node,value,label){node.add(new Option(label,value))}
function world(){return Dynasty.state()}
function selectSchool(){const w=world(),s=$('school'),previous=s.value;s.replaceChildren();const ids=new Set([...Object.entries(w.schools||{}).filter(([,club])=>Object.keys(club.athletes||{}).length).map(([id])=>id),...(catalog?.schools||[]).map(s=>s.id)]);for(const id of ids)option(s,id,catalog?.schools?.find(s=>s.id===id)?.name||id);s.value=[previous,w.activeSchool,s.options[0]?.value].find(id=>[...s.options].some(o=>o.value===id))||'';if(!s.value)status.textContent=T('正在载入球队。','Loading teams.');}
function ensureSchool(){const id=$('school').value;if(id&&!Object.keys(world().schools?.[id]?.athletes||{}).length){const pack=packs.find(p=>p.id===id);if(pack)Dynasty.register(pack)}}
function people(){const w=world(),team=$('school').value,kind=$('kind').value,club=w.schools?.[team]||{};if(!team)return [];if(kind==='athlete')return Object.values(club.athletes||{}).map(p=>({id:p.id,name:p.name,obj:p}));if(kind==='recruit'){const all=[...(catalog?.people||[]),...Object.values(catalog?.cohorts||{}).flat(),...(w.recruitAI?.people||[]),...Object.values(w.schools||{}).flatMap(s=>s.fixedRecruits||[]),...Object.values(w.commitments||{}).flatMap(ps=>Object.values(ps)).filter(p=>p.entryDate>w.date)];return [...new Map(all.map(p=>[String(p.personId??p.id).replace(/^(?:(?:fixed|recruit)-)+/,''),p])).values()].map(p=>({id:String(p.personId??p.id),name:p.name,obj:p}))}if(team&&!AssistantTeam.get(team)){const staff=catalog?.schools?.find(s=>s.id===team)?.staff;if(staff)AssistantTeam.ensure(team,CoachEnergy.profiles(staff))}const head=SchoolOffice.headAt(team,w.date),others=AssistantTeam.active(team,w.date).filter(c=>c.id!==head.sourceId);return [{id:'head',name:head.name||T('主教练','Head coach'),obj:{...head,worker:'head'}},...others.map(c=>({id:c.id,name:c.name,obj:{...c,worker:c.id}}))]}
function list(){ensureSchool();chosen=people().sort((a,b)=>Number(b.id==='head')-Number(a.id==='head')||String(a.name).localeCompare(String(b.name)));const p=$('person');p.replaceChildren();for(const item of chosen)option(p,item.id,item.name||item.id);shownStorage=chosen.length?storageStamp():null;render()}
function number(key,label,value,min,max,step=1){const wrap=document.createElement('label'),span=document.createElement('span'),input=document.createElement('input');span.textContent=label;input.type='number';input.name=key;input.min=min;input.max=max;input.step=step;input.required=true;input.value=Number(value??0).toFixed(step===1?0:step===.001?3:1);input.dataset.initial=input.value;wrap.append(span,input);fields.append(wrap)}
const names={start:['出发','Start'],turn:['转身','Turn'],dolphin:['海豚腿','Underwater'],Free:['自由泳','Freestyle'],Back:['仰泳','Backstroke'],Breast:['蛙泳','Breaststroke'],Fly:['蝶泳','Butterfly'],exchange:['接力交接','Relay exchange']};

$('intro').textContent=T('四项诉求合计 100。默认配置仅保存本人的长期属性，供本浏览器新档使用。状态和教练关系只随当前存档保存。','Preferences must total 100. Defaults save this person’s long-term attributes for new games in this browser. Status and coach bonds are save-specific.');
$('save').textContent=T('仅保存到当前档','Save to current game');
$('preset').textContent=T('仅设为新档默认','Set new-game defaults only');
$('clearPreset').textContent=T('清除此人默认配置','Remove this default');
function section(zh,en){
 const h=document.createElement('h2');h.textContent=T(zh,en);fields.append(h);
}
function selectField(key,label,choices,current){
 const wrap=document.createElement('label'),select=document.createElement('select');
 select.name=key;
 for(const [value,zh,en] of choices)option(select,value,T(zh,en));
 select.value=current;select.dataset.initial=select.value;wrap.append(label,select);fields.append(wrap);
}
const abilities={training:['训练','Training'],recruiting:['招募','Recruiting'],management:['管理','Management'],research:['研究','Research'],communication:['沟通','Communication'],negotiation:['谈判','Negotiation'],recovery:['恢复管理','Recovery']};
const selected=()=>chosen.find(p=>String(p.id)===$('person').value);
const cleanId=p=>String(p.personId??p.id).replace(/^(?:(?:fixed|recruit)-)+/,'');
function render(){
 fields.replaceChildren();status.textContent='';
 const item=selected(),kind=$('kind').value,w=world(),team=$('school').value;
 for(const k of ['save','preset','clearPreset'])$(k).disabled=!item;
 if(!item){shownStorage=null;status.textContent=T('没有可编辑的人员。','No profiles available.');return}
 const a=item.obj,id=cleanId(a),domains=DynastySkills.domains;
 if(kind==='coach'){
  section('执教能力','Coaching abilities');
  const care=Dynasty.recoveryProfile(a),ratings=Dynasty.coachRatings(a);
  for(const [key,label] of Object.entries(abilities))number('ability:'+key,T(...label),a.ability?.[key]??ratings[key]??(key==='recovery'?care.management:75),0,255);
  selectField('prevention',T('伤病预防特技','Injury prevention'),[['0','未掌握','No'],['1','已掌握','Yes']],String(+care.prevention));
  selectField('style',T('主教练执教风格','Head coaching style'),[['','自动','Automatic'],['title','冠军优先','Title'],['growth','成长优先','Development'],['cautious','谨慎','Cautious'],['flex','灵活','Flexible']],a.ability?.raceStyle||'');
  section('研究等级','Research levels');
  const identity=DynastySkills.identity(team,a);
  for(const d of domains)number('research:'+d,T(...names[d]),Math.min(99.9,DynastySkills.level(w.research?.[identity]?.[d])),0,99.9,.1);
  return;
 }
 const pref=Dynasty.swimmerPreferences(a,w),traits=w.profileTraits?.[id]||a;
 section('个人诉求与本校关系','Priorities and school relationship');
 for(const [key,zh,en] of [['academics','学业稳定','Academics'],['swimming','游泳发展','Swimming'],['aid','奖学金','Scholarship'],['region','地域','Location']])number(key,T(zh,en),pref[key],0,100);
 number('trainingShare',T('游泳诉求中训练占比 %','Training share of swimming %'),pref.trainingShare*100,0,100,.1);
 selectField('regionMode',T('地域偏好','Location preference'),[['near','离家近','Near home'],['mid','同区外州','Same region, different state'],['far','远离家乡','Away from home'],['neutral','不限','No preference']],pref.regionMode||'near');
 number('affinity',T('对本校好感度','School affinity'),Dynasty.recruitAffinity(w,a,team),0,100,.1);
 section('基础能力与隐藏成长属性','Base abilities and hidden traits');
 for(const [key,zh,en] of [['endurance','耐力','Endurance'],['speed','速度','Speed'],['technique','技术','Technique']])number('base:'+key,T(zh,en),w.profileBase?.[id]?.[key]??50,0,100,.1);
 for(const [k,zh,en] of [['potential','成长潜力','Potential'],['adaptation','训练适应性','Adaptation'],['recovery','恢复能力','Recovery']])number('trait:'+k,T(zh,en),100*Dynasty.developmentTrait({...a,...traits},k),0,100,.1);
 section('特技与学习适配系数','Skills and learning factors');
 for(const d of domains){
  number('skill:'+d,T(...names[d]),(kind==='athlete'?a.skills:w.profileSkills?.[id])?.[d]||0,0,100,.1);
  number('learn:'+d,T(names[d][0]+'适配',names[d][1]+' fit'),DynastySkills.fit({...a,...traits},d),.55,1.45,.001);
 }
 if(kind==='athlete'){
  section('当前状态与关系（仅当前档）','Status and bonds (current game only)');
  const rec=Object.values(w.commitments?.[team]||{}).find(p=>p.id===a.id);
  for(const [key,zh,en,n] of [['loyalty','忠诚度','Loyalty',rec?.loyalty??a.loyalty??100],['fatigue','疲劳','Fatigue',a.fatigue??0],['morale','士气','Morale',a.mind?.morale??65],['confidence','自信','Confidence',a.mind?.confidence??65],['form','竞技状态','Form',a.meetPrep?.form??65],['ready','赛前准备','Readiness',a.meetPrep?.ready??65],['risk','伤病风险指数','Injury risk index',a.health?.risk??0]])number(key,T(zh,en),n,0,key==='risk'?1.5:key==='fatigue'?80:100,key==='risk'?.001:.1);
  for(const c of Dynasty.skillStaff(team,w.date)){
   const key=DynastySkills.identity(team,c);
   number('bond:'+key,T('关系 · ','Bond · ')+c.name,a.coachBonds?.[key]||0,0,100,.1);
  }
 }
}
$('clearPreset').onclick=()=>{
 if(!currentForm())return;
 const item=selected(),d=Dynasty.defaults(),team=$('school').value;
 if($('kind').value==='coach')delete d.profileCoaches?.[team]?.[item.id];
 else{
  for(const k of ['profileSkills','profileBase','profilePreferences','profileTraits'])delete d[k]?.[cleanId(item.obj)];
  delete d.recruitAffinity?.[item.id]?.[team];
 }
 localStorage.setItem(Dynasty.defaultsKey,JSON.stringify(d));
 shownStorage=storageStamp();
 status.textContent=T('已清除新档默认配置。','New-game default removed.');
};
$('form').onsubmit=e=>{
 e.preventDefault();
 if(!currentForm())return;
 try{
  const item=selected(),a=item.obj,id=cleanId(a),kind=$('kind').value,team=$('school').value;
  const preset=e.submitter===$('preset'),d=Dynasty.defaults(),form=new FormData(e.target);
  const dirty=k=>{const input=e.target.elements.namedItem(k);return input&&input.value!==input.dataset.initial};
  const changedGroup=prefix=>[...form.keys()].some(k=>k.startsWith(prefix+':')&&dirty(k));
  const n=k=>Number(form.get(k)),group=prefix=>Object.fromEntries([...form].filter(([k])=>k.startsWith(prefix+':')).map(([k,v])=>[k.slice(prefix.length+1),Number(v)]));
  if(kind==='coach'){
   const ability={...a.ability},levels=group('research');
   for(const k in abilities)if(preset||dirty('ability:'+k)||['training','management','recruiting'].includes(k))ability[k]=n('ability:'+k);
   if(preset||dirty('prevention'))ability.prevention=!!n('prevention');
   if(preset||dirty('style'))ability.raceStyle=form.get('style');
   if(preset)((d.profileCoaches??={})[team]??={})[item.id]={ability,levels};
   else{
    if(item.id==='head')SchoolOffice.editHeadAbility(team,world().date,ability);
    else AssistantTeam.editAbility(team,item.id,ability);
    if(changedGroup('research'))Dynasty.editCoachResearch(DynastySkills.identity(team,a),levels);
    Dynasty.editCoachTemplate(team,item.id,ability,levels);
   }
  }else{
   const prefs={academics:n('academics'),swimming:n('swimming'),aid:n('aid'),region:n('region')};
   if(Object.values(prefs).reduce((x,y)=>x+y,0)!==100)throw Error(T('四项诉求合计须为 100。','The four weights must total 100.'));
   prefs.regionMode=form.get('regionMode');
   prefs.trainingShare=dirty('trainingShare')?n('trainingShare')/100:Dynasty.swimmerPreferences(a).trainingShare;
   const traits={developmentTraits:group('trait'),learning:group('learn')};
   for(const k in traits.developmentTraits)traits.developmentTraits[k]/=100;
   const base=group('base'),skills=group('skill');
   if(preset){
    (d.profilePreferences??={})[id]=prefs;
    (d.profileBase??={})[id]={...base,revisions:{speed:1,endurance:1,technique:1}};
    (d.profileSkills??={})[id]=skills;
    (d.profileTraits??={})[id]=traits;
    (((d.recruitAffinity??={})[item.id]??={})[team])={score:n('affinity'),calls:0};
   }else{
    const changed=Object.fromEntries(Object.entries(base).filter(([k,v])=>v!==Number(e.target.elements.namedItem('base:'+k).dataset.initial)));
    const state=kind==='athlete'?{loyalty:n('loyalty'),fatigue:n('fatigue'),mind:{morale:n('morale'),confidence:n('confidence')},meetPrep:{form:n('form'),ready:n('ready')},health:{risk:n('risk')},coachBonds:group('bond')}:{};
    if(['academics','aid','region','swimming','trainingShare','regionMode'].some(dirty))Dynasty.editSwimmerPreferences(a,prefs);
    for(const [key,value] of Object.entries(state)){
     if(typeof value==='object'){
      for(const k in value)if(!dirty(key==='coachBonds'?'bond:'+k:k))delete value[k];
      if(!Object.keys(value).length)delete state[key];
     }else if(!dirty(key))delete state[key];
    }
    for(const [k,value] of Object.entries(state)){
     if(k==='mind')state.mind={morale:65,confidence:65,...a.mind,...value};
     if(k==='meetPrep')state.meetPrep={form:65,ready:65,...a.meetPrep,...value};
    }
    if(Object.keys(changed).length)Dynasty.editSwimmerBase(a,changed);
    if(changedGroup('skill')){
     const prior=kind==='athlete'?a.skills:world().profileSkills?.[id];
     for(const k in skills)if(!dirty('skill:'+k))skills[k]=prior?.[k]??0;
     if(kind==='athlete')Dynasty.editAthleteSkills(team,item.id,skills);else Dynasty.editRecruitSkills(a,skills);
    }
    const traitEdit=changedGroup('trait')||changedGroup('learn');
    if(traitEdit){
     const prior=world().profileTraits?.[id]||a;
     for(const k in traits.developmentTraits)if(!dirty('trait:'+k)){if(prior.developmentTraits?.[k]===undefined)delete traits.developmentTraits[k];else traits.developmentTraits[k]=prior.developmentTraits[k]}
     for(const k in traits.learning)if(!dirty('learn:'+k)&&prior.learning?.[k]===undefined)delete traits.learning[k];
    }
    Dynasty.editAttributes(a,traitEdit?traits:null,team,state,dirty('affinity')?n('affinity'):undefined);
   }
  }
  if(preset){localStorage.setItem(Dynasty.defaultsKey,JSON.stringify(d));shownStorage=storageStamp();}
  else{chosen=people();shownStorage=storageStamp();render()}
  status.textContent=preset?T('已设为新档默认，当前档未更改。','Defaults saved. Current game unchanged.'):T('已保存到当前档。','Current game saved.');
 }catch(error){status.textContent=T('保存失败：','Could not save: ')+error.message}
};
$('school').onchange=list;$('kind').onchange=list;$('person').onchange=render;selectSchool();list();
// The catalog refresh rebuilds the profile form. Do not accept edits that
// would be discarded when the asynchronous bundle load completes.
for(const control of document.querySelectorAll('#school,#kind,#person,#form input,#form select,#form button'))control.disabled=true;
status.textContent=T('正在载入球队数据，请稍候再编辑。','Loading team data. Please wait before editing.');
function finishLoading(){
 selectSchool();list();
 for(const id of ['school','kind','person'])$(id).disabled=!$('school').value;
}
Promise.allSettled([BundleImport.loadRecruiting?.(),BundleImport.loadComplete()]).then(([local,complete])=>{
 const bundle=complete.value;
 const imported=local.value;
 if(imported?.schools?.length&&Array.isArray(imported.people)){
  catalog=imported;
  status.textContent=T('候选人来源：本机招募包和当前存档。','Candidates from the local recruiting pack and current save.');
 }else if(bundle)catalog=bundle.recruiting;
 else throw Error('Missing catalog');
 packs=bundle?.schools?.map(s=>s.pack)||[];
 finishLoading();
}).catch(()=>{
 finishLoading();
 status.textContent=chosen.length?T('无法加载完整球队包；仍可编辑当前存档中已有的档案。','Could not load the complete team bundle. Existing saved profiles are still editable.'):T('无法加载球队数据包。','Could not load the team bundle.');
});
