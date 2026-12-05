'use strict';
// Shared, deterministic recruiting simulation; historical marks are never edited.
(function(root){
const rankSchool={'Virginia':1,'Stanford':2,'Texas':3,'California':4,'Tennessee':5,'Michigan':6,'Indiana':7,'Louisville':8,'NC State':9,'Florida':10,'Alabama':11,'Ohio St':12,'Wisconsin':13,'Southern California':14,'Georgia':15,'Minnesota':16};
function random(seed){let x=seed>>>0||1;return ()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296}}
function marks(p){let b={},real=new Set();for(const m of p.marks||[]){if(!m.date||m.date>'2026-06-15'||(m.relay&&!m.relayLeadOff)||m.flag||(m.course&&m.course!=='SCY')||!Number.isFinite(m.seconds))continue;if(m.kind!=='converted'){if(!real.has(m.event)||m.seconds<b[m.event])b[m.event]=m.seconds;real.add(m.event)}else if(!real.has(m.event)&&(!b[m.event]||m.seconds<b[m.event]))b[m.event]=m.seconds}return b}
function match(g,m){return Object.entries(m).filter(([e,t])=>(g[e]||[]).some(x=>t<=x)).length}
function fill(g,m){for(const [e,t] of Object.entries(m)){let a=g[e]||[],i=a.findIndex(x=>t<=x);if(i>=0)a.splice(i,1)}}
function run(data,base,options={}){
 const hours=root.CoachEnergy||(typeof module!=='undefined'?require('./coach-energy.js'):null);
 const visitFits=(t,n)=>hours.canHost(t.coaches,t.training,n*hours.visitHours);

 const rng=random(Number(options.seed)||1),budget=Number(options.budget)||2000000,mode=options.mode==='depth'?'depth':'top',offset=budget-2000000;
 const people=data.people.filter(p=>Number(p.ranking2028)>0&&p.ranking2028<=300).map(p=>({...p,known:marks(p)}));
 const teams={};for(const s of data.schools){const b=base[s.id];if(!b)throw Error('Missing baseline for '+s.id);teams[s.id]={id:s.id,name:s.name,remaining26:b.remaining26+offset,remaining27:b.remaining27+offset,years:Object.fromEntries([2028,2029,2030,2031].map(y=>[y,b.years[y]+offset])),pool:Math.max(0,b.pool),gaps:JSON.parse(JSON.stringify(b.gaps)),visits:[],commitments:[],offers:[],blocked:0,capacity:b.capacity,coaches:b.coaches??hours.legacyProfiles(b.capacity)};teams[s.id].training=hours.allocate(teams[s.id].coaches,{},hours.trainingHours,0,true)||{};}
 const byId=Object.fromEntries(people.map(p=>[p.id,p])),schedule=[],planned={};for(const p of people)planned[p.id]=[];
 for(const s of data.schools){const t=teams[s.id];let pool=people.filter(p=>Object.keys(p.known).length&&match(t.gaps,p.known)>0).map(p=>({p,score:match(t.gaps,p.known)*2+(301-p.ranking2028)/125+rng()*2+(mode==='depth'&&p.ranking2028>200?2:0)})).sort((a,b)=>b.score-a.score);let weekly={};
 for(const {p} of pool){let weeks=Array.from({length:13},(_,i)=>i).filter(w=>s.name!=='Stanford'||w>=2);for(let i=weeks.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[weeks[i],weeks[j]]=[weeks[j],weeks[i]]}let week=weeks.find(w=>planned[p.id].length<5&&!planned[p.id].some(v=>v.week===w)&&visitFits(t,weekly[w]||0));if(week===undefined)continue;planned[p.id].push({school:s.id,week});schedule.push({school:s.id,person:p.id,week});weekly[week]=(weekly[week]||0)+1}}

 schedule.sort((a,b)=>a.week-b.week||rng()-.5);let decided={},byPerson={};
 function decide(id){let candidates=byPerson[id]||[];if(!candidates.length){decided[id]='outside';return}let p=byId[id],outside=(p.ranking2028<=50?25000:50000)+rng()*30000,choices=[{school:'outside',score:-outside/7000+rng()}];for(const o of candidates)choices.push({school:o.school,score:-(o.cost-o.amount)/7000+(40-(rankSchool[teams[o.school].name]||30))/60+(rng()-.5)*1.4});choices.sort((a,b)=>b.score-a.score);let win=choices[0].school;decided[id]=win;for(const o of candidates){let t=teams[o.school];if(o.school===win){t.commitments.push({...o,name:p.name,rank:p.ranking2028,knownMarks:Object.keys(p.known).length>0});fill(t.gaps,p.known)}else{t.pool+=o.amount;for(let y=2028;y<=2031;y++)t.years[y]+=o.amount}}}
 for(let i=0;i<schedule.length;i++){let v=schedule[i],p=byId[v.person],t=teams[v.school];if(decided[p.id])continue;if(t.remaining26<1500){t.blocked++;continue}let count=t.visits.filter(x=>x.week===v.week).length;if(!visitFits(t,count)){t.blocked++;continue}t.remaining26-=1500;t.visits.push({person:p.id,name:p.name,week:v.week,date:new Date(Date.UTC(2026,8,5+7*v.week)).toISOString().slice(0,10)});let f=match(t.gaps,p.known),has=Object.keys(p.known).length>0,desired=p.ranking2028<=25?1:p.ranking2028<=50?.75:p.ranking2028<=100?.5:p.ranking2028<=200?.25:0;
 let costInfo=data.schoolCosts?.[t.name]||{},cost=p.locationState&&p.locationState===costInfo.state?costInfo.resident:costInfo.nonresident;cost=cost||70000;let available=t.remaining27<0?0:Math.max(0,Math.min(t.pool,...Object.values(t.years)));let q=(!has||!f)?0:Math.max(...[0,.25,.5,.75,1].filter(x=>x<=desired&&x*cost<=available));if(p.ranking2028<=25&&q<.75){t.blocked++;continue}if(p.ranking2028<=50&&q<.5){t.blocked++;continue}let amount=q*cost;t.pool-=amount;for(let y=2028;y<=2031;y++)t.years[y]-=amount;let offer={school:v.school,person:p.id,percent:q*100,amount,cost,date:new Date(Date.UTC(2026,8,5+7*v.week)).toISOString().slice(0,10)};t.offers.push(offer);(byPerson[p.id]??=[]).push(offer);let future=schedule.slice(i+1).some(x=>x.person===p.id);if(!future||(q===1&&rng()<.1))decide(p.id);
 }
 for(const id of Object.keys(byPerson))if(!decided[id])decide(id);
 return {seed:Number(options.seed)||1,budget,mode,teams,decided,candidateCount:people.length,knownCount:people.filter(p=>Object.keys(p.known).length).length};
}
root.RecruitAI={run};if(typeof module!=='undefined')module.exports=root.RecruitAI;
})(typeof window==='undefined'?globalThis:window);
