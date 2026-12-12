'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const lang of ['en','zh']){
 const html=fs.readFileSync('training.'+lang+'.html','utf8');
 const start=html.indexOf("el('board').onclick=e=>");
 const end=html.indexOf("\nel('board').ondragstart",start);
 assert(start>=0&&end>start);
 let moved=0,focused=0;
 const board={querySelector(selector){
  assert.equal(selector,'[data-person="demo-01"]');
  assert.ok(moved>focused,'focus follows the moved swimmer after rendering');
  return {focus(){focused++}};
 }};
 vm.runInNewContext(html.slice(start,end),{el:()=>board,CSS:{escape:s=>s},moveMember(id,dest){
  assert.equal(id,'demo-01');assert.equal(dest,1);moved++;
 }});
 for(const detail of [0,1])board.onclick({detail,target:{closest:()=>({dataset:{member:'demo-01',dest:'1'}})}});
 assert.equal(moved,2);assert.equal(focused,1,'pointer move does not programmatically focus the profile');
}
