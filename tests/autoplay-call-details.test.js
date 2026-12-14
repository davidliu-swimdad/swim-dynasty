'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
class Element{constructor(tag){this.tag=tag;this.children=[];this.textContent=''}append(...nodes){this.children.push(...nodes)}}
const context={document:{createElement:tag=>new Element(tag)},tr:(zh,en)=>zh,text:(tag,value)=>Object.assign(new Element(tag),{textContent:String(value)}),table:(headers,rows)=>({headers,rows}),callTopics:{training:['训练与特技','Training']},callReactions:{curious:['愿意了解','Interested']}};
const s=fs.readFileSync('auto-play.js','utf8'),fragment=s.slice(s.indexOf(" case 'call-summary':"),s.indexOf(" case 'recruit':"));vm.createContext(context);vm.runInContext('function render(event){let summary,details;switch(event.kind){'+fragment+'}return {summary,details}}',context);
const event={kind:'call-summary',year:2028,rows:[{name:'A',count:2,visit:'2026-09-19',prior:2,affinity:57,callHistory:[{date:'2026-06-15',topic:'training',reaction:'curious',affinityBefore:50,affinityAfter:53},{date:'2026-06-22',topic:'training',reaction:'curious',affinityBefore:53,affinityAfter:55}]},{name:'B',count:1,affinity:51}]};
const result=context.render(event),people=result.details.children.filter(x=>x.tag==='details');assert.equal(people.length,2);assert.match(people[0].children[0].textContent,/A · 电话 2/);assert.equal(people[0].children[1].rows.length,2);assert.match(people[1].children[1].textContent,/没有保存/);
console.log('PASS recruiting calls expand by person with preserved history and old-record fallback');
