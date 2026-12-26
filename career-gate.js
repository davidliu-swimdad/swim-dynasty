'use strict';
(function(){
 if(new URLSearchParams(location.search).get('quick')==='1')return;
 const home=(document.documentElement.lang==='en'||new URLSearchParams(location.search).get('lang')==='en')?'en.html':'index.html';
 function ended(){
  try{
   const current=JSON.parse(localStorage.getItem('swim-dynasty-unified-v1')||'null');
   return !!SchoolOffice.departure(current?.activeSchool||'demo',current?.date||'2026-06-15');
  }catch{return false}
 }
 function redirect(){if(ended())location.replace(home)}
 redirect();
 function guard(event){
  if(!ended())return;
  event.preventDefault();event.stopImmediatePropagation();location.replace(home);
 }
 for(const name of ['click','change','submit'])document.addEventListener(name,guard,true);
 for(const name of ['click','change','submit'])document.addEventListener(name,()=>setTimeout(redirect,0));
 window.addEventListener('storage',redirect);
})();
