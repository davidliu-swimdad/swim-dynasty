// Maintainer only: npm install --no-save --no-package-lock markdown-it@15.2.1
const fs=require('node:fs'),md=require('markdown-it')({html:false});
for(const topic of ['RECRUITING','SKILLS','PLAYTEST'])for(const lang of ['en','zh']){
 const file='docs/'+topic+'.'+lang,other=lang==='en'?'zh':'en',zh=lang==='zh';
 const used=new Set(),tokens=md.parse(fs.readFileSync(file+'.md','utf8').replace(/^\uFEFF/,''),{});
 tokens.forEach((t,i)=>{
  if(t.type!=='heading_open')return;
  const slug=tokens[i+1].content.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu,'').trim().replace(/\s+/g,'-');
  let id=slug,n=0;while(used.has(id))id=slug+'-'+(++n);
  used.add(id);t.attrSet('id',id);
 });
 const html=md.renderer.render(tokens,md.options,{}).replace(/href="(PLAYTEST|SKILLS|RECRUITING)\.(zh|en)\.md/g,'href="$1.$2.html');
 const out=`<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Swim Dynasty · ${zh?'帮助':'Help'} · ${topic}</title>
<style>body{font:17px/1.65 system-ui;margin:auto;padding:1rem;max-width:48rem;color:#173652;overflow-wrap:anywhere}a{color:#005e92}nav{display:flex;flex-wrap:wrap;gap:1rem}pre,table{display:block;overflow:auto}th,td{padding:.4rem;border-bottom:1px solid #ccd}h1,h2,h3{line-height:1.25}:target{background:#fff0bc}</style>
<nav><a href="../${zh?'index':'en'}.html">${zh?'主页':'Home'}</a><a href="design.${lang}.html">${zh?'游戏设计':'Game design'}</a><a href="${topic}.${other}.html">${zh?'English':'中文'}</a></nav><main>${html}</main></html>\n`;
 if(process.argv.includes('--check'))require('node:assert').equal(fs.readFileSync(file+'.html','utf8'),out);
 else fs.writeFileSync(file+'.html',out);
}
