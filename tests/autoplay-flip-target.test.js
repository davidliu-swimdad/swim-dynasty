'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const test=require('node:test');

test('autoplay uses current-cohort visits and can pursue an unvisited recruit with a funded need',()=>{
 const calls=[];
 const recruit={personId:'p',name:'Candidate',entryYear:2028,marks:[{event:'400 IM',date:'2026-01-01',seconds:250}]};
 const team={visits:[{person:'p'}],years:{2028:90000,2029:90000,2030:90000,2031:90000},cost:{nonresident:70000}};
 const world={recruitAI:{entryYear:2028,teams:{stanford:team}},commitments:{texas:{p:recruit}}};
 const context={self:{},localStorage:{},importScripts(){},Dynasty:{
  state:()=>world,selectSchool(){},flipLocked:()=>false,futureDepth:()=>({gaps:{'400 IM':[255]}}),
  preSignAction:(...args)=>calls.push(args)
 },CoachEnergy:{selectTeam(){}}};
 vm.createContext(context);
 vm.runInContext(fs.readFileSync('auto-play-worker.js','utf8')+
  '\ndata={schools:[{id:"stanford",staff:[]},{id:"demo",staff:[]}]};state={members:{stanford:{}}};self.pursueFlip=pursueFlip;',context);
 for(const visited of [true,false]){
  team.visits=visited?[{person:'p'}]:[];
  const log=[],plans={};
  context.self.pursueFlip('stanford','2027-01-04',plans,log);
  context.self.pursueFlip('stanford','2027-01-11',plans,log);
  assert.equal(calls.at(-2)[5].visited,visited);
 }
 assert.deepEqual(calls.map(a=>a[4]),['contact','flip','contact','flip']);
 world.commitments.texas.q={...recruit,personId:'q',name:'Next candidate'};
 const log=[],plans={};
 context.self.pursueFlip('stanford','2027-01-04',plans,log);
 context.self.pursueFlip('stanford','2027-01-11',plans,log);
 assert.deepEqual(calls.slice(-3).filter(a=>a[4]==='contact').map(a=>[a[1],a[3]]),[['p','2027-01-04'],['q','2027-01-11']]);
 assert.deepEqual(calls.slice(-3).map(a=>a[4]),['contact','flip','contact']);
});
