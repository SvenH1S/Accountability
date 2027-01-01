import{initializeApp}from'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import{getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,deleteUser,updatePassword,reauthenticateWithCredential,EmailAuthProvider}from'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import{getFirestore,initializeFirestore,persistentLocalCache,collection,doc,onSnapshot,setDoc,updateDoc,deleteDoc,getDoc,getDocs,arrayUnion,arrayRemove,deleteField,query,where,writeBatch}from'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import{getMessaging,getToken,onMessage,isSupported}from'https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging.js';
{
/* ---------- helpers ---------- */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KIND={month:{label:'Monatsziel',col:'var(--em)'},big:{label:'Großes Ziel',col:'var(--ice)'},small:{label:'Kleines Ziel',col:'var(--sand)'}};
const DEF_AMT={month:200,big:100,small:50};
const MODES={split:'Aufteilen auf alle anderen',each:'Jeder andere bekommt den vollen Betrag',pot:'Gemeinsamer Gruppentopf'};
const A=self.I18N_ARR||{days:['Mo','Di','Mi','Do','Fr','Sa','So'],wd:['So','Mo','Di','Mi','Do','Fr','Sa'],mon:['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember']};
const T=s=>(self.tr?self.tr(s):s);
const DAYS=A.days;
const MON=A.mon;
const pad=n=>String(n).padStart(2,'0');
const ds=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>ds(new Date());
const pd=s=>{const[y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d||1)};
const dm=s=>{const d=pd(s);return pad(d.getDate())+'.'+pad(d.getMonth()+1)+'.'};
const addDays=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ds(d)};
const wday=()=>(new Date().getDay()+6)%7;
const monthName=m=>m?MON[Number(m.split('-')[1])-1]:'';
const rid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36);
const code6=()=>Array.from({length:6},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*32)]).join('');
const eur=n=>(Math.round(n*100)/100).toLocaleString('de-DE',{maximumFractionDigits:2})+' €';

/* ---------- state ---------- */
let me=null,authState='loading',ready=false;
const S={approved:null,profile:null,profileLoaded:false,groups:{},groupsLoaded:false,weeks:[],weeksLoaded:false,myGoals:[],todos:[],names:{},
 g:{gid:null,goals:[],debts:[],closed:{},loaded:{}}};
const ui={gid:'me',tab:'woche',weekId:null,view:null};
const unsubs=[],gUnsubs=[],WP={};const pending={gid:null,invite:false};

function toast(t){const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',2800)}
async function run(f,msg='Speichern fehlgeschlagen'){try{return await f()}catch(e){console.error(e);toast(msg)}}

const isAdmin=()=>!!me&&me===self.ADMIN_UID;
const grp=()=>ui.gid!=='me'&&ui.gid!=='todo'?S.groups[ui.gid]||null:null;
const amounts=g=>({...DEF_AMT,...(g?.amounts||{})});
const nameOf=uid=>{if(uid==='pot')return 'Gruppentopf';if(uid===me)return S.profile?.name||'Ich';
 const g=grp();return g?.names?.[uid]||Object.values(S.groups).map(x=>x.names?.[uid]).find(Boolean)||'Ehemaliges Mitglied'};
const UDOM='@accountability.local';
const uname=v=>String(v||'').trim().toLowerCase();
const validU=u=>/^[a-z0-9._-]{3,30}$/.test(u);
/* --- Wiederherstellungscode: Passwort wird mit dem Code verschlüsselt gespeichert --- */
const RC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const genCode=()=>{const a=new Uint8Array(16);crypto.getRandomValues(a);return [...a].map(b=>RC[b%32]).join('').match(/.{4}/g).join('-')};
const normCode=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u)));
const ub64=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0));
async function kdf(secret,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:210000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function seal(secret,text){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await kdf(secret,salt),new TextEncoder().encode(text));return{s:b64(salt),iv:b64(iv),ct:b64(ct)}}
async function unseal(secret,o){const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:ub64(o.iv)},await kdf(secret,ub64(o.s)),ub64(o.ct));return new TextDecoder().decode(pt)}
const myUser=()=>(auth.currentUser?.email||'').replace(UDOM,'');
async function setupRecovery(pw,code){
 code=code||genCode();const n=normCode(code),uid=auth.currentUser.uid;
 await setDoc(doc(fs,'recovery',myUser()),await seal(n,pw));
 await setDoc(doc(fs,'users',uid),{rk:await seal(pw,n)},{merge:true});
 return code;
}
const tempPw=()=>{const a=new Uint8Array(10);crypto.getRandomValues(a);return [...a].map(b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join('')};
const weeksSorted=()=>[...S.weeks].sort((a,b)=>a.start<b.start?-1:a.start>b.start?1:0);
function curWeek(){
 const ws=weeksSorted();if(!ws.length)return null;
 let w=ws.find(x=>x.id===ui.weekId);if(w)return w;
 const t=today();w=[...ws].reverse().find(x=>x.start<=t&&t<=x.end)||ws[ws.length-1];
 ui.weekId=w.id;return w;
}
const inWeek=(g,w,kind)=>g.kind===kind&&(kind==='month'?g.month===w.month:g.weekId===w.id);
const sortG=a=>a.sort((x,y)=>(x.order||0)-(y.order||0));
const myGoalsFor=(w,kind)=>sortG(S.myGoals.filter(g=>inWeek(g,w,kind)));
const groupGoalsFor=(uid,w,kind)=>sortG(S.g.goals.filter(g=>g.owner===uid&&inWeek(g,w,kind)));
const done=g=>(g.ticks||[]).length>=(g.target||1);
const isLast=w=>Number(w.idx)>=Number(w.of);
function evalMember(uid,w){
 const r={};
 for(const k of ['big','small','month']){
  if(k==='month'&&!isLast(w)){r[k]=null;continue}
  const gs=groupGoalsFor(uid,w,k);r[k]=gs.length?gs.every(done):null;
 }
 return r;
}

/* ---------- render ---------- */
function render(){
 if(!ready)return;
 const app=$('#app');
 const inApp=authState==='in'&&S.profile?.name&&(isAdmin()||S.approved);
 document.body.classList.toggle('out',!inApp);
 if(authState==='loading'){app.innerHTML='<p class="empty">Lade …</p>';return}
 if(authState==='out'){renderAuth();return}
 if(!S.profileLoaded){app.innerHTML='<p class="empty">Lade …</p>';return}
 if(!S.profile?.name){renderName();return}
 if(!isAdmin()&&S.approved===null){app.innerHTML='<p class="empty">Lade …</p>';return}
 if(!isAdmin()&&!S.approved){renderWait();return}
 if(ui.gid!=='me'&&ui.gid!=='todo'&&!S.groups[ui.gid]&&S.groupsLoaded&&ui.gid!==pending.gid)ui.gid='me';
 renderGroupBar();
 const g=grp();
 $('#tabs').style.display=g?'':'none';
 document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-current',b.dataset.tab===ui.tab?'page':'false'));
 if(ui.gid==='todo'){app.innerHTML=todoView();return}
 if(!S.weeksLoaded){app.innerHTML='<p class="empty">Lade …</p>';return}
 if(!g){app.innerHTML=meView();return}
 if(!['goals','debts','closed'].every(k=>S.g.loaded[k])){app.innerHTML='<p class="empty">Lade Gruppe …</p>';return}
 app.innerHTML=ui.tab==='konto'?konto(g):ui.tab==='verlauf'?verlauf(g):groupWeek(g);
}
function renderGroupBar(){
 const gs=Object.values(S.groups).sort((a,b)=>(a.name||'').localeCompare(b.name||''));
 const open=S.todos.filter(t=>!t.done&&t.due&&t.due<=today()).length;
 $('#gbar').innerHTML=`<button data-gid="me" aria-pressed="${ui.gid==='me'}">Meine Ziele</button><button data-gid="todo" aria-pressed="${ui.gid==='todo'}">To-dos${open?` <span class="badge">${open}</span>`:''}</button>`+
  gs.map(g=>`<button data-gid="${esc(g.id)}" aria-pressed="${ui.gid===g.id}" data-u>${esc(g.name)}</button>`).join('')+
  `<button data-act="groups" aria-label="Gruppen verwalten">+ Gruppe</button>`;
}

/* --- week header --- */
function weekHead(w){
 const ws=weeksSorted(),i=ws.findIndex(x=>x.id===w.id);
 return `<div class="meta"><button class="arr" data-wk="-1" ${i<=0?'disabled':''} aria-label="Vorherige Woche">‹</button>
 <button class="mid" data-act="editweek"><div class="kw">KW ${esc(w.kw)}</div><div class="dates">${dm(w.start)} – ${dm(w.end)} · Woche ${esc(w.idx)}/${esc(w.of)}</div></button>
 <button class="arr" data-wk="1" ${i>=ws.length-1?'disabled':''} aria-label="Nächste Woche">›</button></div>`;
}
function tickBtns(g,can,col){
 const n=Math.max(1,Math.min(14,g.target||1)),t=(g.ticks||[]).length;
 let h='';for(let i=0;i<n;i++)h+=`<button class="tk${i<t?' on':''}" style="color:${col}" data-g="${esc(g.id)}" data-i="${i}" ${can?'':'disabled'} aria-label="${esc(g.text)} ${i+1} von ${n}${i<t?', erledigt':''}"></button>`;
 return h;
}
function goalRows(gs,can,col,showGroups){
 return gs.map(g=>{
  const chips=showGroups?(g.groups||[]).map(x=>S.groups[x]?`<span class="gch" data-u>${esc(S.groups[x].name)}</span>`:'').join(''):'';
  return `<div class="row${done(g)?' ok':''}">
  <button class="t" ${can?`data-edit="${esc(g.id)}"`:'disabled'}><b data-u>${esc(g.text)}</b>${g.sub?`<small data-u>${esc(g.sub)}</small>`:''}${(g.remind||[]).length?`<small>Erinnerung: ${(g.remind.length===7?'täglich':g.remind.map(d=>DAYS[d]).join(', '))}</small>`:''}${showGroups?`<span class="gchs">${chips||'<span class="gch none">nur für mich</span>'}</span>`:''}</button>
  <div class="ticks">${tickBtns(g,can,col)}</div></div>`}).join('');
}
function card(kind,gs,can,w,opt){
 const K=KIND[kind];
 let st='';
 if(opt.res===true)st=`<span class="st" style="color:var(--ok)">✓ erfüllt</span>`;
 else if(opt.res===false)st=`<span class="st" style="color:var(--bad)">✗ nicht erfüllt</span>`;
 else if(gs.length&&gs.every(done))st=`<span class="st" style="color:var(--ok)">✓ alles erledigt</span>`;
 if(!gs.length&&!can)return '';
 const amt=opt.amt!=null?`<span class="amt" style="color:${K.col}">${opt.amt?esc(opt.amt)+' €':'0 €'}</span>`:'';
 return `<section class="card ${kind}"><div class="ch"><span class="lab" style="color:${K.col}">${K.label}${kind==='month'?' '+esc(monthName(w.month)):''}</span>${st}${amt}</div>
 ${goalRows(gs,can,K.col,opt.showGroups)||'<p class="sub" style="margin:4px 0">Noch nichts eingetragen.</p>'}
 ${can?`<button class="add" data-new="${kind}">+ ${kind==='month'?'Monatsziel':'Ziel'} hinzufügen</button>`:''}</section>`;
}
function todayBox(w){
 const t=today(),d=wday();
 const due=t<w.start||t>w.end?[]:S.myGoals.filter(g=>(g.weekId===w.id||(g.kind==='month'&&g.month===w.month))&&(g.remind||[]).includes(d)&&!done(g)).map(g=>g.text);
 const tds=S.todos.filter(x=>!x.done&&x.due&&x.due<=t).map(x=>x.text+(x.due<t?' (überfällig)':''));
 const all=[...due,...tds];
 return all.length?`<div class="today"><h2>Heute dran · ${DAYS[d]}</h2><ul>${all.map(x=>`<li data-u>${esc(x)}</li>`).join('')}</ul></div>`:'';
}
function meView(){
 const w=curWeek();
 if(!w)return `<div class="empty">Noch keine Woche angelegt.<div class="acts"><button class="btn pri" data-act="newweek">Erste Woche anlegen</button></div></div>`+noGroupsHint();
 let h=(S.profile&&!S.profile.rk?`<div class="banner"><span>Sichere dein Konto: Erstelle einen Wiederherstellungscode für den Fall, dass du dein Passwort vergisst.</span><button class="btn sm pri" data-act="rcsheet">Erstellen</button></div>`:'')+weekHead(w)+todayBox(w);
 const all=['month','big','small'].map(k=>[k,myGoalsFor(w,k)]);
 if(all.every(([k,g])=>!g.length)){
  const ws=weeksSorted(),i=ws.findIndex(x=>x.id===w.id),prev=ws[i-1];
  const hasPrev=prev&&['big','small'].some(k=>myGoalsFor(prev,k).length);
  h+=`<div class="empty">Diese Woche hast du noch keine Ziele.${hasPrev?`<div class="acts"><button class="btn pri" data-act="copyprev">Ziele aus KW ${esc(prev.kw)} übernehmen</button></div>`:''}</div>`;
 }
 h+=all.map(([k,g])=>card(k,g,true,w,{showGroups:true})).join('');
 h+=`<div class="acts"><button class="btn" data-act="wall">Hintergrundbild</button><button class="btn ghost" data-act="newweek">Neue Woche</button></div>`;
 return h+noGroupsHint();
}
function noGroupsHint(){
 return Object.keys(S.groups).length?'':`<section class="card" style="margin-top:14px"><div class="ch"><span class="lab" style="color:var(--em)">Noch keine Gruppe</span></div><p class="sub" style="margin:0 0 6px">Erstelle eine Gruppe und lade jemanden mit dem Code ein, oder tritt mit einem Code bei.</p><div class="pacts"><button class="btn pri" data-act="groups">Gruppe erstellen / beitreten</button></div></section>`;
}
function groupWeek(g){
 const w=curWeek();
 if(!w)return `<div class="empty">Noch keine Woche angelegt.<div class="acts"><button class="btn pri" data-act="newweek">Erste Woche anlegen</button></div></div>`;
 const members=g.members||[];
 if(!ui.view||!members.includes(ui.view))ui.view=members.includes(me)?me:members[0];
 const v=ui.view,closed=S.g.closed[w.id],t=today();
 const can=v===me&&!closed,amt=amounts(g);
 let h=weekHead(w);
 if(closed)h+=`<div class="banner closed"><span>Woche in dieser Gruppe abgeschlossen</span><button class="btn sm ghost" data-act="reopen">Wieder öffnen</button></div>`;
 else if(t>w.end)h+=`<div class="banner"><span>Die Woche ist vorbei. Zeit für die Abrechnung.</span><button class="btn sm pri" data-act="close">Abschließen</button></div>`;
 h+=`<div class="mem">${members.map(u=>`<button data-view="${esc(u)}" aria-pressed="${u===v}" data-u>${esc(nameOf(u))}</button>`).join('')}</div>`;
 const res=closed?.results?.[v]||{};
 const all=['month','big','small'].map(k=>[k,groupGoalsFor(v,w,k)]);
 if(all.every(([k,x])=>!x.length))h+=`<p class="empty">${v===me?'Du hast noch keine Ziele mit dieser Gruppe geteilt. Neue Ziele hier werden automatisch geteilt; bestehende teilst du unter „Meine Ziele“.':esc(nameOf(v))+' hat für diese Woche noch keine Ziele geteilt.'}</p>`;
 h+=all.map(([k,x])=>card(k,x,can,w,{res:res[k],amt:amt[k]})).join('');
 h+=`<div class="acts"><button class="btn ghost" data-act="groupset">Gruppe & Einladen</button>${!closed&&t<=w.end?'<button class="btn ghost" data-act="close">Vorzeitig abschließen</button>':''}</div>`;
 return h;
}
function konto(g){
 const D=S.g.debts,open=D.filter(d=>!d.paid),paid=D.filter(d=>d.paid);
 const members=g.members||[];
 const bal=u=>open.filter(d=>d.to===u).reduce((a,d)=>a+Number(d.amt||0),0)-open.filter(d=>d.from===u).reduce((a,d)=>a+Number(d.amt||0),0);
 const potOpen=open.filter(d=>d.to==='pot').reduce((a,d)=>a+Number(d.amt||0),0),potPaid=paid.filter(d=>d.to==='pot').reduce((a,d)=>a+Number(d.amt||0),0);
 const rows=members.map(u=>{const b=bal(u);return `<div class="kv"><span data-u>${esc(nameOf(u))}</span><span style="color:${b>0?'var(--ok)':b<0?'var(--bad)':'var(--ink)'}">${b>0?'+':''}${eur(b)}</span></div>`}).join('');
 const row=d=>`<div class="debt"><div class="d"><b data-u>${esc(nameOf(d.from))} → ${esc(nameOf(d.to))}</b><small>${esc(KIND[d.kind]?.label||'')} · ${d.kind==='month'?esc(monthName(d.month)):'KW '+esc(d.kw)}${d.paid&&d.paidOn?' · bezahlt am '+dm(d.paidOn):''}</small></div>
  <span class="eur">${eur(Number(d.amt||0))}</span><button class="btn sm ${d.paid?'ghost':'pri'}" data-pay="${esc(d.id)}">${d.paid?'Rückgängig':'Bezahlt'}</button></div>`;
 const sorted=a=>[...a].sort((x,y)=>(y.created||'').localeCompare(x.created||''));
 return `<section class="card month"><div class="ch"><span class="lab" style="color:var(--em)">Offene Salden</span></div>${rows}
 ${g.mode==='pot'?`<div class="kv" style="margin-top:6px"><span>Gruppentopf offen / eingezahlt</span><span>${eur(potOpen)} / ${eur(potPaid)}</span></div>`:''}
 <p class="sub" style="margin:8px 0 0">Plus = bekommt noch Geld, Minus = muss noch zahlen. ${esc(MODES[g.mode||'split'])}.</p></section>
 <section class="card"><div class="ch"><span class="lab" style="color:var(--em)">Offen (${open.length})</span></div>${open.length?sorted(open).map(row).join(''):'<p class="sub" style="margin:4px 0">Nichts offen.</p>'}</section>
 <section class="card"><div class="ch"><span class="lab" style="color:var(--sand)">Bezahlt (${paid.length})</span></div>${paid.length?sorted(paid).map(row).join(''):'<p class="sub" style="margin:4px 0">Noch keine Zahlungen.</p>'}</section>`;
}
function verlauf(g){
 const byId=Object.fromEntries(S.weeks.map(w=>[w.id,w]));
 const closed=Object.entries(S.g.closed).map(([id,c])=>({...byId[id],...c,id})).filter(c=>c.start).sort((a,b)=>a.start<b.start?-1:1);
 if(!closed.length)return '<p class="empty">Sobald ihr die erste Woche abschließt, siehst du hier Erfüllungsquote, Serien und den Verlauf.</p>';
 const members=g.members||[];
 const stat=u=>{let ok=0,all=0,streak=0,stop=false;
  for(const w of [...closed].reverse()){const vals=Object.values(w.results?.[u]||{}).filter(x=>x!==null&&x!==undefined);
   vals.forEach(x=>{all++;if(x)ok++});
   if(!stop&&vals.length){if(vals.every(Boolean))streak++;else stop=true}}
  return {ok,all,streak,q:all?Math.round(ok/all*100):0}};
 const cards=members.map(u=>{const x=stat(u);return `<div class="stat"><h3 data-u>${esc(nameOf(u))}</h3>
  <div class="kv"><span>Erfüllt</span><span>${x.q} %</span></div><div class="bar"><i style="width:${x.q}%"></i></div>
  <div class="kv"><span>Ziele</span><span>${x.ok} / ${x.all}</span></div><div class="kv"><span>Serie ohne Strafe</span><span>${x.streak} Wo.</span></div></div>`}).join('');
 const chip=(l,v)=>v===null||v===undefined?'':`<span class="chip ${v?'y':'n'}">${l} ${v?'✓':'✗'}</span>`;
 const rows=[...closed].reverse().map(w=>`<div class="hist"><div><div class="kw" style="font-size:18px">KW ${esc(w.kw)}</div><div class="dates">${dm(w.start)}–${dm(w.end)}</div></div>
  <div>${members.map(u=>{const r=w.results?.[u]||{};return `<div class="chips" style="margin:2px 0"><span class="chip" data-u>${esc(nameOf(u))}</span>${chip('Monat',r.month)}${chip('Groß',r.big)}${chip('Klein',r.small)}</div>`}).join('')}</div></div>`).join('');
 return `<div class="grid2">${cards}</div><section class="card">${rows}</section>`;
}

/* ---------- to-dos ---------- */
const WD=A.wd;
function dueLabel(x){
 if(!x.due)return '';
 const t=today(),tm=addDays(t,1);
 const l=x.due===t?'Heute':x.due===tm?'Morgen':x.due===addDays(t,-1)?'Gestern':WD[pd(x.due).getDay()]+' '+dm(x.due);
 return `<span class="due${!x.done&&x.due<t?' late':x.due===t?' now':''}">${l}</span>`;
}
function remLabel(r){
 if(!r)return '';const p=[];
 if(r.dayOf)p.push('am Tag');if(r.dayBefore)p.push('am Vorabend');
 if((r.days||[]).length)p.push(r.days.length===7?'täglich':r.days.map(i=>DAYS[i]).join(', '));
 return p.length?'🔔 '+p.join(' · '):'';
}
function todoRow(x){
 const rl=remLabel(x.remind);
 return `<div class="row td${x.done?' ok':''}"><button class="tdc${x.done?' on':''}" data-td="${esc(x.id)}" aria-label="${esc(x.text)} ${x.done?'wieder öffnen':'erledigt'}"></button>
 <button class="t" data-tedit="${esc(x.id)}"><b data-u>${esc(x.text)}</b>${x.note?`<small data-u>${esc(x.note)}</small>`:''}${dueLabel(x)||rl?`<small class="tdm">${dueLabel(x)}${rl?`<span>${esc(rl)}</span>`:''}</small>`:''}</button></div>`;
}
function todoView(){
 const t=today(),open=S.todos.filter(x=>!x.done),dn=S.todos.filter(x=>x.done);
 const byDue=a=>[...a].sort((x,y)=>(x.due||'9')<(y.due||'9')?-1:(x.due||'9')>(y.due||'9')?1:(x.order||0)-(y.order||0));
 const now=byDue(open.filter(x=>x.due&&x.due<=t)),soon=byDue(open.filter(x=>x.due&&x.due>t)),none=byDue(open.filter(x=>!x.due));
 const sec=(title,col,arr)=>arr.length?`<section class="card"><div class="ch"><span class="lab" style="color:${col}">${title} (${arr.length})</span></div>${arr.map(todoRow).join('')}</section>`:'';
 let h=`<div class="acts" style="margin:0 0 10px"><button class="btn pri" data-act="newtodo">+ Neues To-do</button></div>`;
 if(!open.length)h+=`<p class="empty">Keine offenen To-dos. ${dn.length?'Alles erledigt.':'Leg dein erstes an.'}</p>`;
 h+=sec('Heute & überfällig','var(--em)',now)+sec('Demnächst','var(--ice)',soon)+sec('Ohne Datum','var(--sand)',none);
 if(dn.length){const last=[...dn].sort((a,b)=>(b.doneOn||'').localeCompare(a.doneOn||'')).slice(0,30);
  h+=`<details class="card"><summary class="lab" style="color:var(--mut);cursor:pointer;min-height:32px">Erledigt (${dn.length})</summary>${last.map(todoRow).join('')}
  <div class="pacts"><button class="btn sm ghost" data-act="cleartodos">Erledigte löschen</button></div></details>`;}
 return h+'<p class="sub" style="text-align:center;margin-top:12px">To-dos sind privat – nur du siehst sie.</p>';
}
function todoSheet(x){
 const r=x?.remind||{dayOf:true};
 openSheet(`<h2>${x?'To-do bearbeiten':'Neues To-do'}</h2>
 <label class="f" for="tt">Was ist zu tun?</label><input type="text" id="tt" value="${esc(x?.text||'')}" placeholder="z. B. Herrn Würzburger anrufen">
 <label class="f" for="tn">Notiz (optional)</label><input type="text" id="tn" value="${esc(x?.note||'')}">
 <label class="f" for="tdue">Datum (optional)</label><input type="date" id="tdue" value="${esc(x?.due||'')}">
 <div class="qd"><button class="btn sm ghost" data-qd="0">Heute</button><button class="btn sm ghost" data-qd="1">Morgen</button><button class="btn sm ghost" data-qd="7">In 1 Woche</button><button class="btn sm ghost" data-qd="">Kein Datum</button></div>
 <label class="f">Erinnern</label>
 <label class="check"><input type="checkbox" id="rOf" ${r.dayOf?'checked':''}> Am Tag selbst (morgens, bis erledigt)</label>
 <label class="check"><input type="checkbox" id="rBe" ${r.dayBefore?'checked':''}> Am Vorabend</label>
 <label class="f">Und an diesen Wochentagen (bis erledigt)</label>
 <div class="days">${DAYS.map((d,i)=>`<label><input type="checkbox" id="td${i}" ${(r.days||[]).includes(i)?'checked':''}><span>${d}</span></label>`).join('')}</div>
 <div class="pacts">${x?`<button class="btn ghost" data-sheet="tdel" data-id="${esc(x.id)}">Löschen</button>`:''}<button class="btn ghost" data-sheet="cancel">Abbrechen</button><button class="btn pri" data-sheet="tsave" data-id="${esc(x?.id||'')}">Speichern</button></div>`);
}
async function saveTodo(id){
 const text=$('#tt').value.trim();if(!text){toast('Bitte eintragen, was zu tun ist');return}
 const old=S.todos.find(t=>t.id===id);
 const data={text,note:$('#tn').value.trim(),due:$('#tdue').value||null,
  remind:{dayOf:$('#rOf').checked,dayBefore:$('#rBe').checked,days:DAYS.map((_,i)=>$('#td'+i).checked?i:-1).filter(i=>i>=0)},
  done:old?.done||false,doneOn:old?.doneOn||null,order:old?.order||Date.now()};
 closeSheet();await run(()=>setDoc(doc(fs,'users',me,'todos',id||rid()),data));
}
async function toggleTodo(id){
 const x=S.todos.find(t=>t.id===id);if(!x)return;
 x.done=!x.done;x.doneOn=x.done?today():null;render();
 await run(()=>updateDoc(doc(fs,'users',me,'todos',id),{done:x.done,doneOn:x.doneOn}));
}

/* ---------- auth / onboarding ---------- */
function renderAuth(){
 $('#app').innerHTML=`<section class="card"><div class="ch"><span class="lab" style="color:var(--em)">Anmelden</span></div>
 <p class="sub" style="margin:0 0 6px">Ohne E-Mail: Denk dir einfach einen Benutzernamen aus. Beim ersten Mal tippst du auf „Konto erstellen“.</p>
 <label class="f" for="em">Benutzername (3–30 Zeichen: a–z, 0–9, . _ -)</label><input class="in" type="text" id="em" autocomplete="username" autocapitalize="off" spellcheck="false">
 <label class="f" for="pw">Passwort (mind. 8 Zeichen)</label><input class="in" type="password" id="pw" autocomplete="current-password">
 <div class="pacts"><button class="btn pri" data-act="login">Anmelden</button><button class="btn ghost" data-act="register">Konto erstellen</button></div>
 <button class="add" data-act="forgot">Passwort vergessen?</button></section>`;
}
function renderName(){
 if($('#myName'))return;
 $('#app').innerHTML=`<section class="card"><div class="ch"><span class="lab" style="color:var(--em)">Willkommen</span></div>
 <p class="sub" style="margin:0 0 6px">Wie sollen dich die anderen in deinen Gruppen sehen?</p>
 <label class="f" for="myName">Dein Name</label><input class="in" type="text" id="myName" autocomplete="given-name">
 <div class="pacts"><button class="btn pri" data-act="setname">Weiter</button><button class="btn ghost" data-act="logout">Abmelden</button></div></section>`;
}
function renderWait(){
 const u=(auth.currentUser?.email||'').replace(UDOM,'');
 $('#app').innerHTML=`<section class="card"><div class="ch"><span class="lab" style="color:var(--em)">Warte auf Freischaltung</span></div>
 <p class="sub" style="margin:0 0 8px">Dein Konto ist angelegt, muss aber erst vom Admin freigeschaltet werden. Sag ihm deinen Benutzernamen:</p>
 <div class="invite"><div class="code" style="font-size:24px;letter-spacing:1px" data-u>${esc(u)}</div></div>
 <p class="sub" style="margin:10px 0 0">Sobald du freigeschaltet bist, geht die App hier von selbst weiter.</p>
 <div class="pacts"><button class="btn ghost" data-act="logout">Abmelden</button></div></section>`;
}
function authMsg(e){const c=e?.code||'';return ({'auth/invalid-credential':'Benutzername oder Passwort falsch','auth/wrong-password':'Passwort falsch','auth/user-not-found':'Diesen Benutzernamen gibt es nicht','auth/email-already-in-use':'Dieser Benutzername ist schon vergeben','auth/invalid-email':'Ungültiger Benutzername','auth/requires-recent-login':'Bitte ab- und wieder anmelden und erneut versuchen','auth/weak-password':'Das Passwort ist zu kurz','auth/too-many-requests':'Zu viele Versuche, bitte kurz warten'})[c]||'Anmeldung fehlgeschlagen'}

/* ---------- sheets ---------- */
function openSheet(h){$('#pan').innerHTML=h;$('#sheet').classList.add('open');const f=$('#pan input,#pan select,#pan button');f&&f.focus()}
function closeSheet(){$('#sheet').classList.remove('open');$('#pan').innerHTML=''}
function goalSheet(kind,g){
 const r=g?.remind||[];
 const gs=Object.values(S.groups);
 const pre=g?(g.groups||[]):ui.gid==='me'?gs.map(x=>x.id):[ui.gid];
 openSheet(`<h2>${g?'Ziel bearbeiten':'Neues Ziel'}</h2>
 <label class="f" for="gk">Art</label><select id="gk">${Object.entries(KIND).map(([k,K])=>`<option value="${k}" ${k===(g?.kind||kind)?'selected':''}>${K.label}</option>`).join('')}</select>
 <label class="f" for="gt">Ziel</label><input type="text" id="gt" value="${esc(g?.text||'')}" placeholder="z. B. 20 Min Dehnen">
 <label class="f" for="gs">Details (optional)</label><input type="text" id="gs" value="${esc(g?.sub||'')}" placeholder="z. B. 5× diese Woche">
 <label class="f" for="gn">Wie oft abhaken?</label><input type="number" id="gn" min="1" max="14" value="${esc(g?.target||1)}">
 <label class="f">Erinnern an diesen Tagen</label>
 <div class="days">${DAYS.map((d,i)=>`<label><input type="checkbox" id="gd${i}" ${r.includes(i)?'checked':''}><span>${d}</span></label>`).join('')}</div>
 <label class="f">Teilen mit</label>
 ${gs.length?gs.map(x=>`<label class="check"><input type="checkbox" class="gshare" value="${esc(x.id)}" ${pre.includes(x.id)?'checked':''}> <span data-u>${esc(x.name)}</span></label>`).join(''):'<p class="sub">Noch keine Gruppen – das Ziel gilt nur für dich.</p>'}
 <div class="pacts">${g?`<button class="btn ghost" data-sheet="gdel" data-id="${esc(g.id)}">Löschen</button>`:''}<button class="btn ghost" data-sheet="cancel">Abbrechen</button><button class="btn pri" data-sheet="gsave" data-id="${esc(g?.id||'')}">Speichern</button></div>`);
}
function weekSheet(edit){
 const ws=weeksSorted(),last=ws[ws.length-1],w=edit?curWeek():null;
 let d;
 if(w)d=w;
 else if(last){const start=last.end,idx=Number(last.idx)%Number(last.of||4)+1;d={kw:Number(last.kw)%52+1,start,end:addDays(start,7),idx,of:last.of||4,month:addDays(start,3).slice(0,7)}}
 else{const t=new Date(),m=(t.getDay()+6)%7;t.setDate(t.getDate()-m);const s=ds(t);d={kw:'',start:s,end:addDays(s,7),idx:1,of:4,month:s.slice(0,7)}}
 openSheet(`<h2>${w?'Woche bearbeiten':'Neue Woche'}</h2>
 <p class="sub">Die Wochen gelten für alle Gruppen gleich.</p>
 <div class="f2"><div><label class="f" for="wk">KW</label><input type="number" id="wk" min="1" max="53" value="${esc(d.kw)}"></div>
 <div><label class="f" for="wm">Monat</label><input type="month" id="wm" value="${esc(d.month)}"></div></div>
 <div class="f2"><div><label class="f" for="ws">Start</label><input type="date" id="ws" value="${esc(d.start)}"></div>
 <div><label class="f" for="we">Ende</label><input type="date" id="we" value="${esc(d.end)}"></div></div>
 <div class="f2"><div><label class="f" for="wi">Woche</label><input type="number" id="wi" min="1" max="6" value="${esc(d.idx)}"></div>
 <div><label class="f" for="wo">von</label><input type="number" id="wo" min="1" max="6" value="${esc(d.of)}"></div></div>
 ${!w&&last?`<label class="check"><input type="checkbox" id="wc" checked> Meine Ziele aus KW ${esc(last.kw)} übernehmen</label>`:''}
 <div class="pacts">${w?`<button class="btn ghost" data-sheet="wdel">Löschen</button>`:''}<button class="btn ghost" data-sheet="cancel">Abbrechen</button><button class="btn pri" data-sheet="wsave" data-edit="${w?1:''}">Speichern</button></div>`);
}
function closeWeekSheet(){
 const w=curWeek(),g=grp(),amt=amounts(g);
 const lines=(g.members||[]).map(u=>{const r=evalMember(u,w);const parts=Object.entries(r).filter(([k,v])=>v!==null).map(([k,v])=>`${KIND[k].label}: ${v?'✓':'✗ '+amt[k]+' €'}`);
  return `<div class="res"><b data-u>${esc(nameOf(u))}</b><br>${parts.length?parts.join(' · '):'Keine Ziele geteilt'}</div>`}).join('');
 openSheet(`<h2>KW ${esc(w.kw)} abschließen</h2><p class="sub">Gruppe ${esc(g.name)}. Nicht erfüllte Ziele werden als offene Beträge ins Konto eingetragen (${esc(MODES[g.mode||'split'])}).${isLast(w)?' Letzte Woche des Monats: das Monatsziel wird mitgewertet.':''}</p>${lines}
 <div class="pacts"><button class="btn ghost" data-sheet="cancel">Abbrechen</button><button class="btn pri" data-sheet="wclose">Abschließen</button></div>`);
}
function groupsSheet(){
 openSheet(`<h2>Gruppen</h2>
 <label class="f" for="jcode">Mit Code beitreten</label>
 <div style="display:flex;gap:8px"><input type="text" id="jcode" autocomplete="off" autocapitalize="characters" placeholder="z. B. K7QM2X"><button class="btn pri" data-act="join">Beitreten</button></div>
 <h2 style="margin-top:22px">Neue Gruppe</h2>
 ${groupForm({})}
 <div class="pacts"><button class="btn ghost" data-sheet="cancel">Schließen</button><button class="btn pri" data-act="creategroup">Gruppe erstellen</button></div>`);
}
function groupForm(g){
 const a=amounts(g);
 return `<label class="f" for="gname">Name</label><input type="text" id="gname" value="${esc(g.name||'')}" placeholder="z. B. Bester Freund">
 <label class="f">Strafbeträge in € (0 = ohne Geld)</label>
 <div class="f3"><div><label class="f" for="am">Monatsziel</label><input type="number" id="am" min="0" step="1" value="${esc(a.month)}"></div>
 <div><label class="f" for="ab">Großes</label><input type="number" id="ab" min="0" step="1" value="${esc(a.big)}"></div>
 <div><label class="f" for="as">Kleines</label><input type="number" id="as" min="0" step="1" value="${esc(a.small)}"></div></div>
 <label class="f" for="gmode">Wohin geht die Strafe?</label><select id="gmode">${Object.entries(MODES).map(([k,l])=>`<option value="${k}" ${k===(g.mode||'split')?'selected':''}>${l}</option>`).join('')}</select>`;
}
function readGroupForm(){
 const n=x=>Math.max(0,Number($(x).value)||0);
 return {name:$('#gname').value.trim(),amounts:{month:n('#am'),big:n('#ab'),small:n('#as')},mode:$('#gmode').value};
}
function groupSetSheet(){
 const g=grp();if(!g)return;
 openSheet(`<h2 data-u>${esc(g.name)}</h2>
 <label class="f">Einladen</label>
 <div class="invite"><div class="code" data-u>${esc(g.code)}</div><p class="sub">Schick den Link und diesen Code. Wer ihn hat, kann der Gruppe beitreten.</p>
 <button class="btn" data-act="copyinvite">Einladung kopieren</button></div>
 <label class="f">Mitglieder</label>
 ${(g.members||[]).map(u=>`<div class="kv" style="align-items:center"><span><span data-u>${esc(nameOf(u))}</span>${u===g.owner?' · Ersteller':''}${u===me?' (du)':''}</span>${canManage(g)&&u!==me?`<button class="btn sm ghost danger" data-kick="${esc(u)}">Entfernen</button>`:''}</div>`).join('')}
 ${canManage(g)?`<div class="pacts"><button class="btn sm ghost" data-act="newcode">Neuen Code erzeugen</button></div><p class="sub">Beim Entfernen wird automatisch ein neuer Code erzeugt, damit der alte nicht mehr funktioniert.</p>`:''}
 ${groupForm(g)}
 <div class="pacts"><button class="btn ghost" data-act="leave">Gruppe verlassen</button><button class="btn ghost" data-sheet="cancel">Schließen</button><button class="btn pri" data-act="savegroup">Speichern</button></div>`);
 
}
const canManage=g=>isAdmin()||g?.owner===me;
async function rotateCode(g){
 const code=code6();
 await setDoc(doc(fs,'joinCodes',code),{gid:g.id});
 await updateDoc(doc(fs,'groups',g.id),{code});
 try{await deleteDoc(doc(fs,'joinCodes',g.code))}catch(e){}
 return code;
}
async function kickMember(uid){
 const g=grp();if(!g||!canManage(g))return;
 await run(async()=>{
  const ss=await getDocs(query(collection(fs,'groups',g.id,'goals'),where('owner','==',uid)));
  const b=writeBatch(fs);ss.docs.forEach(x=>b.delete(x.ref));
  b.update(doc(fs,'groups',g.id),{members:arrayRemove(uid),['names.'+uid]:deleteField()});
  await b.commit();
  const c=await rotateCode(g);
  closeSheet();toast('Entfernt. Neuer Gruppencode: '+c);
 },'Entfernen fehlgeschlagen');
}
async function adminSheet(){
 if(!isAdmin())return;
 openSheet(`<h2>Nutzer verwalten</h2><p class="empty" id="adm">Lade …</p><div class="pacts"><button class="btn ghost" data-sheet="cancel">Schließen</button></div>`);
 await drawAdmin();
}
async function drawAdmin(){
 const box=$('#adm');if(!box)return;
 try{
  const [us,ap]=await Promise.all([getDocs(collection(fs,'users')),getDocs(collection(fs,'approved'))]);
  const ok=new Set(ap.docs.map(d=>d.id));
  const list=us.docs.map(d=>({id:d.id,...d.data()})).filter(u=>u.id!==me);
  const pend=list.filter(u=>!ok.has(u.id)),act=list.filter(u=>ok.has(u.id));
  const row=(u,on)=>`<div class="debt"><div class="d"><b data-u>${esc(u.name||'Ohne Namen')}</b><small>${esc(u.user||'Benutzername unbekannt')} · ${(u.groups||[]).length} Gruppe(n)</small></div>
   <button class="btn sm ghost" data-pwreset="${esc(u.id)}" data-user="${esc(u.user||'')}">Passwort</button>
   ${on?`<button class="btn sm ghost danger" data-block="${esc(u.id)}">Sperren</button>`:`<button class="btn sm pri" data-approve="${esc(u.id)}">Freischalten</button>`}</div>`;
  const orphan=[...ok].filter(id=>id!==me&&!list.some(u=>u.id===id));
  const div=document.createElement('div');
  div.id='adm';
  div.innerHTML=`<label class="f">Warten auf Freischaltung (${pend.length})</label>${pend.length?pend.map(u=>row(u,false)).join(''):'<p class="sub">Niemand wartet.</p>'}
   <label class="f">Freigeschaltet (${act.length})</label>${act.length?act.map(u=>row(u,true)).join(''):'<p class="sub">Noch niemand außer dir.</p>'}
   ${orphan.length?`<p class="sub">${orphan.length} Freischaltung(en) von gelöschten Konten <button class="btn sm ghost" data-act="cleanapproved">aufräumen</button></p>`:''}
   <p class="sub" style="margin-top:12px">Sperren nimmt sofort jeden Zugriff auf Daten weg und entfernt die Person aus allen Gruppen. Das Konto selbst kannst du zusätzlich in Firebase unter Authentication → Nutzer deaktivieren oder löschen.</p>`;
  box.replaceWith(div);
  drawAdmin.orphan=orphan;
 }catch(e){console.error(e);box.textContent='Konnte Nutzer nicht laden. Sind die neuen Regeln veröffentlicht?'}
}
async function adminReset(uid,user){
 const pw=tempPw();
 const ok=await run(async()=>{await setDoc(doc(fs,'resets',uid),{pw,user:user||'',at:today()});return true},'Speichern fehlgeschlagen');
 if(!ok)return;
 openSheet(`<h2>Passwort zurücksetzen</h2>
 <p class="sub">Vorläufiges Passwort für ${esc(user||'diesen Nutzer')}:</p>
 <div class="invite"><div class="code" data-u style="font-size:24px;letter-spacing:2px">${esc(pw)}</div></div>
 <p class="sub">Es wird beim nächsten Lauf (ca. alle 15 Minuten) aktiv. Schneller: GitHub → Actions → „Passwort-Resets“ → „Run workflow“. Danach kann sich die Person damit anmelden und unter dem Zahnrad ein eigenes Passwort und einen neuen Wiederherstellungscode erstellen.</p>
 <div class="pacts"><button class="btn" data-copy="${esc(pw)}">Kopieren</button><button class="btn pri" data-sheet="cancel">Fertig</button></div>`);
}
async function approveUser(uid){await run(()=>setDoc(doc(fs,'approved',uid),{at:today(),by:me}));await drawAdmin2()}
async function blockUser(uid){
 await run(async()=>{
  const u=await getDoc(doc(fs,'users',uid));const gs=u.exists()?(u.data().groups||[]):[];
  for(const gid of gs){
   try{
    const gd=await getDoc(doc(fs,'groups',gid));if(!gd.exists()||!(gd.data().members||[]).includes(uid))continue;
    const ss=await getDocs(query(collection(fs,'groups',gid,'goals'),where('owner','==',uid)));
    const b=writeBatch(fs);ss.docs.forEach(x=>b.delete(x.ref));
    b.update(doc(fs,'groups',gid),{members:arrayRemove(uid),['names.'+uid]:deleteField()});
    await b.commit();
    await rotateCode({id:gid,code:gd.data().code});
   }catch(e){console.error(e)}
  }
  await deleteDoc(doc(fs,'approved',uid));
  toast('Gesperrt');
 },'Sperren fehlgeschlagen');
 await drawAdmin2();
}
async function drawAdmin2(){const a=$('#adm');if(a){a.outerHTML='<p class="empty" id="adm">Lade …</p>';await drawAdmin()}}
function dueTodayCount(){
 const w=curWeek(),t=today(),d=wday(),tm=addDays(t,1);
 const g=w&&t>=w.start&&t<=w.end?S.myGoals.filter(x=>(x.weekId===w.id||(x.kind==='month'&&x.month===w.month))&&(x.remind||[]).includes(d)&&!done(x)).length:0;
 const td=S.todos.filter(x=>!x.done&&((x.remind?.days||[]).includes(d)||(x.remind?.dayOf&&x.due&&x.due<=t)||(x.remind?.dayBefore&&x.due===tm))).length;
 return g+td;
}
async function checkToken(){
 const el=$('#dtok');if(!el)return;
 try{const s=await getDoc(doc(fs,'tokens',me));const n=s.exists()?(s.data().tokens||[]).length:0;el.textContent=T(n?'Ja':'Nein')+(n>1?` (${n})`:'')}catch(e){el.textContent='?'}
}
async function testPush(){
 if(!('Notification' in window)||Notification.permission!=='granted'){toast('Bitte zuerst Erinnerungen erlauben');return}
 try{const reg=await navigator.serviceWorker.getRegistration('./')||await navigator.serviceWorker.register('./firebase-messaging-sw.js');
  await reg.showNotification('Accountability',{body:T('Test: Benachrichtigungen funktionieren auf diesem Gerät.'),icon:'icons/icon-192.png'})}catch(e){console.error(e);toast('Aktivieren fehlgeschlagen')}
}
function settingsSheet(){
 const ios=/iPhone|iPad/.test(navigator.userAgent),standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 const perm=('Notification' in window)?Notification.permission:'none';
 openSheet(`<h2>Einstellungen</h2>
 <label class="f" for="nn">Dein Name</label><input type="text" id="nn" value="${esc(S.profile?.name||'')}"><div class="pacts"><button class="btn" data-sheet="nsave">Name speichern</button></div>
 <div class="f2"><div><label class="f" for="thm">Design</label><select id="thm">${Object.entries(self.THEMES).map(([k,t])=>`<option value="${k}" ${k===self.THEME?'selected':''} data-u>${esc(t.name[self.LANG]||t.name.de)}</option>`).join('')}</select></div>
 <div><label class="f" for="lng">Sprache</label><select id="lng">${Object.entries(self.LANGS).map(([k,n])=>`<option value="${k}" ${k===self.LANG?'selected':''} data-u>${n}</option>`).join('')}</select></div></div>
 <label class="f">Erinnerungen aufs Handy</label>
 <p class="sub">${ios&&!standalone?'Auf dem iPhone zuerst die App zum Home-Bildschirm hinzufügen (Teilen → „Zum Home-Bildschirm“) und von dort öffnen.':'Morgens kommt, was heute dran ist, abends was noch offen ist.'}</p>
 <div class="diag">
  <div class="kv"><span>Als App geöffnet</span><span>${standalone?'Ja':'Nein'}</span></div>
  <div class="kv"><span>Benachrichtigungen</span><span>${perm==='granted'?'erlaubt':perm==='denied'?'blockiert':perm==='default'?'noch nicht gefragt':'nicht unterstützt'}</span></div>
  <div class="kv"><span>Gerät registriert</span><span id="dtok">wird geprüft …</span></div>
  <div class="kv"><span>Heute fällige Erinnerungen</span><span>${dueTodayCount()}</span></div>
 </div>
 <div class="pacts"><button class="btn pri" data-act="push">${perm==='granted'?'Erinnerungen neu verbinden':'Erinnerungen aktivieren'}</button><button class="btn ghost" data-act="testpush">Test-Benachrichtigung</button></div>
 ${isAdmin()?`<label class="f">Admin</label><div class="pacts"><button class="btn pri" data-act="admin">Nutzer verwalten</button></div>`:''}
 <label class="f">Wiederherstellungscode</label>
 <p class="sub">${S.profile?.rk?'Eingerichtet. Damit kannst du ein vergessenes Passwort selbst zurücksetzen.':'Noch nicht eingerichtet. Ohne Code kann ein vergessenes Passwort nur der Admin zurücksetzen.'}</p>
 <div class="pacts"><button class="btn ghost" data-act="rcsheet">${S.profile?.rk?'Neuen Code erstellen':'Code erstellen'}</button></div>
 <label class="f">Konto</label>
 <p class="sub">Benutzername: ${esc((auth.currentUser?.email||'').replace(UDOM,''))}. Gespeichert werden nur dein Name, deine Ziele, Gruppen und Strafen – keine E-Mail, keine Telefonnummer.</p>
 <div class="pacts"><button class="btn ghost" data-act="pwsheet">Passwort ändern</button><button class="btn ghost" data-act="logout">Abmelden</button></div>
 <div class="pacts"><button class="btn ghost danger" data-act="delsheet">Konto & alle Daten löschen</button></div>
 <div class="pacts"><button class="btn ghost" data-sheet="cancel">Schließen</button></div>`);
 checkToken();
}
function codeSheet(code,fresh){
 openSheet(`<h2>Wiederherstellungscode</h2>
 <p class="sub">Mit diesem Code kannst du dein Passwort selbst zurücksetzen, falls du es vergisst. Speichere ihn jetzt, z. B. als Screenshot oder im Passwort-Manager. Er wird nur dieses eine Mal angezeigt.</p>
 <div class="invite"><div class="code" data-u style="font-size:22px;letter-spacing:2px">${esc(code)}</div></div>
 <div class="pacts"><button class="btn" data-copy="${esc(code)}">Kopieren</button><button class="btn pri" data-sheet="cancel">Ich habe ihn gespeichert</button></div>`);
}
function forgotSheet(){
 openSheet(`<h2>Passwort vergessen</h2>
 <label class="f" for="fu">Benutzername</label><input type="text" id="fu" autocomplete="username" autocapitalize="off" value="${esc($('#em')?.value||'')}">
 <label class="f" for="fc">Wiederherstellungscode</label><input type="text" id="fc" autocapitalize="characters" autocomplete="off" placeholder="XXXX-XXXX-XXXX-XXXX">
 <label class="f" for="fp">Neues Passwort (mind. 8 Zeichen)</label><input class="in" type="password" id="fp" autocomplete="new-password">
 <p class="sub">Keinen Code? Dann bitte den Admin, dein Passwort zurückzusetzen.</p>
 <div class="pacts"><button class="btn ghost" data-sheet="cancel">Abbrechen</button><button class="btn pri" data-act="forgotgo">Passwort zurücksetzen</button></div>`);
}
async function forgotGo(){
 const u=uname($('#fu').value),c=normCode($('#fc').value),np=$('#fp').value;
 if(!validU(u)||c.length!==16){toast('Bitte Benutzername und Code prüfen');return}
 if(np.length<8){toast('Neues Passwort: mindestens 8 Zeichen');return}
 toast('Wird geprüft …');
 let old;
 try{const s=await getDoc(doc(fs,'recovery',u));
  if(!s.exists()){toast('Für diesen Benutzernamen gibt es keinen Wiederherstellungscode');return}
  try{old=await unseal(c,s.data())}catch(e){toast('Der Code stimmt nicht');return}
 }catch(e){console.error(e);toast('Zurücksetzen fehlgeschlagen');return}
 try{await signInWithEmailAndPassword(auth,u+UDOM,old)}catch(e){toast('Der Code ist veraltet – bitte den Admin fragen');return}
 try{await updatePassword(auth.currentUser,np);await setupRecovery(np,c);closeSheet();toast('Passwort geändert')}
 catch(e){console.error(e);toast('Zurücksetzen fehlgeschlagen')}
}
function rcSheet(){
 openSheet(`<h2>Wiederherstellungscode</h2>
 <p class="sub">${S.profile?.rk?'Ein neuer Code ersetzt den alten. Der alte funktioniert danach nicht mehr.':'Mit dem Code kannst du ein vergessenes Passwort selbst zurücksetzen.'}</p>
 <label class="f" for="rcpw">Passwort zur Bestätigung</label><input class="in" type="password" id="rcpw" autocomplete="current-password">
 <div class="pacts"><button class="btn ghost" data-sheet="cancel">Abbrechen</button><button class="btn pri" data-act="rcgo">Code erstellen</button></div>`);
}
async function rcGo(){
 const pw=$('#rcpw').value;if(!pw){toast('Bitte Passwort eingeben');return}
 try{await reauth(pw);codeSheet(await setupRecovery(pw))}catch(e){console.error(e);toast(authMsg(e))}
}
function pwSheet(){
 openSheet(`<h2>Passwort ändern</h2>
 <label class="f" for="pwold">Aktuelles Passwort</label><input class="in" type="password" id="pwold" autocomplete="current-password">
 <label class="f" for="pwnew">Neues Passwort (mind. 8 Zeichen)</label><input class="in" type="password" id="pwnew" autocomplete="new-password">
 <div class="pacts"><button class="btn ghost" data-sheet="cancel">Abbrechen</button><button class="btn pri" data-act="pwsave">Speichern</button></div>`);
}
function delSheet(){
 openSheet(`<h2>Konto löschen</h2>
 <p class="sub">Gelöscht werden: dein Name, alle deine Ziele und To-dos, deine Gruppenmitgliedschaften, deine Geräte für Erinnerungen und dein Konto. Gruppen, in denen du allein bist, werden komplett gelöscht. Einträge im Strafen-Konto anderer bleiben ohne deinen Namen stehen. Das lässt sich nicht rückgängig machen.</p>
 <label class="f" for="pwdel">Passwort zur Bestätigung</label><input class="in" type="password" id="pwdel" autocomplete="current-password">
 <div class="pacts"><button class="btn ghost" data-sheet="cancel">Abbrechen</button><button class="btn pri danger-fill" data-act="delall">Endgültig löschen</button></div>`);
}
async function reauth(pw){const u=auth.currentUser;await reauthenticateWithCredential(u,EmailAuthProvider.credential(u.email,pw));return u}
async function changePassword(){
 const o=$('#pwold').value,n=$('#pwnew').value;if(n.length<8){toast('Neues Passwort: mindestens 8 Zeichen');return}
 try{const u=await reauth(o);await updatePassword(u,n);
  if(S.profile?.rk){try{await setupRecovery(n,await unseal(o,S.profile.rk))}catch(e){toast('Bitte einen neuen Wiederherstellungscode erstellen');closeSheet();return}}
  closeSheet();toast('Passwort geändert')}catch(e){toast(authMsg(e))}
}
async function deleteAccount(){
 const pw=$('#pwdel').value;if(!pw){toast('Bitte Passwort eingeben');return}
 let u;try{u=await reauth(pw)}catch(e){toast(authMsg(e));return}
 toast('Lösche Daten …');
 try{
  unsubs.splice(0).forEach(f=>f());gUnsubs.splice(0).forEach(f=>f());
  for(const g of Object.values(S.groups)){
   const sole=(g.members||[]).length<=1;
   if(sole){
    for(const c of ['goals','debts','closed']){const ss=await getDocs(collection(fs,'groups',g.id,c));for(const x of ss.docs)await deleteDoc(x.ref)}
    try{await deleteDoc(doc(fs,'joinCodes',g.code))}catch(e){}
    await deleteDoc(doc(fs,'groups',g.id));
   }else{
    const ss=await getDocs(query(collection(fs,'groups',g.id,'goals'),where('owner','==',me)));for(const x of ss.docs)await deleteDoc(x.ref);
    await updateDoc(doc(fs,'groups',g.id),{members:arrayRemove(me),['names.'+me]:deleteField()});
   }
  }
  try{await deleteDoc(doc(fs,'recovery',myUser()))}catch(e){}
  for(const c of ['goals','joins','todos']){const ss=await getDocs(collection(fs,'users',me,c));for(const x of ss.docs)await deleteDoc(x.ref)}
  try{await deleteDoc(doc(fs,'tokens',me))}catch(e){}
  await deleteDoc(doc(fs,'users',me));
  await deleteUser(u);
  closeSheet();toast('Konto und Daten gelöscht');
 }catch(e){console.error(e);toast('Löschen unvollständig – bitte erneut versuchen')}
}

/* ---------- actions ---------- */
async function saveGoal(id){
 const w=curWeek();if(!w)return;
 const text=$('#gt').value.trim();if(!text){toast('Bitte ein Ziel eintragen');return}
 const kind=$('#gk').value,old=S.myGoals.find(x=>x.id===id);
 const target=Math.max(1,Math.min(14,parseInt($('#gn').value,10)||1));
 const remind=DAYS.map((_,i)=>$('#gd'+i).checked?i:-1).filter(i=>i>=0);
 const groups=[...document.querySelectorAll('.gshare:checked')].map(x=>x.value);
 const gid=id||rid();
 const data={kind,text,sub:$('#gs').value.trim(),target,remind,
  weekId:kind==='month'?null:(old&&old.kind!=='month'?old.weekId:w.id),month:old?.month||w.month,
  ticks:old?.ticks||[],order:old?.order||Date.now(),groups};
 closeSheet();
 await run(async()=>{
  const b=writeBatch(fs);
  b.set(doc(fs,'users',me,'goals',gid),data);
  for(const x of groups)b.set(doc(fs,'groups',x,'goals',gid),{...data,owner:me});
  for(const x of (old?.groups||[]).filter(x=>!groups.includes(x)&&S.groups[x]))b.delete(doc(fs,'groups',x,'goals',gid));
  await b.commit();
 });
}
async function deleteGoal(id){
 const old=S.myGoals.find(x=>x.id===id);if(!old)return;
 await run(async()=>{const b=writeBatch(fs);b.delete(doc(fs,'users',me,'goals',id));for(const x of old.groups||[])if(S.groups[x])b.delete(doc(fs,'groups',x,'goals',id));await b.commit()},'Löschen fehlgeschlagen');
}
async function tick(id,i){
 const g=S.myGoals.find(x=>x.id===id);if(!g)return;
 const t=[...(g.ticks||[])];if(i<t.length)t.pop();else t.push(today());
 g.ticks=t;const mg=S.g.goals.find(x=>x.id===id);if(mg)mg.ticks=t;render();
 await run(async()=>{const b=writeBatch(fs);b.update(doc(fs,'users',me,'goals',id),{ticks:t});for(const x of g.groups||[])if(S.groups[x])b.update(doc(fs,'groups',x,'goals',id),{ticks:t});await b.commit()});
}
async function saveWeek(edit){
 const g=i=>$(i).value;
 const kw=parseInt(g('#wk'),10),start=g('#ws'),end=g('#we');
 if(!kw||!start||!end||end<start){toast('Bitte KW, Start und Ende prüfen');return}
 const w=edit?curWeek():null,last=weeksSorted().slice(-1)[0];
 const data={kw,start,end,idx:parseInt(g('#wi'),10)||1,of:parseInt(g('#wo'),10)||4,month:g('#wm')||start.slice(0,7)};
 const id=w?w.id:'w'+start;
 if(!w&&S.weeks.some(x=>x.id===id)){toast('Für dieses Startdatum gibt es schon eine Woche');return}
 const copy=!w&&$('#wc')?.checked;
 closeSheet();await run(()=>setDoc(doc(fs,'weeks',id),data));
 ui.weekId=id;
 if(copy&&last)await copyGoals(last,{id,...data});
 render();
}
async function copyGoals(from,to){
 await run(async()=>{
  const b=writeBatch(fs);
  for(const k of ['big','small'])for(const g of myGoalsFor(from,k)){
   const{id,...rest}=g,nid=rid(),data={...rest,weekId:to.id,month:to.month,ticks:[],groups:(rest.groups||[]).filter(x=>S.groups[x])};
   b.set(doc(fs,'users',me,'goals',nid),data);
   for(const x of data.groups)b.set(doc(fs,'groups',x,'goals',nid),{...data,owner:me});
  }
  await b.commit();
 });
}
async function closeWeek(){
 const w=curWeek(),g=grp(),amt=amounts(g),mode=g.mode||'split',members=g.members||[];closeSheet();
 const results={};
 await run(async()=>{
  const b=writeBatch(fs);
  for(const u of members){
   const r=evalMember(u,w);results[u]=r;
   for(const [k,v] of Object.entries(r)){
    if(v!==false||!amt[k])continue;
    const others=members.filter(x=>x!==u);
    const base={from:u,kind:k,weekId:w.id,kw:w.kw,month:w.month,paid:false,created:today()};
    if(mode==='pot')b.set(doc(fs,'groups',g.id,'debts',`${w.id}_${u}_${k}_pot`),{...base,to:'pot',amt:amt[k]});
    else for(const o of others)b.set(doc(fs,'groups',g.id,'debts',`${w.id}_${u}_${k}_${o}`),{...base,to:o,amt:mode==='each'?amt[k]:Math.round(amt[k]/others.length*100)/100});
   }
  }
  b.set(doc(fs,'groups',g.id,'closed',w.id),{results,at:today()});
  await b.commit();
  toast('Woche abgeschlossen');
 });
}
async function reopenWeek(){
 const w=curWeek(),g=grp();
 await run(async()=>{const b=writeBatch(fs);for(const d of S.g.debts.filter(d=>d.weekId===w.id&&!d.paid))b.delete(doc(fs,'groups',g.id,'debts',d.id));b.delete(doc(fs,'groups',g.id,'closed',w.id));await b.commit()});
}
async function createGroup(){
 const f=readGroupForm();if(!f.name){toast('Bitte einen Namen eingeben');return}
 const id=rid(),code=code6();
 await run(async()=>{
  await setDoc(doc(fs,'groups',id),{...f,code,owner:me,members:[me],names:{[me]:S.profile?.name||'Ich'}});
  await setDoc(doc(fs,'joinCodes',code),{gid:id});
  await updateDoc(doc(fs,'users',me),{groups:arrayUnion(id)});
  closeSheet();pending.gid=id;pending.invite=true;ui.gid=id;ui.tab='woche';selectGroup();if(S.groups[id])openPending();
 },'Gruppe konnte nicht erstellt werden');
}
async function joinGroup(){
 const code=$('#jcode').value.trim().toUpperCase().replace(/\s/g,'');if(!code)return;
 try{
  const s=await getDoc(doc(fs,'joinCodes',code));
  if(!s.exists()){toast('Diesen Code gibt es nicht');return}
  const gid=s.data().gid;
  await setDoc(doc(fs,'users',me,'joins',gid),{code});
  await updateDoc(doc(fs,'groups',gid),{members:arrayUnion(me),['names.'+me]:S.profile?.name||'Ich'});
  await updateDoc(doc(fs,'users',me),{groups:arrayUnion(gid)});
  closeSheet();pending.gid=gid;ui.gid=gid;ui.tab='woche';toast('Beigetreten ✓');selectGroup();
 }catch(e){console.error(e);toast('Beitritt fehlgeschlagen')}
}
async function saveGroup(){
 const g=grp(),f=readGroupForm();if(!f.name){toast('Bitte einen Namen eingeben');return}
 closeSheet();await run(()=>updateDoc(doc(fs,'groups',g.id),f));
}
async function leaveGroup(){
 const g=grp();
 await run(async()=>{
  const b=writeBatch(fs);
  for(const x of S.myGoals.filter(x=>(x.groups||[]).includes(g.id))){b.update(doc(fs,'users',me,'goals',x.id),{groups:arrayRemove(g.id)});b.delete(doc(fs,'groups',g.id,'goals',x.id))}
  await b.commit();
  await updateDoc(doc(fs,'groups',g.id),{members:arrayRemove(me),['names.'+me]:deleteField()});
  await updateDoc(doc(fs,'users',me),{groups:arrayRemove(g.id)});
  closeSheet();ui.gid='me';render();
 });
}
async function enablePush(){
 try{
  // Erst fragen (direkt beim Tippen), sonst blockieren manche Browser die Abfrage
  let perm0='Notification' in window?Notification.permission:'none';
  if(perm0==='default'){try{perm0=await Notification.requestPermission()}catch(e){}}
  if(perm0==='denied'){toast('Benachrichtigungen sind für diese App blockiert – bitte in den Einstellungen des Handys erlauben');return}
  if(!(await isSupported())){toast(/iPhone|iPad/.test(navigator.userAgent)?'Erst zum Home-Bildschirm hinzufügen und von dort öffnen':'Dieser Browser unterstützt keine Push-Nachrichten');return}
  if(!self.VAPID_KEY||self.VAPID_KEY.startsWith('HIER')){toast('Der VAPID-Schlüssel fehlt noch in config.js');return}
  const perm=await Notification.requestPermission();if(perm!=='granted'){toast('Benachrichtigungen wurden nicht erlaubt');return}
  const reg=await navigator.serviceWorker.register('./firebase-messaging-sw.js');
  const msg=getMessaging(fbApp);
  const token=await getToken(msg,{vapidKey:self.VAPID_KEY,serviceWorkerRegistration:reg});
  await setDoc(doc(fs,'tokens',me),{tokens:arrayUnion(token),updated:today()},{merge:true});
  updateDoc(doc(fs,'users',me),{lang:self.LANG}).catch(()=>{});
  onMessage(msg,p=>toast((p.notification?.title||'Erinnerung')+': '+(p.notification?.body||'')));
  closeSheet();toast('Erinnerungen aktiviert ✓');
 }catch(e){console.error(e);toast('Aktivieren fehlgeschlagen')}
}

/* ---------- wallpaper ---------- */
function wrap(x,text,max){const words=String(text).split(/\s+/);const lines=[];let l='';for(const w of words){const t=l?l+' '+w:w;if(x.measureText(t).width>max&&l){lines.push(l);l=w}else l=t}if(l)lines.push(l);return lines}
function rr(x,X,Y,W,H,r){x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+W,Y,X+W,Y+H,r);x.arcTo(X+W,Y+H,X,Y+H,r);x.arcTo(X,Y+H,X,Y,r);x.arcTo(X,Y,X+W,Y,r);x.closePath()}
async function makeWall(w,getItems,amt){
 await Promise.all(['24px Anton','600 13px Inter','400 11px Inter','700 10px Inter','italic 14px Gelasio'].map(f=>document.fonts.load(f).catch(()=>0)));
 const W=390,H=844,k=3,c=document.createElement('canvas');c.width=W*k;c.height=H*k;
 const x=c.getContext('2d');x.scale(k,k);
 const sp=v=>{if('letterSpacing' in x)x.letterSpacing=v+'px'};
 const cs=getComputedStyle(document.documentElement),cv=n=>cs.getPropertyValue('--'+n).trim();
 const col=c=>c.startsWith('var(')?cv(c.slice(6,-1)):c;
 const glow=(c,cx,cy,r)=>{const gr=x.createRadialGradient(cx,cy,0,cx,cy,r);gr.addColorStop(0,c);gr.addColorStop(1,'rgba(0,0,0,0)');x.globalAlpha=1;x.fillStyle=gr;x.fillRect(0,0,W,H)};
 let g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,cv('g1'));g.addColorStop(.45,cv('g2'));g.addColorStop(1,cv('g3'));x.fillStyle=g;x.fillRect(0,0,W,H);
 glow(cv('glow1'),W/2,H*1.08,W*.85);
 glow(cv('glow2'),W*.85,0,W*.7);
 const pts=[[0,95],[55,60],[90,78],[150,30],[195,62],[240,40],[300,75],[345,52],[390,70],[390,120],[0,120]];
 x.globalAlpha=.12;{const mg=x.createLinearGradient(0,186,0,306);mg.addColorStop(0,cv('ink'));mg.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=mg}x.beginPath();pts.forEach(([a,b],i)=>x[i?'lineTo':'moveTo'](a,186+b));x.fill();x.globalAlpha=1;
 x.fillStyle=cv('sand');x.font='italic 14px Gelasio, serif';x.textAlign='center';sp(0);
 x.fillText(T('Der Mann, der ich sein will, entsteht in dieser Woche.'),W/2,220);
 let y=248;const L=22,R=W-22,CW=R-L;
 x.textAlign='left';x.fillStyle=cv('ink');x.font='17px Anton, sans-serif';sp(1.5);x.fillText(T('KW '+w.kw).toUpperCase(),L,y+12);
 x.font='600 10.5px Inter, sans-serif';sp(2.2);x.fillStyle=cv('mut');x.textAlign='center';x.fillText(`${dm(w.start)} – ${dm(w.end)}`,W/2,y+11);
 x.textAlign='right';x.fillText(`${T('Woche').toUpperCase()} ${w.idx} / ${w.of}`,R,y+11);x.textAlign='left';
 y+=26;
 const draw=(kind,items,dry)=>{
  const K={...KIND[kind],col:col(KIND[kind].col)},P=14;let h=P;
  if(!dry){x.font='700 9.5px Inter, sans-serif';sp(2.4);x.fillStyle=K.col;x.fillText((T(KIND[kind].label)+(kind==='month'?' '+monthName(w.month):'')).toUpperCase(),L+P,y+h+10);
   if(amt&&amt[kind]){x.font='13px Anton, sans-serif';sp(1);const t=amt[kind]+' €',tw=x.measureText(t).width+16;rr(x,R-P-tw,y+h-2,tw,20,10);x.strokeStyle=K.col;x.lineWidth=1;x.stroke();x.fillText(t,R-P-tw+8,y+h+12.5);}}
  h+=24;
  if(kind==='month'&&items.length===1){
   const it=items[0];x.font='23px Anton, sans-serif';sp(.4);
   const ls=wrap(x,it.text.toUpperCase(),CW-2*P);ls.forEach((l,i)=>{if(!dry){x.fillStyle=cv('ink');x.fillText(l,L+P,y+h+20+i*25)}});h+=ls.length*25+2;
   if(it.sub){x.font='400 11.5px Inter, sans-serif';sp(0);const sl=wrap(x,it.sub,CW-2*P);sl.forEach((l,i)=>{if(!dry){x.fillStyle=cv('mut');x.fillText(l,L+P,y+h+12+i*15.5)}});h+=sl.length*15.5+4}
   const n=Math.min(14,it.target||1),tk=(it.ticks||[]).length;
   if(!dry)for(let i=0;i<n;i++){x.beginPath();x.arc(L+P+8.5+i*24,y+h+12,8.5,0,7);x.strokeStyle=K.col;x.lineWidth=2;x.stroke();if(i<tk){x.fillStyle=K.col;x.fill()}}
   h+=26;
  }else items.forEach((it,j)=>{
   const n=Math.min(14,it.target||1),tk=(it.ticks||[]).length,bw=n*18;
   x.font='600 12.5px Inter, sans-serif';sp(0);const tl=wrap(x,it.text,CW-2*P-bw-10);
   x.font='400 10.5px Inter, sans-serif';const sl=it.sub?wrap(x,it.sub,CW-2*P-bw-10):[];
   const rh=8+tl.length*16+sl.length*13.5+6;
   if(!dry){
    if(j){x.fillStyle=cv('line');x.fillRect(L+P,y+h,CW-2*P,1)}
    x.font='600 12.5px Inter, sans-serif';x.fillStyle=cv('ink');tl.forEach((l,i)=>x.fillText(l,L+P,y+h+19+i*16));
    x.font='400 10.5px Inter, sans-serif';x.fillStyle=cv('mut');sl.forEach((l,i)=>x.fillText(l,L+P,y+h+18+tl.length*16+i*13.5));
    for(let i=0;i<n;i++){const bx=R-P-bw+i*18+3,by=y+h+rh/2-6.5;rr(x,bx,by,13,13,4);x.strokeStyle=K.col;x.lineWidth=1.6;x.stroke();if(i<tk){x.fillStyle=K.col;x.fill()}}
   }
   h+=rh;
  });
  return h+P-4;
 };
 for(const kind of ['month','big','small']){
  const items=getItems(kind);if(!items.length)continue;
  const h=draw(kind,items,true);
  rr(x,L,y,CW,h,16);
  x.fillStyle=cv('card');x.fill();
  if(kind==='month'){const gg=x.createLinearGradient(L,y,R,y+h);gg.addColorStop(0,cv('em'));gg.addColorStop(.7,'rgba(0,0,0,0)');x.save();x.globalAlpha=.28;x.fillStyle=gg;x.fill();x.restore();x.strokeStyle=cv('em')}
  else x.strokeStyle=cv('line');
  x.lineWidth=1;x.stroke();
  draw(kind,items,false);y+=h+8;
 }
 return new Promise(r=>c.toBlob(r,'image/png'));
}
async function wallSheet(){
 const w=curWeek();if(!w)return;
 const gs=Object.values(S.groups);
 openSheet(`<h2>Hintergrundbild</h2><p class="sub">KW ${esc(w.kw)} · alle deine Ziele</p>
 ${gs.length?`<label class="f" for="wpamt">Strafbeträge anzeigen aus</label><select id="wpamt"><option value="">keine Beträge</option>${gs.map(g=>`<option value="${esc(g.id)}" data-u>${esc(g.name)}</option>`).join('')}</select>`:''}
 <p class="empty" id="wpwait">Wird erstellt …</p>
 <div class="pacts"><button class="btn ghost" data-sheet="cancel">Schließen</button><button class="btn pri" data-sheet="wpsave" id="wpsave" disabled>Speichern</button></div>`);
 if(gs.length===1)$('#wpamt').value=gs[0].id;
 await drawWall();
}
async function drawWall(){
 const w=curWeek(),gid=$('#wpamt')?.value,amt=gid&&S.groups[gid]?amounts(S.groups[gid]):null;
 const blob=await makeWall(w,k=>myGoalsFor(w,k),amt);
 const holder=$('#wpwait')||$('#wpimg');if(!holder)return;
 WP.blob=blob;WP.name=`Ziele_KW${w.kw}.png`;
 const img=document.createElement('img');img.id='wpimg';img.alt='Vorschau Hintergrundbild';img.src=URL.createObjectURL(blob);
 holder.replaceWith(img);$('#wpsave').disabled=false;
}

/* ---------- events ---------- */
document.addEventListener('change',e=>{
 if(e.target.id==='wpamt')drawWall();
 if(e.target.id==='thm'){self.applyTheme(e.target.value);if(me)updateDoc(doc(fs,'users',me),{theme:e.target.value}).catch(()=>{});render()}
 if(e.target.id==='lng'){const l=e.target.value;try{localStorage.setItem('lang',l)}catch(err){}
  const fin=()=>location.reload();if(me)updateDoc(doc(fs,'users',me),{lang:l}).then(fin,fin);else fin()}
});
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.tab){ui.tab=d.tab;render();return}
 if(d.gid){ui.gid=d.gid;ui.view=null;if(d.gid==='me'||d.gid==='todo')ui.tab='woche';selectGroup();return}
 if(d.td){toggleTodo(d.td);return}
 if(d.tedit){todoSheet(S.todos.find(t=>t.id===d.tedit));return}
 if(d.view){ui.view=d.view;render();return}
 if(d.wk){const ws=weeksSorted(),i=ws.findIndex(x=>x.id===curWeek().id),n=ws[i+Number(d.wk)];if(n){ui.weekId=n.id;render()}return}
 if(d.g){tick(d.g,Number(d.i));return}
 if(d.edit){goalSheet(null,S.myGoals.find(g=>g.id===d.edit));return}
 if(d.new){goalSheet(d.new);return}
 if(d.kick){if(b.dataset.sure)kickMember(d.kick);else{b.dataset.sure='1';b.textContent='Wirklich?'}return}
 if(d.approve){approveUser(d.approve);return}
 if(d.pwreset){if(b.dataset.sure)adminReset(d.pwreset,d.user);else{b.dataset.sure='1';b.textContent=T('Wirklich?')}return}
 if(d.copy){try{await navigator.clipboard.writeText(d.copy);toast('Kopiert')}catch(e){toast(d.copy)}return}
 if(d.block){if(b.dataset.sure)blockUser(d.block);else{b.dataset.sure='1';b.textContent='Wirklich sperren?'}return}
 if('qd' in d){$('#tdue').value=d.qd===''?'':addDays(today(),Number(d.qd));return}
 if(d.pay){const x=S.g.debts.find(z=>z.id===d.pay);if(x)run(()=>updateDoc(doc(fs,'groups',ui.gid,'debts',x.id),x.paid?{paid:false,paidOn:null}:{paid:true,paidOn:today()}));return}
 switch(d.act){
  case 'login':case 'register':{const u=uname($('#em').value),pw=$('#pw').value;
   if(!validU(u)){toast('Benutzername: 3–30 Zeichen, nur a–z, 0–9, . _ -');return}
   if(pw.length<(d.act==='register'?8:6)){toast('Passwort: mindestens 8 Zeichen');return}
   try{if(d.act==='login')await signInWithEmailAndPassword(auth,u+UDOM,pw);
    else{await createUserWithEmailAndPassword(auth,u+UDOM,pw);try{codeSheet(await setupRecovery(pw),true)}catch(e){console.error(e)}}}catch(err){toast(authMsg(err))}return}
  case 'forgot':forgotSheet();return;
  case 'forgotgo':forgotGo();return;
  case 'rcsheet':rcSheet();return;
  case 'rcgo':rcGo();return;
  case 'pwsheet':pwSheet();return;
  case 'pwsave':changePassword();return;
  case 'delsheet':delSheet();return;
  case 'delall':deleteAccount();return;
  case 'setname':{const n=$('#myName').value.trim();if(!n){toast('Bitte deinen Namen eingeben');return}
   await run(()=>setDoc(doc(fs,'users',me),{name:n,user:(auth.currentUser?.email||'').replace(UDOM,''),groups:S.profile?.groups||[]},{merge:true}));return}
  case 'logout':closeSheet();await signOut(auth);return;
  case 'settings':settingsSheet();return;
  case 'push':enablePush();return;
  case 'testpush':testPush();return;
  case 'groups':groupsSheet();return;
  case 'creategroup':createGroup();return;
  case 'join':joinGroup();return;
  case 'groupset':groupSetSheet();return;
  case 'savegroup':saveGroup();return;
  case 'leave':if(b.dataset.sure)leaveGroup();else{b.dataset.sure='1';b.textContent='Wirklich verlassen?'}return;
  case 'copyinvite':{const g=grp(),t=`Komm in meine Accountability-Gruppe „${g.name}“: ${location.origin+location.pathname} – Code: ${g.code}`;
   try{await navigator.clipboard.writeText(t);toast('Einladung kopiert')}catch(err){try{await navigator.share({text:t})}catch(e2){toast('Code: '+g.code)}}return}
  case 'newtodo':todoSheet();return;
  case 'admin':adminSheet();return;
  case 'newcode':{const g=grp();if(g&&canManage(g)){const c=await run(()=>rotateCode(g));if(c){closeSheet();toast('Neuer Gruppencode: '+c)}}return}
  case 'cleanapproved':await run(async()=>{for(const id of drawAdmin.orphan||[])await deleteDoc(doc(fs,'approved',id))});await drawAdmin2();return;
  case 'cleartodos':if(b.dataset.sure){await run(async()=>{const bt=writeBatch(fs);for(const x of S.todos.filter(t=>t.done))bt.delete(doc(fs,'users',me,'todos',x.id));await bt.commit()})}else{b.dataset.sure='1';b.textContent='Wirklich alle löschen?'}return;
  case 'newweek':weekSheet(false);return;
  case 'editweek':weekSheet(true);return;
  case 'close':closeWeekSheet();return;
  case 'reopen':reopenWeek();return;
  case 'wall':wallSheet();return;
  case 'copyprev':{const ws=weeksSorted(),i=ws.findIndex(x=>x.id===curWeek().id);await copyGoals(ws[i-1],ws[i]);return}
 }
 switch(d.sheet){
  case 'cancel':closeSheet();return;
  case 'tsave':saveTodo(d.id);return;
  case 'tdel':if(b.dataset.sure){closeSheet();run(()=>deleteDoc(doc(fs,'users',me,'todos',d.id)))}else{b.dataset.sure='1';b.textContent='Wirklich löschen?'}return;
  case 'gsave':saveGoal(d.id);return;
  case 'gdel':if(b.dataset.sure){closeSheet();deleteGoal(d.id)}else{b.dataset.sure='1';b.textContent='Wirklich löschen?'}return;
  case 'wsave':saveWeek(!!d.edit);return;
  case 'wdel':if(b.dataset.sure){const w=curWeek();closeSheet();
    await run(async()=>{const bt=writeBatch(fs);for(const g of S.myGoals.filter(g=>g.weekId===w.id)){bt.delete(doc(fs,'users',me,'goals',g.id));for(const x of g.groups||[])if(S.groups[x])bt.delete(doc(fs,'groups',x,'goals',g.id))}bt.delete(doc(fs,'weeks',w.id));await bt.commit()});ui.weekId=null;render()}
   else{b.dataset.sure='1';b.textContent='Woche + meine Ziele löschen?'}return;
  case 'wclose':closeWeek();return;
  case 'nsave':{const n=$('#nn').value.trim();if(n){await run(async()=>{await updateDoc(doc(fs,'users',me),{name:n});for(const g of Object.values(S.groups))await updateDoc(doc(fs,'groups',g.id),{['names.'+me]:n})});toast('Gespeichert');render()}return}
  case 'wpsave':{const f=new File([WP.blob],WP.name,{type:'image/png'});
   try{if(navigator.canShare?.({files:[f]}))await navigator.share({files:[f]});
   else{const a=document.createElement('a');a.href=URL.createObjectURL(WP.blob);a.download=WP.name;document.body.append(a);a.click();a.remove()}}catch(err){}return}
 }
});
$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet')closeSheet()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});

/* ---------- data ---------- */
function openPending(){const inv=pending.invite;pending.gid=null;pending.invite=false;if(inv)setTimeout(groupSetSheet,0)}
function selectGroup(){
 gUnsubs.splice(0).forEach(f=>f());
 S.g={gid:ui.gid,goals:[],debts:[],closed:{},loaded:{}};
 if(ui.gid==='me'||ui.gid==='todo'){render();return}
 const gid=ui.gid;
 for(const c of ['goals','debts','closed'])gUnsubs.push(onSnapshot(collection(fs,'groups',gid,c),s=>{
  if(S.g.gid!==gid)return;
  const arr=s.docs.map(x=>({...x.data(),id:x.id}));
  S.g[c]=c==='closed'?Object.fromEntries(arr.map(a=>[a.id,a])):arr;S.g.loaded[c]=1;render();
 },e=>{console.error(e);toast('Gruppe konnte nicht geladen werden')}));
 render();
}
function syncPrefs(){
 const p=S.profile;if(!p)return;
 if(p.theme&&p.theme!==self.THEME)self.applyTheme(p.theme);
 if(p.lang&&p.lang!==self.LANG){try{localStorage.setItem('lang',p.lang);if(localStorage.getItem('lang')===p.lang){location.reload();return}}catch(e){}}
 if(!p.lang&&me)updateDoc(doc(fs,'users',me),{lang:self.LANG}).catch(()=>{});
}
function subscribe(){
 unsubs.splice(0).forEach(f=>f());S.mainOn=false;
 unsubs.push(onSnapshot(doc(fs,'approved',me),s=>{
  S.approved=s.exists();
  if(isAdmin()&&!s.exists())setDoc(doc(fs,'approved',me),{at:today(),by:me}).catch(e=>console.error(e));
  if((S.approved||isAdmin())&&!S.mainOn)subscribeMain();
  if(!S.approved&&!isAdmin()&&S.mainOn){S.mainOn=false;subscribe();return}
  render();
 },e=>{console.error(e);S.approved=false;render()}));
 unsubs.push(onSnapshot(doc(fs,'users',me),s=>{S.profile=s.exists()?s.data():null;S.profileLoaded=true;syncPrefs();render()},e=>{console.error(e);S.profileLoaded=true;render()}));
}
function subscribeMain(){
 S.mainOn=true;
 unsubs.push(onSnapshot(query(collection(fs,'groups'),where('members','array-contains',me)),s=>{
  S.groups={};s.docs.forEach(x=>S.groups[x.id]={...x.data(),id:x.id});S.groupsLoaded=true;
  if(pending.gid&&S.groups[pending.gid])openPending();
  if(ui.gid!=='me'&&S.g.gid!==ui.gid)selectGroup();else render();
 },e=>console.error(e)));
 unsubs.push(onSnapshot(collection(fs,'weeks'),s=>{S.weeks=s.docs.map(x=>({...x.data(),id:x.id}));S.weeksLoaded=true;render()},e=>console.error(e)));
 unsubs.push(onSnapshot(collection(fs,'users',me,'todos'),s=>{S.todos=s.docs.map(x=>({...x.data(),id:x.id}));render()},e=>console.error(e)));
 unsubs.push(onSnapshot(collection(fs,'users',me,'goals'),s=>{S.myGoals=s.docs.map(x=>({...x.data(),id:x.id}));render()},e=>console.error(e)));
}
const fbApp=initializeApp(self.FIREBASE_CONFIG);
const auth=getAuth(fbApp);
let fs;
try{fs=initializeFirestore(fbApp,{localCache:persistentLocalCache()})}catch(e){fs=getFirestore(fbApp)}
onAuthStateChanged(auth,u=>{
 unsubs.splice(0).forEach(f=>f());gUnsubs.splice(0).forEach(f=>f());
 Object.assign(S,{approved:null,profile:null,profileLoaded:false,groups:{},groupsLoaded:false,weeks:[],weeksLoaded:false,myGoals:[],todos:[],names:{},g:{gid:null,goals:[],debts:[],closed:{},loaded:{}}});
 Object.assign(ui,{gid:'me',tab:'woche',view:null});
 if(!u){me=null;authState='out';render();return}
 me=u.uid;authState='in';subscribe();render();
});
if('serviceWorker' in navigator)navigator.serviceWorker.register('./firebase-messaging-sw.js').catch(()=>{});
ready=true;render();
}
