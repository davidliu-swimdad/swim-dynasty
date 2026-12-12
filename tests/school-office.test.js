'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const data=new Map(),localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
const ctx=vm.createContext({window:{},localStorage,URLSearchParams});for(const f of ['staff-team.js','school-office.js','coach-finance.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);const {SchoolOffice:o,CoachFinance:f,AssistantTeam:a}=ctx.window;
const school={id:'stanford',roster:[{id:'s',year:'Senior',discipline:'swimming'},{id:'j',year:'Junior',discipline:'swimming'},{id:'f',year:'Freshman',discipline:'swimming'}],history:[{id:'s',event:'100 Free',date:'2025-01-01',seconds:50},{id:'j',event:'100 Free',date:'2025-01-01',seconds:51},{id:'f',event:'100 Free',date:'2025-01-01',seconds:52}],recruits2027:[]};
const world={commitments:{stanford:{r:{name:'R',ranking2028:90,entryYear:2028,committedOn:'2026-10-01',marks:[{event:'100 Free',date:'2026-01-01',seconds:50},{event:'100 Free',date:'2026-02-01',seconds:51}]}}}};
let m=o.metrics(school,world,{},'2026-06-15');assert.equal(m.commitments,0);assert.equal(m.loss,2);assert.equal(m.filled,0);o.initialize('stanford','2026-06-15',m);assert.equal(o.opening('stanford',2026).school.commitments,1);
const same=o.opening('demo',2026).school;assert.equal(o.propose('demo','2026-06-15',same).status,'signed','the school accepts its own offer');
const bad={salary:400000,budget:2800000,rank:30,commitments:0,continuity:10};for(let i=0;i<3;i++)assert.equal(o.propose('stanford','2026-06-15',bad).status,'negotiating');assert.equal(o.get('stanford',2026).school.budget,2033000,'rejected extreme proposal cannot improve school counter for free');assert.equal(o.get('stanford',2026).school.rank,5);let interim=o.compromise('stanford','2026-06-15');assert.equal(interim.status,'interim');assert(interim.replacementSearch);assert.equal(f.summary('stanford','2026-06-15',0).budget,interim.contract.budget);assert.equal(f.summary('virginia','2026-06-15',0).budget,2038000);
assert.throws(()=>o.propose('stanford','2026-06-15',bad));assert.throws(()=>o.review('stanford','2026-06-15',2026,{}));
m=o.metrics(school,world,{},'2027-06-14');assert.equal(m.commitments,1);assert.equal(m.loss,2);assert.equal(m.filled,1,'one recruit covers only one slot in the same event despite multiple marks');o.initialize('stanford','2027-06-15',m);let review=o.review('stanford','2027-06-15',2026,{metrics:m,rank:null});assert.equal(review.review.provisional,true);assert.equal(review.review.components.length,2);assert.equal(o.get('stanford',2027).replacementSearch,true,'unfinished search continues into the new season');review=o.review('stanford','2027-06-22',2026,{metrics:m,rank:11});assert.equal(review.review.provisional,false);assert.throws(()=>o.review('stanford','2027-06-29',2026,{metrics:m,rank:11}));
const retained=o.metrics(school,world,{members:{stanford:{j:{retention:'retain'}}}},'2027-06-14');assert.equal(retained.loss,1);
a.ensure('virginia',[]);const offer={salary:180000,budget:2100000,rank:5,commitments:3,continuity:80};assert.equal(o.propose('virginia','2026-06-15',offer).status,'signed');assert.equal(f.summary('virginia','2026-06-15',0).budget,2100000);assert.equal(f.summary('virginia','2027-06-15',0).budget,2038000);
const archive=Object.fromEntries(data);data.clear();for(const [k,v] of Object.entries(archive))data.set(k,v);assert.equal(o.get('virginia',2026).contract.budget,2100000);
console.log('PASS annual negotiation, interim search, annual budgets, dated commitments, roster replacements, review and restore');

const legacy=JSON.parse(localStorage.getItem(o.key));legacy.virginia[2026]={...legacy.virginia[2026],status:'negotiating',round:3,anchor:{salary:180000,budget:2000000,rank:12,commitments:2,continuity:70},school:{salary:290000,budget:2400000,rank:21,commitments:1,continuity:40}};localStorage.setItem(o.key,JSON.stringify(legacy));assert.equal(o.opening('virginia',2026).school.budget,2000000,'unsafe existing counter is corrected before compromise');assert.equal(o.compromise('virginia','2026-06-15').contract.budget,2000000);

assert.equal(o.opening('virginia',2029).school.rank,1,'Virginia opens negotiations with a championship target');
const later='2028-06-19';o.initialize('minnesota',later,{loss:7});o.accept('minnesota',later);
const laterReview=o.review('minnesota','2029-06-18',2028,{metrics:{commitments:0,continuity:0,unknown:0},relay:{continuity:0,total:5},rank:8,rankSource:'simulated-trials',trust:{score:100}}).review;
assert.deepEqual(Array.from(laterReview.components,p=>p.name),['rank','trust'],'unmodeled future-class goals are not automatic successes or failures');
assert(laterReview.provisional,'simulated standings remain provisional');
const finalReview=o.review('minnesota','2029-06-18',2028,{rank:1,rankSource:'official',trust:{score:100}}).review;
assert.equal(finalReview.provisional,false,'unmodeled metrics must not keep a review provisional after the settled meet and trust are present');
assert.deepEqual(Array.from(finalReview.components,p=>p.name),['rank','trust']);
assert.throws(()=>o.review('minnesota','2029-06-25',2028,{rank:1,trust:{score:100}}),/already completed/);
o.initialize('texas',later,{loss:0});o.accept('texas',later);
assert.equal(o.review('texas','2029-06-18',2028,{rank:1,rankSource:'official'}).review.provisional,true,'missing trust still makes a later review provisional');
const strong={components:[{name:'rank',met:true},{name:'trust',met:true}]};
const broken={components:[{name:'rank',met:true},{name:'trust',met:false,near:false}]};
assert(o.budgetAdjustment(strong)>o.budgetAdjustment(broken),'broken trust affects budget even with equal rank');

for(const [id,rank,rankSource] of [['cal',0,'official'],['georgia',-1,'official'],['alabama',1,undefined]]){
 o.initialize(id,later,{loss:0});o.accept(id,later);
 assert.equal(o.review(id,'2029-06-18',2028,{rank,rankSource,trust:{score:100}}).review.provisional,true,'a valid rank and explicit settled-meet source are required');
}

assert.equal(o.budgetBasis('minnesota',2029).rank,1);
assert.equal(o.budgetBasis('minnesota',2029).budget,2038000);
assert.equal(o.budgetBasis('texas',2029).rank,1);
assert.equal(o.get('virginia',2026).contract.budget,2000000);
assert.equal(o.rankBudget(16),1963000);

o.recordChampionship(2027,[{id:'minnesota'},{id:'virginia'}],'simulated-trials');
assert.equal(o.budgetBasis('minnesota',2028).source,'simulated-trials');
assert.equal(o.budgetBasis('minnesota',2028).rank,1);
o.recordChampionship(2027,[{id:'virginia'},{id:'minnesota'}]);
o.recordChampionship(2027,[{id:'minnesota'},{id:'virginia'}],'simulated-trials');
assert.equal(o.budgetBasis('minnesota',2028).rank,2);

const assessment=o.classAssessment({commitments:{stanford:{
 a:{name:'Top',ranking2028:100,entryYear:2028,committedOn:'2026-09-15'},
 b:{name:'Depth',ranking2028:101,entryYear:2028,committedOn:'2026-09-15'},
 c:{name:'Other class',ranking2028:1,entryYear:2027,committedOn:'2026-09-15'}
}}},'stanford',2028,'2026-12-07');
assert.deepEqual(Array.from(assessment,row=>row.qualified),[true,false]);

const titleReview={components:[{name:'rank',actual:1,target:5,met:true}]};
assert(o.budgetAdjustment(titleReview)>0);
assert.equal(o.budgetAdjustment({...titleReview,signingPenalty:15000}),o.budgetAdjustment(titleReview)-15000);
