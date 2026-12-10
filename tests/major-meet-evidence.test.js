'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const test=require('node:test'),N=require('../ncaa-2029');
const marks=(id,event,seconds)=>({id,event,seconds,date:'2026-06-01'});
test('simulated championships enforce qualifying times and count relay swimmers in the roster',()=>{
 const swimmers=(prefix,n,offset=0)=>Array.from({length:n},(_,i)=>({id:prefix+i,name:prefix+i,
  times:{'50 Free':22+i/10+offset,'100 Free':48+i/10+offset,'200 Free':105+i/10+offset}}));
 const a={id:'a',swimmers:swimmers('a',25)},b={id:'b',swimmers:swimmers('b',25,10)};
 const cuts=N.qualifyingTimes([a,b]),automatic=N.automatic(a,cuts),opponent=N.automatic(b,cuts);
 assert.equal(N.qualifying(b,'50 Free',cuts).length,7);
 assert.equal(new Set(Object.values(automatic).flat()).size,18);
 assert.equal(N.validate(a,automatic,cuts),null);
 assert.equal(N.validate(b,opponent,cuts),null);
 assert.equal(N.validate(b,{'50 Free':['b20']},cuts),'individual qualification');
 assert.equal(N.validate(a,{'50 Free':a.swimmers.slice(0,18).map(p=>p.id),'200 Free Relay':['a17','a18','a19','a20']},cuts),'championship roster limit');
 const conference=N.automatic(a,{},'conference');
 assert.equal(conference['50 Free'].length,4);
 assert.equal(N.validate(a,{'50 Free':['a5']},{},'conference'),'individual qualification');
});

test('team projections ignore another team’s trial summary and do not score a missing relay as covered',()=>{
 const m=new Map(),c={localStorage:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
 c.window=c;vm.createContext(c);
 for(const f of ['ncaa-2029','school-evidence','school-office'])vm.runInContext(fs.readFileSync(f+'.js','utf8'),c);
 const events=[...new Set(Object.values(N.relay).flat())];
 const schools=['virginia','michigan'].map((id,k)=>({
  id,name:id,roster:Array.from({length:8},(_,i)=>({id:id+i,name:id+i,discipline:'swimming',year:i<4?'Senior':'Freshman'})),
  history:Array.from({length:8},(_,i)=>(i<4?events:['50 Free']).map(e=>marks(id+i,e,(i<4?50+i*.1:49)+k))).flat()
 }));
 const w={schools:{},commitments:{}},d='2026-07-01',E=c.SchoolEvidence,O=c.SchoolOffice;
 const baseline=E.projection(schools,w,{},d,'virginia',{});
 const unmatched={week:1,weekly:{1:{'100 Free':[{id:'unknown',base:50,total:40}]}}};
 assert.deepEqual(E.projection(schools,w,{},d,'virginia',{virginia:unmatched}),baseline);
 const relay=E.relayMetrics(schools[0],w,{},d);
 assert.equal(relay.covered,1);assert.equal(relay.total,5);assert.equal(relay.continuity,20);
 assert.equal(relay.incomplete,true);
 O.accept('virginia','2026-06-15');
 const review=O.review('virginia','2027-06-15',2026,{rank:1,relay}).review;
 assert.equal(review.provisional,true);
 assert(!review.components.some(s=>s.name==='relay'));
});
