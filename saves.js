'use strict';
const english=new URLSearchParams(location.search).get('lang')==='en',T=(zh,en)=>english?en:zh,el=id=>document.getElementById(id);
document.documentElement.lang=english?'en':'zh-CN';el('home').href=english?'en.html':'index.html';el('home').textContent=T('主菜单','Main menu');el('title').textContent=T('统一存档','Game saves');el('description').textContent=T('导出包含赛历、训练、招募、工资、工时以及已导入球队和招募数据。导入会替换当前浏览器中的游戏进度。','Export the calendar, training, recruiting, payroll, coaching hours and imported school and recruiting data together. Import replaces the current game in this browser.');el('export').textContent=T('导出当前存档','Export game');el('import-label').prepend(document.createTextNode(T('导入存档 ','Import game ')));
el('export').onclick=async()=>{try{const archive=await SaveManager.capture();SaveManager.validate(archive);const blob=new Blob([JSON.stringify(archive)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='swim-dynasty-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);el('status').textContent=T('存档已生成。','Save generated.')}catch(e){el('status').textContent=T('导出失败：','Export failed: ')+e.message}};
el('import').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>100*1024*1024)throw Error('File is too large');const archive=SaveManager.validate(JSON.parse(await f.text()));if(!confirm(T('导入将替换这个浏览器的当前游戏进度。继续吗？','Import will replace the current game in this browser. Continue?')))return;await SaveManager.restore(archive);el('status').textContent=T('存档已恢复，可以从主菜单继续。','Save restored. Continue from the main menu.')}catch(err){el('status').textContent=T('导入失败：','Import failed: ')+err.message}finally{e.target.value=''}};

SaveManager.previousBranches().then(keys=>{
 if(!keys.length)return;
 const selected=document.createElement('select');
 selected.setAttribute('aria-label',T('接手前存档','Pre-takeover saves'));
 for(const key of keys)selected.add(new Option(new Date(key.slice(key.indexOf(':')+1)).toLocaleString(),key));
 const button=document.createElement('button');
 button.textContent=T('下载接手前的存档','Download pre-takeover save');
 button.onclick=async()=>{
  try{
   const branch=await SaveManager.previousBranch(selected.value);
   const url=URL.createObjectURL(new Blob([JSON.stringify(branch)],{type:'application/json'}));
   const link=document.createElement('a');link.href=url;link.download='swim-dynasty-before-takeover.json';link.click();
   setTimeout(()=>URL.revokeObjectURL(url),30000);
  }catch(error){el('status').textContent=error.message}
 };
 el('export').after(selected,button);
}).catch(()=>{});
