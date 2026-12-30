'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(f,'utf8');
test('ordinary annual review accepts exact cent room, rejects one cent short without mutation',()=>{
 const records=new Map(),ctx=vm.createContext({localStorage:{getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)}});
 ctx.window=ctx;
 for(const file of ['coach-finance.js','dynasty-state.js'])vm.runInContext(read(file),ctx);
 const D=ctx.Dynasty,F=ctx.CoachFinance,date='2029-06-18';
 const fixture={version:1,date,activeSchool:'demo',schools:{},recruitAI:{entryYear:2031,teams:{demo:{remaining26:.01,remaining27:.01,years:{2031:.01},pool:.01}}},commitments:{demo:{p:{personId:'p',entryYear:2028,aid:41000,bonus:4000,fullCost:70000,loyalty:98}}}};
 const write=()=>records.set(D.key,JSON.stringify(fixture));
 write();const before=records.get(D.key);
 assert.throws(()=>D.renewRecruitAid('demo','p',date,41000.01,0,70000,1000),/Invalid annual award/);
 assert.equal(records.get(D.key),before);
 D.renewRecruitAid('demo','p',date,41000.01,.01,70000,1000);
 assert.equal(D.state().commitments.demo.p.annualAid[2029],41000.01);
 assert.equal(F.scholarshipReserve('demo',2030,{},D.state()),41000.01);
 assert.equal(D.state().recruitAI.teams.demo.remaining26,0);
 assert.equal(D.state().recruitAI.teams.demo.remaining27,0);
 assert.equal(D.state().recruitAI.teams.demo.years[2031],0);
 // A genuine fractional historical award retains its actual prior amount and remaining delta.
 fixture.commitments.demo.p.aid=41000.005;write();const legacy=records.get(D.key);
 assert.throws(()=>D.renewRecruitAid('demo','p',date,41000.01,.004,70000,1000),/Invalid annual award/);
 assert.equal(records.get(D.key),legacy);
 D.renewRecruitAid('demo','p',date,41000.01,.006,70000,1000);
 assert.equal(F.scholarshipReserve('demo',2028,{},D.state()),41000.005);
});
