'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const test=require('node:test');

function setup(seed,modeled=false){
 const data=new Map(), c={localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}};
 c.window=c;vm.createContext(c);
 for(const file of ['coach-energy','coach-finance','school-office','dynasty-state'])
  vm.runInContext(fs.readFileSync(file+'.js','utf8'),c);
 const {Dynasty:D,CoachEnergy:E}=c,team='virginia',date='2029-04-02';
 data.set(D.key,JSON.stringify({version:1,date,activeSchool:team,retentionSeed:seed,schools:{
  virginia:{trained:[],rested:[],athletes:{p:{id:'p',name:'Test swimmer',openingYear:'Fr.',history:[],loyalty:70,
   ...(modeled?{entryDate:'2028-09-01'}:{})}}},michigan:{trained:[],rested:[],athletes:{}}
 },...(modeled?{commitments:{virginia:{p:{id:'p',name:'Test swimmer',entryYear:2028,
  entryDate:'2028-09-01',committedOn:'2027-11-15',aid:40000,loyalty:70}}}}:{})}));
 E.selectTeam(team,[]);
 return {...c,D,E,team,date};
}

test('declining preserves aid and a second request costs credit without another roll',()=>{
 let found=false;
 for(let seed=1;seed<=100;seed++){
  const {D,E,team,date,SchoolOffice}=setup(seed);
  const hours=E.remaining(date);
  if(D.discussRole(team,'p',date,'departure',{},40000)!=='declined')continue;
  assert.equal(E.remaining(date),hours-2);
  assert.throws(()=>D.discussRole(team,'p',date,'departure',{},40000));
  const next='2029-04-09';D.syncDate(next);
  assert.equal(D.discussRole(team,'p',next,'departure',{},40000),'declined');
  assert.equal(SchoolOffice.trust(team,next,D.state()).coachScore,95);
  D.syncDate('2029-07-09');assert(D.advance().ok);
  assert.equal(D.state().transferPortal?.[team+':p:2029'],undefined);
  assert.equal(D.state().schools[team].athletes.p.departedOn,undefined);
  found=true;break;
 }
 assert(found);
});

for(const modeled of [false,true])test('aid and roster stay reserved through portal opening for '+(modeled?'a signed recruit':'an opening swimmer'),()=>{
 let found=false;
 for(let seed=1;seed<=100;seed++){
  const {D,E,team,date,CoachFinance:F}=setup(seed,modeled);
  assert.equal(D.discussRole(team,'p',date,'role'),'discussed');
  const next='2029-04-09';D.syncDate(next);
  if(D.discussRole(team,'p',next,'departure',{},40000)!=='accepted')continue;
  const aid=()=>F.summary(team,'2029-07-16',E.assistantCount(),modeled?0:40000,
   F.scholarshipReserve(team,2029,{},D.state())).remaining;
  const before=aid(),key=team+':p:2029';
  assert.equal(D.state().transferPortal?.[key],undefined);
  D.syncDate('2029-07-09');assert(D.advance().ok);
  assert(D.state().transferPortal[key]);
  assert.equal(D.state().schools[team].athletes.p.departedOn,undefined);
  assert.equal(aid(),before);
  D.syncDate('2029-08-27');assert(D.advance().ok);
  assert.equal(D.state().transferPortal[key].to,'outside');
  assert.equal(D.state().schools[team].athletes.p.departedOn,'2029-09-01');
  assert.equal(aid(),before+40000);
  found=true;break;
 }
 assert(found);
});

test('a missed major lineup promise costs its coach seven trust points',()=>{
 const {D,team,date,SchoolOffice}=setup(1,true);
 D.relationshipAction(team,'p',date,'promise',{});
 for(let i=0;i<2;i++)D.recordMajorLineup(team,'ncaa','2029-04-09',['p'],[]);
 assert.equal(SchoolOffice.trust(team,'2029-04-09',D.state()).coachScore,93);
});
