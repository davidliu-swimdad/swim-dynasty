'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),test=require('node:test');
test('savestate reload and signing preserve recruits with no eligible dated marks',()=>{
 const map=new Map(),localStorage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const context={localStorage,CoachEnergy:{week:d=>d,spend:()=>true,spendGroup:()=>true}};context.window=context;vm.createContext(context);
 for(const f of ['coach-finance','dynasty-state'])vm.runInContext(fs.readFileSync(f+'.js','utf8'),context);
 const d=context.Dynasty,date='2027-11-29';
 localStorage.setItem(d.key,JSON.stringify({version:1,date,activeSchool:'demo',schools:{}}));
 // Undated marks are filtered when a recruit commits.
 d.commit('demo',{id:'prospect',name:'Synthetic prospect',entryYear:2028,marks:[{event:'100 Free',seconds:50}]},{cost:10000,percent:100},date);
 const w=d.state();
 assert.ok(Array.isArray(w.commitments.demo.prospect.marks));
 assert.equal(w.commitments.demo.prospect.marks.length,0);
 // Previous versions could pack an empty list without writing the dictionary.
 const legacy=JSON.parse(d.serialize(w));
 delete legacy.__marksDictionary;
 legacy.commitments.demo.prospect.marks={__packedMarks:1,rows:[]};
 localStorage.setItem(d.key,JSON.stringify(legacy));
 assert.ok(Array.isArray(d.state().commitments.demo.prospect.marks));
 assert.equal(d.advance().ok,true);
 assert.equal(d.state().commitments.demo.prospect.signedOn,'2027-11-30');
 const mixed=d.state();
 mixed.commitments.demo.prospect.marks.push({event:'100 Free',seconds:50,date:'2027-11-01'});
 mixed.commitments.demo.other={marks:[]};
 localStorage.setItem(d.key,d.serialize(mixed));
 assert.equal(d.state().commitments.demo.prospect.marks[0].event,'100 Free');
 assert.equal(d.state().commitments.demo.other.marks.length,0);
});
