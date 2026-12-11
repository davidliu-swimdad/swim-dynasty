'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const context={localStorage:{getItem:()=>null}};
context.window=context;
const source=fs.readFileSync('dynasty-state.js','utf8')
 .replace('return {registerTransferFunding,','return {rankTransferOffers,transferOpportunity,registerTransferFunding,');
vm.runInNewContext(source,context);
const {rankTransferOffers,transferOpportunity}=context.Dynasty;

test('net cost and projected role dominate close-offer preferences across seeds',()=>{
 const key='transfer',offer=(amount,fullCost,opportunity)=>({amount,fullCost,opportunity});
 const first=list=>list[0].team;
 for(const retentionSeed of [11,37,101,65537,98765]){
  const world={retentionSeed,transferPortal:{[key]:{personId:'swimmer'}}};
  const aided=[['high-dollar',offer(66300,88400,1)],['full-ride',offer(63000,63000,.8)]];
  assert.equal(first(rankTransferOffers(world,key,aided)),'full-ride');
  const fit=[['deeper-team',offer(70000,70000,.45)],['larger-role',offer(60000,60000,1)]];
  assert.equal(first(rankTransferOffers(world,key,fit)),'larger-role');
  const grade=rankTransferOffers(world,key,fit).find(o=>o.team==='deeper-team').score;
  world.transferContacts={[key]:{'deeper-team':{count:1}}};
  assert.equal(rankTransferOffers(world,key,fit).find(o=>o.team==='deeper-team').score-grade,200);
 }
});

test('role compares the best eligible event and ignores future marks and flying relay splits',()=>{
 const date='2029-07-16';
 const make=(id,seconds,more={})=>({id,marks:[{event:'100 Free',seconds,date:'2029-06-01',...more}]});
 assert.equal(transferOpportunity([make('a',48),make('b',49),make('c',51),make('d',47,{relay:true}),
  make('future',46,{date:'2029-08-01'})],make('candidate',50),date),.8);
 assert.equal(transferOpportunity([],{marks:{unknown:1}},date),.5);
});
