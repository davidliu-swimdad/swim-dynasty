'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.textContent=''}
 append(...nodes){this.children.push(...nodes)}
 insertBefore(node,before){const i=this.children.indexOf(before);this.children.splice(i<0?this.children.length:i,0,node)}
 insertRow(){const row=new Element('tr');this.append(row);return row}
 querySelector(tag){if(this.tag===tag)return this;for(const child of this.children){const result=child.querySelector(tag);if(result)return result}return null}
}
const context={document:{createElement:tag=>new Element(tag)},tr:(zh,en)=>zh,teamName:id=>id,
 callTopics:{training:['训练','Training']},callReactions:{curious:['愿意了解','Interested']},
 text:(tag,value)=>Object.assign(new Element(tag),{textContent:String(value)}),
 table:()=>{const t=new Element('table');t.append(new Element('tbody'));return t}};
const src=fs.readFileSync('auto-play.js','utf8');vm.createContext(context);
vm.runInContext(src.slice(src.indexOf('function contactGroup('),src.indexOf('function appendTo(')),context);
const container=new Element('section'),a={kind:'transfer-affinity',date:'2026-07-13',name:'A',from:'michigan',to:'stanford',hours:2,topic:'training',reaction:'curious',affinityBefore:50,affinityAfter:52};
for(const e of [a,{...a,date:'2026-07-20',affinityBefore:52,affinityAfter:53},{...a,name:'B',from:'virginia'}])context.appendContact(e,'stanford',container,context.contactGroup(e,'stanford'));
assert.equal(container.children.length,1);assert.match(container.children[0].querySelector('summary').textContent,/2 人 · 3 次 · 6 小时/);
const swimmers=container.children[0].children.slice(1);assert.deepEqual(swimmers.map(x=>x.dataset.person),['A','B']);assert.deepEqual(swimmers[0].querySelector('tbody').children.map(row=>row.dataset.date),['2026-07-13','2026-07-20']);assert.equal(swimmers[1].querySelector('tbody').children.length,1);
const maintain={...a,kind:'flip-contact',team:'stanford',from:'stanford'},pursue={...maintain,from:'texas'};
for(const e of [maintain,pursue])context.appendContact(e,'stanford',container,context.contactGroup(e,'stanford'));
assert.equal(container.children.length,3);assert.equal(context.contactGroup(maintain,'texas'),null,'other schools cannot see private flip contacts');
assert.notEqual(context.contactGroup(a,'stanford').key,context.contactGroup({...a,date:'2027-07-13'},'stanford').key,'seasons do not merge');
const second=new Element('section');context.appendContact(a,'stanford',second,context.contactGroup(a,'stanford'));assert.equal(second.children[0].querySelector('tbody').children.length,1,'separate spectator logs keep independent counts');
const sameName=new Element('section');
for(const e of [{...maintain,id:'a'},{...maintain,id:'b',date:'2026-07-16'},{...maintain,id:'a',date:'2026-07-20'}])
 context.appendContact(e,'stanford',sameName,context.contactGroup(e,'stanford'));
assert.match(sameName.children[0].querySelector('summary').textContent,/2 人 · 3 次/);
assert.deepEqual(sameName.children[0].children.slice(1).map(row=>row.dataset.identity),['a','b']);assert.equal(sameName.children[0].children[1].querySelector('tbody').children.length,2);
const sameTransferName=new Element('section');
for(const e of [{...a,transferKey:'michigan/a'},{...a,transferKey:'michigan/b'}])
 context.appendContact(e,'stanford',sameTransferName,context.contactGroup(e,'stanford'));
assert.match(sameTransferName.children[0].querySelector('summary').textContent,/2 人 · 2 次/);
console.log('PASS grouped transfer, maintenance and flip calls preserve details and school privacy');
