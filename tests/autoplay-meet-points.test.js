'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const source=fs.readFileSync('auto-play.js','utf8');
const formatter=source.slice(source.indexOf('function meetPoints('),source.indexOf('function dollars('));
const fragment=source.slice(source.indexOf(" case 'ncaa':case 'conference':"),source.indexOf(" case 'credit':"));
class Element{constructor(tag){this.tag=tag;this.children=[]}append(...nodes){this.children.push(...nodes)}}
for(const english of [true,false])test('autoplay NCAA and conference points preserve numeric order, '+(english?'English':'Chinese'),()=>{
 const context=vm.createContext({document:{createElement:tag=>new Element(tag)},tr:(zh,en)=>english?en:zh,text:(tag,value)=>({tag,value}),table:(headers,rows)=>({headers,rows})});
 vm.runInContext(formatter+'\nfunction render(event,focus){let summary,details;switch(event.kind){'+fragment+'}return {summary,details}}',context);
 for(const kind of ['ncaa','conference']){
  const event={kind,league:'NCAA',standings:[{id:'a',team:'A',points:322.16666666666663},{id:'b',team:'B',points:322.165},{id:'c',team:'C',points:299.5},{id:'d',team:'D',points:0}],highlights:[{team:'a',event:'100 Free',name:'Demo',place:3,points:13.333333333333334}]};
  const before=JSON.stringify(event),view=context.render(event,'a');
  assert.equal(view.summary,'NCAA · '+(english?'Place 1 · 322.17 points':'第 1 名 · 322.17 分'));
  assert.deepEqual(Array.from(view.details.children[0].rows,row=>Array.from(row)),[[1,'A','322.17'],[2,'B','322.17'],[3,'C','299.5'],[4,'D','0']]);
  assert.equal(view.details.children[2].rows[0][3],'13.33');
  assert.equal(JSON.stringify(event),before);
 }
});
