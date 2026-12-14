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
