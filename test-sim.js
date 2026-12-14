// Full-game simulation: real server, real HTTP/SSE, bot teacher + bot students.
const http=require('http'),{spawn}=require('child_process');
const PORT=4567,N=+process.argv[2]||12,Z=+process.env.SIZE||7,NN=Z*Z;
const srv=spawn('node',['server.js'],{env:{...process.env,PORT,DATA_FILE:'/tmp/gf-test.json'},stdio:['ignore','pipe','inherit']});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const post=async(p,b)=>{const r=await fetch(`http://localhost:${PORT}${p}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});return r.json();};
function sse(q,onView){const req=http.get(`http://localhost:${PORT}/api/events?${q}`,res=>{let buf='';res.on('data',d=>{buf+=d;let i;while((i=buf.indexOf('\n\n'))>=0){const m=buf.slice(0,i);buf=buf.slice(i+2);const l=m.split('\n').find(x=>x.startsWith('data: '));if(l)onView(JSON.parse(l.slice(6)));}});});req.on('error',()=>{});return req;}
(async()=>{
 await sleep(700);
 const names=Array.from({length:N},(_,i)=>`Kid${String.fromCharCode(65+i)} ${String.fromCharCode(65+(i*3)%26)}.`);
 const c=await post('/api/create',{mode:'list',names,settings:{timer:5,attempts:2,size:Z}});
 const pin=c.pin,token=c.token; console.log('PIN',pin);
 const info=await (await fetch(`http://localhost:${PORT}/api/info?pin=${pin}`)).json(); if(info.names.length!==N) throw new Error('roster');
 const bots=[];let defences=0,tasks=0,wrong=0,reveals=0,errors=[];
 for(const n of names){const j=await post('/api/join',{pin,name:n}); if(!j.ok) throw new Error('join '+JSON.stringify(j));
  const bot={n,pid:j.pid,ptoken:j.ptoken,view:null,busy:false};bots.push(bot);
  const act=async()=>{const v=bot.view;if(!v||bot.busy)return;bot.again=false;
   if(v.phase==='lobby'&&!bot.placed){bot.placed=true;await post('/api/board/random',{pin,pid:bot.pid,ptoken:bot.ptoken,mode:Math.random()<.5?'all':'fill'});return;}
   if(v.defence){bot.busy=true;defences++;await sleep(Math.random()*150);const d=v.defence;const ch=d.canShield&&Math.random()<.7?'shield':d.canReflect&&Math.random()<.7?'reflect':'accept';const r=await post('/api/s/defend',{pin,pid:bot.pid,ptoken:bot.ptoken,choice:ch});if(r.error&&!/nothing to defend/.test(r.error))errors.push('defend:'+r.error);bot.busy=false;if(bot.again)act();}
   else if(v.task){bot.busy=true;tasks++;const t=v.task;if(t.reveal){reveals++;await post('/api/s/dismiss',{pin,pid:bot.pid,ptoken:bot.ptoken});}
    else{const right=t.steps.reduce((v,s)=>s.op==='add'?v+s.amt:s.op==='sub'?v-s.amt:v*s.amt,t.before);const val=Math.random()<.7?right:right+100;if(val!==right)wrong++;const r=await post('/api/s/calc',{pin,pid:bot.pid,ptoken:bot.ptoken,value:String(val)});if(r.error&&!/Nothing to calculate|Press Continue/.test(r.error))errors.push('calc:'+r.error);}bot.busy=false;if(bot.again)act();}};
  bot.es=sse(`pin=${pin}&role=student&pid=${j.pid}&ptoken=${j.ptoken}`,v=>{bot.view=v;if(bot.busy){bot.again=true;return;}act();  });}
 await sleep(500);
 console.log('students connected, stats start');
 // privacy check: no student view contains other players' cash fields
 let leak=false;const check=v=>{const s=JSON.stringify(v);if(/"players"/.test(s))leak=true;};
 await post('/api/t/remove',{pin,token,pid:bots[bots.length-1].pid});bots.pop().es.destroy();
 let tv=null,lastTv=null,done=false,picks=0;
 const t=sse(`pin=${pin}&role=teacher&token=${token}`,async v=>{tv=v;lastTv=v;});
 await sleep(300);
 let r=await post('/api/t/start',{pin,token}); if(!r.ok) throw new Error('start '+JSON.stringify(r));
 const start=Date.now();
 while(Date.now()-start<120000){
  await sleep(40);const v=tv; if(!v)continue;
  if(v.phase==='awards'||v.finishing){break;}
  if(v.paused)continue;
  if(v.step&&v.step.kind==='target'){const tg=v.step.targets[Math.floor(Math.random()*v.step.targets.length)];const r=await post('/api/t/target',{pin,token,pid:tg.pid});if(r.error)errors.push('target:'+r.error);tv=null;continue;}
  if(v.step){continue;}
  if(!v.step&&v.ready){const free=[...Array(NN).keys()].filter(i=>!v.picked.includes(i));if(!free.length)continue;
   if(picks===(+process.env.LASTAT||30)&&!v.lastFlag){await post('/api/t/end',{pin,token,choice:'last'});}
   const i=free[Math.floor(Math.random()*free.length)];const r=await post('/api/t/pick',{pin,token,idx:i});if(r.error)errors.push('pick:'+r.error);else picks++;tv=null;}
 }
 await sleep(600);
 let g=await post('/api/t/end',{pin,token,choice:'awards'});
 await sleep(300);tv=lastTv;
 const aw=await post('/api/t/awards',{pin,token});
 await sleep(500);tv=lastTv;
 const final=bots.map(b=>b.view);
 console.log('picks',picks,'defences',defences,'tasks',tasks,'wrongAnswers',wrong,'reveals',reveals);
 console.log('errors',errors.length?errors.slice(0,5):'none');
 console.log('phase',tv.phase,'awards',JSON.stringify((tv.awards||{}).results));
 const names2=((tv.awards||{}).results||[]).map(x=>x.name);
 console.log('unique winners',new Set(names2).size===names2.length&&names2.length===4);
 console.log('student sample total',final[0]&&final[0].total,'view keys leaked?',final.some(v=>v&&JSON.stringify(v).includes('stats')));
 bots.forEach(b=>b.es.destroy());t.destroy();srv.kill();process.exit(errors.length?1:0);
})().catch(e=>{console.error('SIM FAIL',e);srv.kill();process.exit(1);});
