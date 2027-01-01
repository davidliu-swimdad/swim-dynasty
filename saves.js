'use strict';
const english=new URLSearchParams(location.search).get('lang')==='en',T=(zh,en)=>english?en:zh,el=id=>document.getElementById(id);
const maxImportBytes=100*1024*1024;
const exportStatus=blob=>blob.size>maxImportBytes
 ?T('存档已生成，但超过 100 MiB，当前版本无法导入。请保留原浏览器进度；此文件仅供归档。','Save generated, but it exceeds 100 MiB and cannot be imported by this version. Keep your original browser progress; this file is for archival use only.')
 :T('存档已生成。','Save generated.');
document.documentElement.lang=english?'en':'zh-CN';document.title=T('Swim Dynasty · 统一存档','Swim Dynasty · Game saves');el('home').href=english?'en.html':'index.html';el('home').textContent=T('主菜单','Main menu');el('title').textContent=T('统一存档','Game saves');el('description').textContent=T('导出包含赛历、训练、招募、工资、工时以及已导入球队和招募数据。导入上限为 100 MiB（104,857,600 字节），导入会替换当前浏览器中的游戏进度。存档可能包含运动员姓名和模拟招募决定，请勿公开上传。','Export the calendar, training, recruiting, payroll, coaching hours and imported school and recruiting data together. Import accepts files up to 100 MiB (104,857,600 bytes) and replaces the current game in this browser. A save may contain athlete names and simulated recruiting decisions; do not post it publicly.');el('export').textContent=T('导出当前存档','Export game');el('import-label').prepend(document.createTextNode(T('导入存档 ','Import game ')));
el('export').onclick=async()=>{try{const archive=await SaveManager.capture();if(!archive.local['swim-dynasty-unified-v1']){el('status').textContent=T('还没有可导出的存档。请先从主菜单开始游戏。','No game to export yet. Start a game from the main menu first.');return;}SaveManager.validate(archive);const blob=new Blob([JSON.stringify(archive)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='swim-dynasty-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);el('status').textContent=exportStatus(blob)}catch(e){el('status').textContent=T('导出失败：','Export failed: ')+e.message}};
el('import').onchange=async e=>{
 const file=e.target.files[0],status=el('status');if(!file)return;
 try{
  if(file.size>maxImportBytes){status.textContent=T('存档超过 100 MiB，当前版本无法导入。','This save is over 100 MiB and cannot be imported by this version.');return;}
  let archive;
  try{archive=SaveManager.validate(JSON.parse(await file.text()));}
  catch{status.textContent=T('无法读取存档。请选择从「统一存档」导出的 JSON 文件。','Cannot read this save. Choose a JSON file exported from Game saves.');return;}
  try{SaveManager.validateRestore(archive)}
  catch(err){
   if(err.code==='invalid_calendar_date'){status.textContent=T('存档中的游戏日期无效，无法恢复。当前进度未更改。请保留原文件，使用修正后的存档。','This save has an invalid game calendar date and cannot be restored. Current progress is unchanged. Keep the original file and use a corrected save.');return;}
   const reason=err.code==='duplicate_recruit_school'?T('重复的学校 ID','duplicate school IDs'):
    err.code==='duplicate_recruit_candidate'?T('重复的候选人 ID','duplicate candidate IDs'):
    T('不受支持的招募数据','unsupported recruiting data');
   status.textContent=T('存档包含'+reason+'，无法恢复。当前进度未更改。请保留原文件，使用修正后的存档。','This save contains '+reason+' and cannot be restored. Current progress is unchanged. Keep the original file and use a corrected save.');
   return;
  }
  if(!confirm(T('导入将替换这个浏览器的当前游戏进度。继续吗？','Import will replace the current game in this browser. Continue?'))){
   status.textContent=T('已取消导入，当前进度未更改。','Import canceled. Current progress is unchanged.');return;
  }
  await SaveManager.restore(archive);
  status.textContent=T('存档已恢复，可以从主菜单继续。','Save restored. Continue from the main menu.');
 }catch(err){
  console.error('Swim Dynasty save restore failed',err);
  status.textContent=err?.message?.startsWith('Restore failed and rollback failed:')
   ?T('恢复失败，也无法恢复导入前的进度。请保留原存档文件，检查浏览器的存储空间后再试。','The import failed and the previous progress could not be restored. Keep your save file and check browser storage before trying again.')
   :T('恢复失败，导入前的进度未被替换。请检查浏览器的存储空间后再试。','The import failed. Your previous progress was kept. Check browser storage before trying again.');
 }
 finally{e.target.value='';}
};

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
   const blob=new Blob([JSON.stringify(branch)],{type:'application/json'}),url=URL.createObjectURL(blob);
   const link=document.createElement('a');link.href=url;link.download='swim-dynasty-before-takeover.json';link.click();
   setTimeout(()=>URL.revokeObjectURL(url),30000);
   el('status').textContent=exportStatus(blob);
  }catch(error){el('status').textContent=error.message}
 };
 el('export').after(selected,button);
}).catch(()=>{});
