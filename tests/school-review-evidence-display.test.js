'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const source=fs.readFileSync('school-office-ui.js','utf8'),start=source.indexOf(' function reviewEvidenceSummary('),end=source.indexOf(' function draw(',start);
assert(start>=0&&end>start);
for(const en of [true,false])test('annual review distinguishes unavailable and unmodeled evidence '+(en?'en':'zh'),()=>{
 const ctx=vm.createContext({T:(z,e)=>en?e:z,escape:String});
 vm.runInContext(source.slice(start,end),ctx);
 const labels={rank:'RANK',trust:'TRUST',commitments:'RECRUIT',continuity:'ROSTER',relay:'RELAY'};
 const review={components:['trust','commitments','continuity'].map(name=>({name})),rankSource:'missing'};
 const missing=ctx.reviewEvidenceSummary(review,2026,{},labels);assert.match(missing,/RANK/);assert.match(missing,/RELAY/);assert.doesNotMatch(missing,/TRUST|RECRUIT|ROSTER/);
 const later={components:[{name:'rank'},{name:'trust'}],rankSource:'simulated-trials'};
 const unmodeled=ctx.reviewEvidenceSummary(later,2028,{},labels);assert.match(unmodeled,/not modeled|尚未建模/);assert.match(unmodeled,/still pending|仍待核/);assert.doesNotMatch(unmodeled,/RECRUIT|ROSTER|RELAY/);
 const modeled=ctx.reviewEvidenceSummary(later,2028,{cohortYear:2030},labels);assert.match(modeled,/RECRUIT/);assert.match(modeled,/ROSTER/);assert.match(modeled,/RELAY/);
 const complete=ctx.reviewEvidenceSummary({...later,rankSource:'official'},2028,{},labels);assert.doesNotMatch(complete,/still pending|仍待核/);assert.match(complete,/not modeled|尚未建模/);
});
