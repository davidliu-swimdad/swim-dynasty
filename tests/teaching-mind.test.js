'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function setup(db=new Map()){
 const c={localStorage:{getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)}};
 c.window=c;vm.createContext(c);
 for(const file of ['skills','coach-energy','dynasty-state'])vm.runInContext(fs.readFileSync(file+'.js','utf8'),c);
 c.CoachEnergy.selectTeam('stanford',[]);
 return c;
}
test('teaching follows the coach, respects stable compatibility and remaining room',()=>{
 const S=setup().DynastySkills,x={},coach={id:'c',researchIdentity:'market:1'};
 const old=S.identity('stanford',coach),now=S.identity('texas',coach);
 S.research(x,old,old,'Breast',8,5,false);
 const k=S.knowledge(x,[now],'Breast');
 assert.ok(k>0);assert.equal(S.knowledge(x,['other'],'Breast'),0);
 const a={id:'one'},b={id:'one',skills:{Breast:99}},c={id:'two'};
 S.teach(a,'Breast',k);S.teach(b,'Breast',k);S.teach(c,'Breast',k);
 assert.equal(S.fit(a,'Breast'),S.fit(b,'Breast'));assert.notEqual(a.taught,c.taught);
 assert.ok(b.taught<a.taught&&b.skills.Breast<=100);
});
test('lineup stress and support persist, affect both outcomes and cannot be farmed',()=>{
 const db=new Map(),c=setup(db),D=c.Dynasty,S=c.DynastySkills;
 D.register({id:'stanford',roster:[{id:'a',name:'A',discipline:'swimming',year:'Freshman'}]});
 D.selectSchool('stanford');
 const date=D.state().date;
 D.recordMajorLineup('stanford','conference',date,['a'],[]);
 const a=D.state().schools.stanford.athletes.a;
 assert.equal(a.mind.issue,'lineup');assert.ok(S.readiness(a)<1&&S.readiness(a,true)>1);
 assert.ok(D.counsel('stanford','a',date));assert.equal(D.counsel('stanford','a',date),false);
 const reopened=setup(db),b=reopened.Dynasty.state().schools.stanford.athletes.a;
 assert.equal(b.mind.sessions,1);assert.ok(S.readiness(b)>S.readiness(a)&&S.readiness(b,true)<S.readiness(a,true));
 assert.equal(reopened.CoachEnergy.remaining(date),58);
 assert.ok(b.coachBonds[b.mind.lastCoach]>0);
});
test('review costs a head hour, improves support and rolls back if unavailable',()=>{
 function trial(review,busy){
  const c=setup(),D=c.Dynasty,E=c.CoachEnergy,t='stanford',id='assistant:sam:1';
  D.register({id:t,roster:[{id:'a',name:'A',discipline:'swimming',year:'Freshman'}]});
  D.selectSchool(t);
  E.selectTeam(t,[{name:'Sam',position:'Assistant Coach'}]);
  c.AssistantTeam={get:()=>null,active:()=>[{id,ability:{communication:90}}]};
  const date=D.state().date;
  D.recordMajorLineup(t,'conference',date,['a'],[]);
  if(busy)assert.ok(E.spend(date,36,{headOnly:true,kind:'admin'}));
  const before=E.remaining(date);
  assert.equal(D.counsel(t,'a',date,id,review),!busy);
  assert.equal(before-E.remaining(date),busy?0:review?3:2);
  return D.state().schools[t].athletes.a.mind.morale;
 }
 assert.ok(trial(true,false)>trial(false,false));
 trial(true,true);
});
test('targeted coaching is paid once, survives reopening and accelerates plateau recovery',()=>{
 const db=new Map(),c=setup(db),D=c.Dynasty,t='stanford';
 D.register({id:t,roster:[{id:'a',name:'A',year:'Freshman',discipline:'swimming'}]});
 D.selectSchool(t);
 const swimmer=()=>D.state().schools[t].athletes.a;
 assert.equal(D.phaseFor(swimmer()),'adapt');
 let sawBreak=false;
 for(let i=0;i<75;i++){
  const date=D.state().date,phase=D.phaseFor(swimmer());
  if(phase==='plateau'&&!D.rest(date)){
   assert.ok(D.planTraining(t,date,'a'));
   assert.equal(D.planTraining(t,date,'a'),false);
   assert.equal(setup(db).CoachEnergy.remaining(date),58);
  }
  D.advance();
  const a=swimmer();
  if(a.history.at(-1).tutor&&a.breakWeeks===4){
   assert.equal(setup(db).Dynasty.phaseFor(a),'break');
   sawBreak=true;break;
  }
 }
 assert.ok(sawBreak);
});
test('individual plans rely on observed evidence and survive reopening',()=>{
 const db=new Map(),D=setup(db).Dynasty,t='stanford';
 D.register({id:t,roster:[{id:'a',name:'A',year:'Freshman',discipline:'swimming'}]});
 D.selectSchool(t);
 assert.equal(D.developmentPlan({observations:{weeks:5,strain:1}}),'standard');
 assert.equal(D.developmentPlan({observations:{weeks:6,strain:.8}}),'recover');
 assert.equal(D.developmentPlan({observations:{weeks:8,tests:1,strain:.4,progress:0}}),'technique');
 assert.equal(D.chooseTraining(t,D.state().date,'a','recover'),true);
 for(let i=0;i<8;i++){
  D.staffCare(t,D.state().date,true);
  D.advance();
 }
 const a=setup(db).Dynasty.state().schools[t].athletes.a;
 assert.equal(a.observations.tests,1);assert.equal(a.observations.plan,'recover');
 assert.ok(a.history.every(w=>w.plan==='recover'));
 assert.equal(a.trainingChoice,undefined);
 assert.equal(a.observations.review.weeks,8);
 assert.ok(D.chooseTraining(t,D.state().date,'a','push'));
 for(let i=0;i<9;i++)D.advance();
 const b=setup(db).Dynasty;
 assert.equal(b.state().schools[t].athletes.a.planCycle.weeks,7);
 const last=b.state().date;
 b.staffCare(t,last,true);
 b.staffCare(t,last,true);
 assert.equal(setup(db).CoachEnergy.remaining(last),59);
 b.advance();
 const after=b.state().schools[t].athletes.a;
 assert.equal(after.observations.review.plan,'push');
 assert.equal(after.trainingChoice,undefined);
 assert.equal(after.history.filter(w=>w.plan==='push').length,8);
});
test('unpaid analysis is skipped and rehab replaces normal training until return',()=>{
 const db=new Map(),c=setup(db),D=c.Dynasty,t='stanford';
 D.register({id:t,roster:[{id:'a',name:'A',year:'Freshman',discipline:'swimming'}]});
 D.selectSchool(t);
 for(let i=0;i<8;i++)D.advance();
 assert.equal(D.state().schools[t].athletes.a.observations.review,undefined);
 const key=[...db.keys()].find(k=>k.includes('unified')),w=JSON.parse(db.get(key));
 w.schools[t].athletes.a.health={stage:'out',left:1,events:[]};
 db.set(key,JSON.stringify(w));
 const game=setup(db),d=game.Dynasty,date=d.state().date;
 d.staffCare(t,date,true);
 assert.equal(game.CoachEnergy.remaining(date),59);
 d.advance();
 const swimmer=()=>d.state().schools[t].athletes.a;
 assert.equal(swimmer().history.at(-1).medical,'out');
 assert.equal(swimmer().health.stage,'rehab');
 for(let i=0;i<4;i++)d.advance();
 assert.equal(swimmer().health.stage,'return');
 assert.equal(swimmer().history.filter(w=>w.medical==='rehab').length,2);
});
test('specialists build teaching experience and help a slower teammate',()=>{
 const c=setup(),D=c.Dynasty;
 D.register({id:'stanford',roster:['a','b'].map(id=>({id,name:id,discipline:'swimming',year:'Freshman'}))});
 const x=D.state();
 for(const a of Object.values(x.schools.stanford.athletes))a.marks=[{date:'2026-01-01',event:'100 Breast',seconds:a.id==='a'?58:67}];
 c.localStorage.setItem(D.key,D.serialize(x));D.advance();
 const after=D.state();assert.ok(after.research['stanford:player'].Breast>0);
 assert.ok(after.schools.stanford.athletes.b.skills.Breast>0);
});
test('unresolved lineup concerns depend on priorities, wait three weeks and stop after support',()=>{
 function trail(swimming,help){
  const c=setup(),D=c.Dynasty;
  D.register({id:'stanford',roster:[{id:'a',name:'A',year:'Freshman',discipline:'swimming'}]});
  D.selectSchool('stanford');
  const x=D.state();
  x.profilePreferences={a:{swimming,academics:90-swimming,aid:10,region:0,trainingShare:.6}};
  c.localStorage.setItem(D.key,D.serialize(x));
  D.recordMajorLineup('stanford','conference',x.date,['a'],[]);
  const values=[];
  for(let i=0;i<9;i++){
   if(i===1&&help)assert.ok(D.counsel('stanford','a',D.state().date));
   D.advance();
   values.push(D.state().schools.stanford.athletes.a.mind.cumulativeLoss||0);
  }
  return values;
 }
 const high=trail(80,false),low=trail(10,false);
 assert.deepEqual(high.slice(0,3),[0,0,0]);
 assert.ok(high[3]>0&&high[5]>high[3]&&high[7]>high[5]&&high[8]===high[7]);
 assert.ok(high[7]>low[7]);
 assert.equal(trail(80,true).at(-1),0);
});
test('coach match rewards the right specialty in fall and portal decisions only for development-oriented swimmers',()=>{
 const c=setup(),D=c.Dynasty,date='2027-08-16';
 const p={id:'a',marks:[{event:'100 Breast',date:'2026-03-01',seconds:58},{event:'100 Fly',date:'2028-01-01',seconds:44}]};
 const x={schools:{stanford:{}},research:{'stanford:player':{Breast:160}},transferPortal:{k:{source:p,personId:'a'}},profilePreferences:{a:{academics:0,swimming:100,aid:0,region:0,trainingShare:1}}};
 const base=D.expectedDevelopment(x,'stanford',date);
 assert.ok(D.expectedDevelopment(x,'stanford',date,p)>base);
 vm.runInContext(fs.readFileSync('dynasty-state.js','utf8').replace('return {swimmerPreferences,','return {rankTransferOffers,swimmerPreferences,'),c);
 const score=()=>c.Dynasty.rankTransferOffers(x,'k',[['stanford',{amount:100,fullCost:100}]],date)[0].score;
 const skilled=score();x.research['stanford:player']={Fly:160};
 assert.ok(score()<skilled);
 assert.equal(D.expectedDevelopment(x,'stanford',date,p),base);
 x.profilePreferences.a.swimming=0;x.profilePreferences.a.academics=100;
 const neutral=score();x.research['stanford:player']={Breast:160};assert.equal(score(),neutral);
});
test('major injury requires persistent unmanaged strain and pre-meet policy is actionable',()=>{
 function play(signals,policy,strain=.9,risk=.8){
  const db=new Map(),D=setup(db).Dynasty,t='stanford';
  D.register({id:t,roster:[{id:'a',name:'A',year:'Freshman',discipline:'swimming'}]});D.selectSchool(t);
  const key=[...db.keys()].find(k=>k.includes('unified')),w=JSON.parse(db.get(key));
  w.date='2027-02-08';
  const a=w.schools[t].athletes.a;
  a.health={stage:'warning',signals,risk,left:3-signals,events:[],flags:signals};
  a.observations={weeks:4,tests:0,strain,progress:0};
  db.set(key,JSON.stringify(w));
  const game=setup(db),d=game.Dynasty;
  if(policy==='short')game.CoachEnergy.spend(w.date,36,{worker:'head',kind:'preparation'});
  d.staffCare(t,w.date,policy!=='miss',policy==='short'?'reduce':policy);
  d.advance();
 const result=d.state().schools[t].athletes.a;
 const penalties=(d.state().schoolTrust||[]).filter(e=>['major-injury','risk-override','care-shortage'].includes(e.kind));
 assert.equal(penalties.length,result.health.grade==='major'?1:0);
 if(penalties.length){
  vm.runInContext(fs.readFileSync('school-office.js','utf8'),game);
  assert.equal(game.SchoolOffice.trust(t,w.date,d.state()).coachScore,policy==='race'?88:policy==='short'?93:95);
 }
 return result;
 }
 assert.notEqual(play(0,'race').health.grade,'major');
 assert.notEqual(play(2,'race',.1).health.grade,'major');
 assert.notEqual(play(2,'race',.9,0).health.grade,'major');
 const major=play(2,'race');
 assert.equal(major.health.grade,'major');
 assert.equal(major.health.left,11);
 assert.equal(major.loyalty,82);
 assert.equal(play(2,'miss').loyalty,90);
 assert.equal(play(2,'short').loyalty,88);
 const safe=play(2,'reduce');
 assert.equal(safe.session?.kind,'prevention');
 assert.notEqual(safe.health.grade,'major');
});
test('form and meet preparation affect racing only during championship season',()=>{
 const S=setup().DynastySkills,a={meetPrep:{form:80,ready:90,peak:true}};
 const fast=S.readiness(a,true);
 a.meetPrep.ready=50;
 assert.ok(S.readiness(a,true)>fast);
 assert.equal(S.readiness(a,false),1);
 a.meetPrep.peak=false;
 assert.equal(S.readiness(a,true),1);
});
test('same alert responds to head style, annual target and renewal pressure',()=>{
 function decision(style,rank,search){
  const db=new Map(),d=setup(db).Dynasty;
  d.register({id:'stanford',roster:[{id:'a',name:'A',year:'Freshman',discipline:'swimming'}]});d.selectSchool('stanford');
  const key=[...db.keys()].find(k=>k.includes('unified')),w=JSON.parse(db.get(key));
  w.date='2027-02-08';
  const club=w.schools.stanford,a=club.athletes.a;
  club.raceStyle=style;a.health={stage:'warning',signals:2,left:1,events:[],flags:0};
  a.observations={strain:.55};a.fatigue=40;
  db.set(key,JSON.stringify(w));
  const g=setup(db);g.SchoolOffice={headAt:()=>({id:"player"}),get:()=>({replacementSearch:search,contract:{rank}})};
  g.Dynasty.staffCare('stanford',w.date);
  return g.Dynasty.state().schools.stanford.athletes.a.health.decision;
 }
 const base=decision('flex',12,false);
 assert.ok(decision('title',12,false).incentive>base.incentive);
 assert.ok(decision('growth',12,false).incentive<base.incentive);
 assert.ok(decision('cautious',12,false).incentive<decision('growth',12,false).incentive);
 assert.ok(decision('flex',1,false).incentive>base.incentive);
 assert.ok(decision('flex',12,true).incentive>base.incentive);
});

test('staff review works for an implicit demo career but not an inactive team',()=>{
 const game=setup(),D=game.Dynasty;
 game.CoachEnergy.selectTeam('demo',[]);
 D.register({id:'demo',roster:[{id:'a',name:'Demo Swimmer',year:'Freshman',discipline:'swimming'}]});
 D.register({id:'stanford',roster:[{id:'b',name:'Fixture Swimmer',year:'Freshman',discipline:'swimming'}]});
 for(let i=0;i<7;i++)D.advance();
 const w=D.state(),date=w.date,remaining=()=>game.CoachEnergy.remaining(date),initial=remaining();
 assert.equal(w.activeSchool??null,null);
 assert.equal(w.schools.demo.athletes.a.planCycle.weeks,7);
 D.staffCare('stanford',date);
 assert.equal(remaining(),initial);
 assert.equal(D.state().schools.stanford.athletes.b.session,undefined);
 D.staffCare('demo',date);
 assert.equal(remaining(),initial-1);
 assert.equal(D.state().schools.demo.athletes.a.session.kind,'analysis');
 assert.equal(D.state().activeSchool??null,null);
 D.staffCare('demo',date);
 assert.equal(remaining(),initial-1);
});

test('default demo counseling uses the same active-team fallback without authorizing other schools',()=>{
 const db=new Map(),c=setup(db),D=c.Dynasty,E=c.CoachEnergy;
 for(const team of ['demo','stanford']){
  D.register({id:team,roster:[{id:'a',name:'Fictional swimmer',discipline:'swimming',year:'Freshman'}]});
  D.recordMajorLineup(team,'conference',D.state().date,['a'],[]);
 }
 const date=D.state().date;
 E.selectTeam('demo',[]);
 const before=D.state(),hours=E.remaining(date);
 assert.equal(before.activeSchool,undefined);
 assert.equal(D.counsel('stanford','a',date),false);
 assert.equal(D.counsel('demo','a','2026-06-22'),false);
 assert.deepEqual(D.state(),before);
 assert.equal(E.remaining(date),hours);
 assert.equal(D.counsel('demo','a',date,'head'),true);
 const after=D.state();
 assert.equal(after.schools.demo.athletes.a.mind.sessions,1);
 assert.equal(after.schools.demo.athletes.a.mind.issue,undefined);
 assert.equal(E.remaining(date),hours-2);
 assert.deepEqual(after.schools.stanford,before.schools.stanford);
 assert.equal(after.activeSchool,undefined);
 assert.equal(D.counsel('demo','a',date),false);
 D.selectSchool('stanford');
 assert.equal(D.counsel('demo','a',date),false);
 assert.equal(setup(db).Dynasty.state().schools.demo.athletes.a.mind.sessions,1);
});
