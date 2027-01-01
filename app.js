'use strict';
const app=document.getElementById('app'),nav=document.getElementById('nav');
const empty=()=>({days:{},weights:{},eyes:[],banner:'',pin:''});
let D=empty(),db,view='start',sel=today(),month=today().slice(0,7),unlocked=false,installEvt=null,hiddenAt=0,q='';

function today(){const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);}
const nice=k=>new Date(k+'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isImg=v=>typeof v==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v);
const $=id=>document.getElementById(id);

function openDB(){return new Promise((ok,no)=>{const r=indexedDB.open('recohealth',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});}
function load(){return new Promise((ok,no)=>{const r=db.transaction('kv').objectStore('kv').get('data');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});}
function save(){return new Promise(ok=>{const t=db.transaction('kv','readwrite');t.objectStore('kv').put(D,'data');t.oncomplete=()=>ok(true);t.onerror=t.onabort=()=>{alert('Could not save. Check your phone storage.');ok(false);};});}
async function hash(p){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('recohealth:'+p));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
function shrink(file){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),i=new Image();i.onload=()=>{const k=Math.min(1,1280/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.82));};i.onerror=()=>{URL.revokeObjectURL(u);no();alert('Could not open this photo.');};i.src=u;});}

const ICON={home:'M3 11l9-8 9 8M6 10v10h12V10',diary:'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',weight:'M5 5h14v14H5zM9 10a4 4 0 016 0M12 10l1.5-2',eyes:'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM9.5 12a2.5 2.5 0 105 0a2.5 2.5 0 10-5 0',admin:'M4 7h10M18 7h2M4 17h2M10 17h10M14 7a2 2 0 104 0a2 2 0 10-4 0M6 17a2 2 0 104 0a2 2 0 10-4 0'};
const icon=(n,s=24)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="display:block;margin:0 auto 4px"><path d="${ICON[n]}"/></svg>`;
const HEART=`<svg viewBox="0 0 200 180" width="130" aria-hidden="true" style="flex:none"><defs><radialGradient id="h" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#7fc4f5"/></radialGradient></defs><path d="M100 150C40 112 22 84 22 58C22 34 40 18 63 18C80 18 93 28 100 42C107 28 120 18 137 18C160 18 178 34 178 58C178 84 160 112 100 150Z" fill="url(#h)"/><polyline points="6,88 60,88 72,62 88,116 102,74 112,88 194,88" fill="none" stroke="#3fc4d6" stroke-width="4"/><path d="M134 78l30 11v26c0 20-14 32-30 39-16-7-30-19-30-39V89z" fill="#2f9fd0" stroke="#fff" stroke-width="4"/><path d="M128 100h12v10h10v12h-10v10h-12v-10h-10v-12h10z" fill="#fff"/></svg>`;

const grid=[20,50,80,110,140].map(y=>`<path d="M0 ${y}H320" stroke="#4a8dff" stroke-opacity=".25"/>`).join('');
function neonLine(pts,color){const p=pts.map(a=>a.join(',')).join(' '),d=pts.map(a=>`M${a[0]} ${a[1]}h0`).join('');
 return `<polyline points="${p}" fill="none" stroke="${color}" stroke-width="9" stroke-opacity=".25" stroke-linejoin="round"/><polyline points="${p}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round"/><path d="${d}" stroke="${color}" stroke-width="12" stroke-opacity=".35" stroke-linecap="round"/><path d="${d}" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`;}

function monthCard(){
 const keys=Object.keys(D.days).filter(k=>k.startsWith(today().slice(0,7))&&D.days[k].s).sort();
 const g=keys.filter(k=>D.days[k].s==='g').length,b=keys.length-g;
 if(!keys.length)return `<div class="neon"><h2>This month</h2><div class="muted">Your graph will appear here after your first diary entry.</div></div>`;
 const pct=Math.round(g*100/keys.length),max=Math.max(g,b,1);
 const series=s=>{let n=0;return keys.map(k=>{if(D.days[k].s===s)n++;return [10+(+k.slice(8)-1)*10,138-Math.round(n*115/max)];});};
 return `<div class="neon"><div class="row"><div><h2>This month</h2>${pct}% good days</div><div role="img" aria-label="Pie chart: ${pct}% good days" style="flex:none;width:58px;height:58px;border-radius:50%;background:conic-gradient(#22e6ff ${pct}%,#ff7a6b 0)"></div></div>
 <svg viewBox="0 0 320 150" role="img" aria-label="${g} good days, ${b} problem days">${grid}${neonLine(series('g'),'#22e6ff')}${neonLine(series('b'),'#ff7a6b')}</svg>
 <div class="muted"><span style="color:#22e6ff">● Good: ${g}</span> &nbsp; <span style="color:#ff9d92">● Problem: ${b}</span></div></div>`;
}

const V={
 start:()=>`<div style="text-align:center;padding-top:6vh"><div class="card" style="background:rgba(255,255,255,.12);border-color:rgba(255,255,255,.35);padding:28px 20px">
  <h1 style="font-size:38px">Reco<span style="color:#8fe3ee">Health</span></h1><p>Healthy Life, Happy You</p>
  <img src="icon-512.png" alt="RecoHealth logo" style="width:170px;border-radius:34px;margin:10px 0 24px"><button class="main wide" data-go="home">Get Started →</button></div></div>`,
 lock:()=>`<div class="card" style="margin-top:18vh;text-align:center"><img src="icon-192.png" alt="" width="84" style="border-radius:18px"><h1>Enter PIN</h1>
  <form id="unlock"><input id="pin" type="password" inputmode="numeric" autocomplete="off" aria-label="PIN" maxlength="8"><button class="main wide">Unlock</button></form></div>`,
 home:()=>`<div class="row" style="justify-content:flex-end"><button data-go="admin" aria-label="Admin settings" style="flex:none;width:46px;padding:0;margin-left:auto">${icon('admin',22)}</button></div>
  <div style="text-align:center;margin-bottom:14px"><img src="icon-192.png" alt="" width="72" style="border-radius:16px"><div style="font-size:28px;font-weight:700">Reco<span style="color:#0b6e87">Health</span></div>Assalamualaikum Shabbir</div>
  <div class="card row hero"${isImg(D.banner)?` style="background:linear-gradient(90deg,rgba(255,255,255,.92) 0,rgba(255,255,255,.7) 48%,rgba(255,255,255,0) 75%),url(${D.banner}) center/cover"`:''}><div><div style="font-size:21px;font-weight:700">Healthy Body<br><span style="color:#0b6e87">Happy Life</span></div><p style="font-size:13px">How are you today?</p><button class="main" data-go="diary">Add Entry</button></div>${isImg(D.banner)?'<div></div>':HEART}</div>
  <div class="g3" style="margin-bottom:14px">${[['diary','Calendar'],['weight','Weight'],['eyes','Eyesight']].map(([v,l])=>`<button class="tile" data-go="${v}">${icon(v,30)}${l}</button>`).join('')}</div>${monthCard()}`,
 diary:()=>{const [y,m]=month.split('-').map(Number),first=new Date(y,m-1,1).getDay(),n=new Date(y,m,0).getDate();
  let cells='<span></span>'.repeat(first);
  for(let i=1;i<=n;i++){const k=month+'-'+String(i).padStart(2,'0'),s=D.days[k]?.s||'';cells+=`<button class="${s==='g'||s==='b'?s:''} ${k===sel?'sel':''}" data-day="${k}" aria-label="${nice(k)} ${s==='g'?'good':s==='b'?'problem':''}">${i}${s==='b'?'!':''}</button>`;}
  const e=D.days[sel]||{};
  return `<h1>My Diary</h1><div class="card" style="padding:12px"><div class="row"><button data-month="-1" aria-label="Previous month" style="flex:none">‹</button><h2 style="text-align:center;margin:0">${new Date(y,m-1).toLocaleDateString('en-IN',{month:'long',year:'numeric'})}</h2><button data-month="1" aria-label="Next month" style="flex:none">›</button></div>
  <div class="cal muted" style="margin:10px 0 4px">${['Su','Mo','Tu','We','Th','Fr','Sa'].map(d=>`<span>${d}</span>`).join('')}</div><div class="cal">${cells}</div></div>
  <div class="card"><h2>How was ${nice(sel)}?</h2><div class="row" style="margin-bottom:10px"><button class="${e.s==='g'?'on-g':''}" data-mark="g">Good day</button><button class="${e.s==='b'?'on-b':''}" data-mark="b">Had a problem</button></div>
  <label for="note">What happened?</label><textarea id="note" rows="3" placeholder="Write here...">${esc(e.note)}</textarea><div class="muted">Saves automatically as you type.</div>
  ${e.s||e.note?'<button data-clear style="margin-top:8px">Delete this entry</button>':''}</div>
  <div class="card"><label for="search">Search past entries</label><input id="search" type="search" value="${esc(q)}" placeholder="e.g. headache"><div id="results">${results()}</div></div>`;},
 weight:()=>{const keys=Object.keys(D.weights).sort(),last=keys.slice(-8);let chart='';
  if(last.length){const v=last.map(k=>+D.weights[k]),lo=Math.min(...v),hi=Math.max(...v),step=last.length>1?280/(last.length-1):0;
   const pts=v.map((w,i)=>[last.length>1?20+i*step:160,hi===lo?75:125-Math.round((w-lo)*100/(hi-lo))]);
   chart=`<div class="neon">${nice(last[0])} to ${nice(last[last.length-1])}<svg viewBox="0 0 320 150" role="img" aria-label="Weight graph: ${v.join(', ')} kg">${grid}${neonLine(pts,'#22e6ff')}</svg><div class="muted">Lowest ${lo} kg · Highest ${hi} kg</div></div>`;}
  return `<h1>Weight</h1>${keys.length?`<div class="card"><span class="muted">Current</span><div style="font-size:42px;font-weight:700">${+D.weights[keys[keys.length-1]]} kg</div></div>`:''}${chart}
  <form class="card" id="wform"><label for="wd">Date</label><input id="wd" type="date" value="${today()}" max="${today()}" required><label for="kg">Weight (kg)</label><input id="kg" type="number" step="0.1" min="1" max="400" inputmode="decimal" required><button class="main wide">Save</button></form>
  ${keys.length?`<div class="card">${keys.slice().reverse().map(k=>`<div class="row" style="margin-bottom:6px"><span>${nice(k)}: <b>${+D.weights[k]} kg</b></span><button data-delw="${esc(k)}" style="flex:none">Delete</button></div>`).join('')}</div>`:''}`;},
 eyes:()=>{const f=(id,l)=>`<div><label for="${id}">${l}</label><input id="${id}" inputmode="text" autocomplete="off"></div>`;
  return `<h1>Eyesight</h1><form class="card" id="eform"><label for="ed">Date</label><input id="ed" type="date" value="${today()}" max="${today()}" required>
  <h2>Right eye</h2><div class="g3">${f('rs','SPH')}${f('rc','CYL')}${f('ra','AXIS')}</div><h2>Left eye</h2><div class="g3">${f('ls','SPH')}${f('lc','CYL')}${f('la','AXIS')}</div>
  <label for="doc">Doctor's note</label><textarea id="doc" rows="3"></textarea><label for="pic">Prescription photo</label><input id="pic" type="file" accept="image/*"><button class="main wide">Save</button></form>
  ${D.eyes.map((e,i)=>({e,i})).sort((a,b)=>String(b.e.date).localeCompare(a.e.date)).map(({e,i})=>`<div class="card"><h2>${nice(e.date)}</h2>${['r','l'].map(s=>`<div>${s==='r'?'Right':'Left'}: SPH ${esc(e[s]?.[0])||'-'}, CYL ${esc(e[s]?.[1])||'-'}, AXIS ${esc(e[s]?.[2])||'-'}</div>`).join('')}<p>${esc(e.note)}</p>${isImg(e.photo)?`<img class="full" src="${e.photo}" alt="Prescription">`:''}<button data-dele="${i}">Delete</button></div>`).join('')}`;},
 admin:()=>`<h1>Admin</h1><div class="card"><h2>Home banner</h2>${isImg(D.banner)?`<img class="full banner" src="${D.banner}" alt="Banner"><button class="wide" data-nobanner>Remove banner</button>`:''}<label class="file">Change banner photo<input id="banner" type="file" accept="image/*"></label></div>
  <form class="card" id="pform"><h2>PIN lock</h2><label for="np">${D.pin?'New PIN':'Create PIN'} (4 to 8 digits)</label><input id="np" type="password" inputmode="numeric" pattern="[0-9]{4,8}" maxlength="8" required><button class="main wide">Save PIN</button>${D.pin?'<button type="button" class="wide" data-nopin style="margin-top:8px">Remove PIN</button>':''}<p class="muted">If you forget the PIN you cannot open the app, so remember it.</p></form>
  <div class="card"><h2>Backup</h2><button class="main wide" data-backup>Download backup</button><label class="file">Restore from backup<input id="restore" type="file" accept=".json,application/json"></label><p class="muted">The backup file is not protected by your PIN. Do not share it.</p></div>
  <div class="card"><h2>App install</h2>${matchMedia('(display-mode: standalone)').matches?'The app is installed.':installEvt?'<button class="main wide" data-install>Install app</button>':'In the Chrome ⋮ menu, tap "Add to Home screen", then choose "Install" (not "Create shortcut").'}</div>`
};

function results(){const t=q.trim().toLowerCase();if(!t)return '';const hit=Object.keys(D.days).filter(k=>String(D.days[k].note||'').toLowerCase().includes(t)).sort().reverse();
 return hit.length?hit.map(k=>`<button class="wide" data-jump="${esc(k)}" style="margin-bottom:6px;text-align:left;padding:8px 16px">${nice(k)}: ${esc(D.days[k].note)}</button>`).join(''):'No entries found.';}

function render(){
 const v=D.pin&&!unlocked&&view!=='start'?'lock':view;
 document.body.classList.toggle('dark',v==='start');
 app.innerHTML=V[v]()+(v==='start'||v==='lock'?'<div class="made">Made by Shabbir</div>':'');
 nav.hidden=v==='start'||v==='lock';
 nav.innerHTML=`<div class="row">${[['home','Home'],['diary','Diary'],['weight','Weight'],['eyes','Eyes']].map(([k,l])=>`<button data-go="${k}" class="${k===v?'on':''}">${icon(k,22)}${l}</button>`).join('')}</div>Made by Shabbir`;
}
function go(v){view=v;render();scrollTo(0,0);}

document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;const x=b.dataset;
 if(x.go)go(x.go);
 else if(x.day){sel=x.day;render();}
 else if(x.jump){sel=x.jump;month=sel.slice(0,7);render();scrollTo(0,0);}
 else if(x.month){const [y,m]=month.split('-').map(Number),d=new Date(y,m-1+ +x.month,1);month=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');sel=month+'-01';render();}
 else if(x.mark){D.days[sel]={...D.days[sel],s:x.mark};await save();render();}
 else if('clear'in x){if(confirm('Delete this entry?')){delete D.days[sel];await save();render();}}
 else if(x.delw){if(confirm('Delete this weight?')){delete D.weights[x.delw];await save();render();}}
 else if(x.dele){if(confirm('Delete this record?')){D.eyes.splice(+x.dele,1);await save();render();}}
 else if('nobanner'in x){D.banner='';await save();render();}
 else if('nopin'in x){if(confirm('Turn off PIN lock?')){D.pin='';await save();render();}}
 else if('backup'in x){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'RecoHealth',...D,pin:''})],{type:'application/json'}));a.download='recohealth-backup-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
 else if('install'in x&&installEvt){installEvt.prompt();await installEvt.userChoice;installEvt=null;render();}
});
document.addEventListener('input',e=>{
 if(e.target.id==='note'){D.days[sel]={...D.days[sel],note:e.target.value};save();}
 if(e.target.id==='search'){q=e.target.value;$('results').innerHTML=results();}
});
document.addEventListener('change',async e=>{
 const t=e.target,f=t.files&&t.files[0];if(!f)return;
 if(t.id==='banner'){D.banner=await shrink(f);await save();render();}
 if(t.id==='restore'){try{const j=JSON.parse(await f.text());if(j.app!=='RecoHealth'||!j.days||!j.weights||!Array.isArray(j.eyes))throw 0;
   const ok=k=>/^\d{4}-\d{2}-\d{2}$/.test(k);
   if(!confirm('Your current data will be replaced by the backup. Continue?'))return;
   D={days:Object.fromEntries(Object.entries(j.days).filter(([k,v])=>ok(k)&&v)),weights:Object.fromEntries(Object.entries(j.weights).filter(([k,v])=>ok(k)&&isFinite(v))),eyes:j.eyes.filter(x=>x&&ok(x.date)),banner:isImg(j.banner)?j.banner:'',pin:D.pin};
   await save();alert('Data restored.');render();}catch{alert('This is not a RecoHealth backup file.');}}
});
document.addEventListener('submit',async e=>{
 e.preventDefault();const id=e.target.id;
 if(id==='unlock'){if(await hash($('pin').value)===D.pin){unlocked=true;render();}else{$('pin').value='';alert('Wrong PIN');}}
 if(id==='wform'){D.weights[$('wd').value]=+$('kg').value;if(await save())render();}
 if(id==='eform'){const v=i=>$(i).value.trim(),file=$('pic').files[0];
  D.eyes.push({date:v('ed'),r:[v('rs'),v('rc'),v('ra')],l:[v('ls'),v('lc'),v('la')],note:v('doc'),photo:file?await shrink(file):''});if(await save())render();}
 if(id==='pform'){D.pin=await hash($('np').value);unlocked=true;await save();alert('PIN saved.');render();}
});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(view==='admin')render();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=Date.now();else if(D.pin&&unlocked&&Date.now()-hiddenAt>60000){unlocked=false;render();}});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
(async()=>{try{db=await openDB();D={...empty(),...await load()};navigator.storage?.persist?.();render();}catch{app.textContent='Could not open app storage. Turn off private mode and reopen.';}})();
