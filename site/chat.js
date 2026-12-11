/* DevPixel chat engine, shared by both pages.
   The page defines window.DP = { act(action,label), rerender() } for navigation (go:/p:/back). */
const LOGO='work/assets/Logo%20Final.svg';
const $=id=>document.getElementById(id);
const ARROW='<i class="ph ph-arrow-right"></i>';
const BACK='<i class="ph ph-arrow-left"></i>';
const thread=$('thread'), body=$('ctxBody'), sugg=$('sugg');

/* a follow-up: questions are plain, navigation is gold with an arrow */
const chip=([l,a])=>{const nav=!a.startsWith('q:'); return `<button class="chip ${nav?'go':''}" data-a="${a}" data-l="${l}">${l}${nav?ARROW:''}</button>`;};
const chips=acts=>acts&&acts.length?`<div class="chips">${acts.map(chip).join('')}</div>`:'';

/* context + the follow-up strip above the input. Questions already asked in this chat are left out. */
const asked=new Set();
let swapT=null;
function render(html,acts){
  body.classList.add('swap'); sugg.classList.add('swap'); clearTimeout(swapT);
  swapT=setTimeout(()=>{body.innerHTML=html; sugg.innerHTML=(acts||[]).filter(([,a])=>!asked.has(a)).map(chip).join('');
    body.classList.remove('swap'); sugg.classList.remove('swap'); body.parentElement.scrollTop=0;},200);
}

/* once a conversation starts, the context folds to its title so the thread has room */
const ctxEl=document.querySelector('.ctx'), tg=$('ctxTg');
function setCompact(c){ctxEl.classList.toggle('compact',c); tg.setAttribute('aria-expanded',String(!c)); tg.setAttribute('aria-label',c?'Show details':'Hide details');}
tg.addEventListener('click',e=>{e.stopPropagation(); setCompact(!ctxEl.classList.contains('compact'));});
ctxEl.addEventListener('click',e=>{if(ctxEl.classList.contains('compact')&&!e.target.closest('.prog')) setCompact(false);});

/* thread */
function emptyState(){thread.innerHTML='<div class="empty"><i class="ph ph-chat-circle"></i><b>Ask me anything</b>Or pick a question below.</div>';
  asked.clear(); ctxEl.classList.remove('has-chat'); setCompact(false);}
function add(el){const e=thread.querySelector('.empty'); if(e) e.remove(); thread.appendChild(el); thread.scrollTop=thread.scrollHeight;
  if(!ctxEl.classList.contains('has-chat')){ctxEl.classList.add('has-chat'); setCompact(true);}}
function userMsg(t){const d=document.createElement('div');d.className='m me';d.textContent=t;add(d);}
/* an answer gets the devpixel.com actions under it: copy and report on the left, where to go next on the right */
const COPY='<i class="ph ph-copy"></i>';
function aiMsg(html,acts,isAnswer){const d=document.createElement('div');d.className='m ai';
  const go=(acts||[]).map(chip).join('');
  d.innerHTML=`<span class="av"><img src="${LOGO}" alt=""></span><div class="tx"><div class="ans">${html}</div>${isAnswer
    ?`<div class="acts"><button class="act-c" type="button" data-copy data-tip="Copy" aria-label="Copy answer">${COPY}</button><button class="act-r" type="button" data-report><i class="ph ph-flag"></i>Report</button>${go?`<span class="acts-go">${go}</span>`:''}</div>`
    :chips(acts)}</div>`;add(d);}
function copyText(t,btn){
  const done=()=>{btn.innerHTML='<i class="ph ph-check"></i>'; btn.dataset.tip='Copied'; setTimeout(()=>{btn.innerHTML=COPY; btn.dataset.tip='Copy';},1600);};
  const fallback=()=>{const a=document.createElement('textarea'); a.value=t; a.setAttribute('readonly',''); a.style.cssText='position:fixed;top:0;opacity:0';
    document.body.appendChild(a); a.select(); try{document.execCommand('copy'); done();}catch(e){} a.remove();};
  if(navigator.clipboard&&window.isSecureContext) navigator.clipboard.writeText(t).then(done,fallback); else fallback();}
const goLabel=go=>go.startsWith('p:')?`Show me ${P[go.slice(2)].name}`:'Take me there';
function answer(text,key){
  if(!key){const r=ROUTES.find(([re])=>re.test(text)); key=r&&r[1];}
  const t=document.createElement('div');t.className='m ai';t.innerHTML=`<span class="av"><img src="${LOGO}" alt=""></span><div class="typing"><i></i><i></i><i></i></div>`;add(t);
  setTimeout(()=>{t.remove(); const qa=QA[key];
    const go=qa&&qa.go&&!(window.DP.here&&qa.go==='p:'+window.DP.here())?qa.go:null; /* no "Show me X" when X is already open */
    qa?aiMsg(qa.a,go?[[goLabel(go),go]]:null,true):aiMsg(`I don't have a page on that yet. Want me to pass your question to the team?`,[['Yes, get in touch','go:contact']],true);},750);
}
function ask(label,key){setMin(false,'full'); if(isPhone()) setDetent('full');
  if(key){asked.add('q:'+key); const c=sugg.querySelector(`[data-a="q:${key}"]`); if(c) c.remove();}
  userMsg(label); answer(label,key);}

/* live previews: scale 1440px designs to their frame */
function fit(){document.querySelectorAll('.screen .vp').forEach(v=>{const f=v.querySelector('iframe'); if(f) f.style.transform=`scale(${v.clientWidth/1440})`;});}
addEventListener('resize',fit);
document.querySelector('.show').addEventListener('transitionend',fit);

/* Phones and small tablets: no side-by-side panel. The page takes the full width and Pix.ai is docked at the
   bottom as a bar (a mini player). While the page moves the bar shrinks to a small "Ask Pix.ai" pill; when the
   reader stops it opens again with one line about what they've stopped on. Tap or swipe it up and it opens as a
   sheet over the page (body.sheet). The sheet has two heights: a three-quarter "look" (body.half) for a quick read
   with the page still showing above it, and full height for chatting. Asking or typing goes full; the handle
   drags between them. Desktop's minimise state (body.min) isn't used there. */
const phoneMQ=matchMedia('(max-width: 900px)');
const isPhone=()=>phoneMQ.matches;
const B=document.body, chatEl=document.querySelector('.chat'), head=chatEl.querySelector('.ch-h');
const sheetOpen=()=>B.classList.contains('sheet');
const vv=window.visualViewport;
const viewH=()=>vv?vv.height:innerHeight;

/* sheet heights. Changes animate only while .anim is on, so the keyboard opening doesn't drag the sheet around. */
let animT=null;
function animOn(){chatEl.classList.add('anim'); clearTimeout(animT); animT=setTimeout(()=>chatEl.classList.remove('anim'),560);}
function setDetent(d){const half=d==='half';
  if(!sheetOpen()){chatEl.classList.add('drag'); B.classList.toggle('half',half); void chatEl.offsetHeight; chatEl.classList.remove('drag'); return;}
  if(B.classList.contains('half')===half&&!half) return;
  animOn(); B.classList.toggle('half',half);}

/* minimise: the toggle stays top-right in both states. On phones the same call opens or closes the sheet;
   it opens as a quick look unless there's a conversation to come back to. */
function setMin(m,d){
  if(isPhone()){if(!m&&!sheetOpen()) setDetent(d||(thread.querySelector('.m')?'full':'half'));
    B.classList.toggle('sheet',!m); if(m&&chatEl.contains(document.activeElement)) document.activeElement.blur(); return;}
  B.classList.toggle('min',m); try{localStorage.setItem('dp-chat-min',m?'1':'0')}catch(e){}}
$('minBtn').addEventListener('click',()=>{setFull(false); setMin(true);});

/* on a phone the sheet covers the page: close it first, then move the page */
function closeThen(fn){if(sheetOpen()){setMin(true); setTimeout(fn,380);} else fn();}

/* full-page chat (desktop). On phones this opens the sheet at full height. */
const isFull=()=>B.classList.contains('full');
function setFull(f){
  if(isPhone()){setMin(!f,'full'); f=false;}
  else{B.classList.toggle('full',f); const b=$('fullBtn');
    b.innerHTML=`<i class="ph ${f?'ph-arrows-in-simple':'ph-arrows-out-simple'}"></i>`; b.dataset.tip=f?'Exit full screen':'Full screen';
    b.setAttribute('aria-label',b.dataset.tip); if(f) setMin(false);}
  if(location.hash==='#chat'&&!f) history.replaceState(null,'',location.pathname+location.search);}
$('fullBtn').addEventListener('click',()=>setFull(!isFull()));
addEventListener('keydown',e=>{if(e.key!=='Escape') return; if(sheetOpen()) setMin(true); else if(isFull()) setFull(false);});

/* the docked bar: one line about what the reader has stopped on (pages call bar(name,note)).
   A new line gets one pass of gold light around the rim; otherwise the bar sits still. */
const L=$('launch'), lCtx=$('lCtx'), lName=$('lName'), lNote=$('lNote');
let barT=null;
function glint(){if(!isPhone()) return; L.classList.remove('fresh'); void L.offsetWidth; L.classList.add('fresh');}
function bar(name,note){note=note||'';
  if(lName.textContent===name&&lNote.textContent===note) return;
  const first=!lNote.textContent;
  if(first||sheetOpen()||B.classList.contains('moving')){lName.textContent=name; lNote.textContent=note; if(!sheetOpen()) glint(); return;}
  lCtx.classList.add('swap'); clearTimeout(barT);
  barT=setTimeout(()=>{lName.textContent=name; lNote.textContent=note; lCtx.classList.remove('swap'); glint();},220);}
L.addEventListener('click',()=>setMin(false));
/* swipe the bar up to open, like a mini player */
let ly0=null;
L.addEventListener('pointerdown',e=>{if(!isPhone()) return; ly0=e.clientY; L.setPointerCapture(e.pointerId);});
L.addEventListener('pointermove',e=>{if(ly0!==null&&ly0-e.clientY>24){ly0=null; setMin(false);}});
L.addEventListener('pointerup',()=>{ly0=null;}); L.addEventListener('pointercancel',()=>{ly0=null;});
/* while the page moves, the bar shrinks out of the way; it opens again just after the page's own stop check */
let mvT=null, lastY=scrollY;
addEventListener('scroll',()=>{if(!isPhone()||sheetOpen()||Math.abs(scrollY-lastY)<6) return; lastY=scrollY;
  B.classList.add('moving'); clearTimeout(mvT); mvT=setTimeout(()=>{B.classList.remove('moving'); lastY=scrollY;},320);},{passive:true});

/* switch between the two layouts (load, rotate, resize) */
function applyMode(){const ph=isPhone(), b=$('minBtn');
  B.classList.remove('sheet','half','moving');
  if(ph) B.classList.remove('min','full');
  else{let m=false; try{m=localStorage.getItem('dp-chat-min')==='1'}catch(e){} B.classList.toggle('min',m);}
  b.innerHTML=`<i class="ph ${ph?'ph-x':'ph-sidebar-simple'}"></i>`; b.dataset.tip=ph?'Close':'Minimise'; b.setAttribute('aria-label',ph?'Close Pix.ai':'Minimise chat');
  const t=$('q'); t.dataset.ph=t.dataset.ph||t.placeholder; t.placeholder=ph&&t.dataset.short||t.dataset.ph;}
applyMode();
phoneMQ.addEventListener('change',()=>{applyMode(); fit();});
if(location.hash==='#chat') setFull(true);

/* sheet handle: drag up for full height, down for the quick look or to close. Tap the dimmed page to close. */
let dy0=null, dy=0, h0=0;
head.addEventListener('pointerdown',e=>{if(!sheetOpen()||e.target.closest('button')) return; dy0=e.clientY; dy=0; h0=chatEl.offsetHeight; chatEl.classList.add('drag'); head.setPointerCapture(e.pointerId);});
head.addEventListener('pointermove',e=>{if(dy0===null) return; dy=e.clientY-dy0;
  if(dy>=0){chatEl.style.setProperty('--dy',dy+'px'); chatEl.style.removeProperty('--shd');}
  else{chatEl.style.removeProperty('--dy'); chatEl.style.setProperty('--shd',Math.min(h0-dy,viewH()-10)+'px');}});
const dragEnd=()=>{if(dy0===null) return; dy0=null; const half=B.classList.contains('half');
  animOn(); chatEl.classList.remove('drag'); chatEl.style.removeProperty('--dy'); chatEl.style.removeProperty('--shd');
  if(dy<-40) setDetent('full');
  else if(dy>80){if(!half&&dy<h0*.4) setDetent('half'); else setMin(true);}};
head.addEventListener('pointerup',dragEnd); head.addEventListener('pointercancel',dragEnd);
B.addEventListener('click',e=>{if(e.target===B&&sheetOpen()) setMin(true);});

/* keep the sheet inside the visible area when the on-screen keyboard is up */
function vfit(){if(!vv) return; chatEl.style.setProperty('--vvh',Math.round(vv.height)+'px'); chatEl.style.setProperty('--vvt',Math.round(vv.offsetTop)+'px');}
if(vv){vv.addEventListener('resize',vfit); vv.addEventListener('scroll',vfit); vfit();}

/* events */
chatEl.addEventListener('click',e=>{
  const cp=e.target.closest('[data-copy]'); if(cp){copyText(cp.closest('.tx').querySelector('.ans').innerText.trim(),cp); return;}
  const rp=e.target.closest('[data-report]'); if(rp){rp.disabled=true; rp.innerHTML='<i class="ph ph-check"></i>Reported'; return;}
  const b=e.target.closest('[data-a]'); if(!b) return; const a=b.dataset.a;
  if(a.startsWith('q:')) ask(b.dataset.l,a.slice(2));
  else if(a.startsWith('go:')&&sheetOpen()) closeThen(()=>window.DP.act(a,b.dataset.l));
  else if(a.startsWith('go:')&&isFull()){setFull(false); setTimeout(()=>window.DP.act(a,b.dataset.l),420);}
  else window.DP.act(a,b.dataset.l);});
document.querySelector('.show').addEventListener('click',e=>{
  const a=e.target.closest('[data-ask]'); if(a){ask(a.dataset.ask,a.dataset.q); return;}
  if(e.target.closest('[data-open-chat]')){const ph=isPhone(); setMin(false); setFull(true); if(!ph) setTimeout(()=>q.focus(),450);} /* on touch, show the questions before the keyboard */
});
const q=$('q'), send=$('send');
const grow=()=>{q.style.height='auto'; q.style.height=Math.min(q.scrollHeight,140)+'px';};
q.addEventListener('input',()=>{send.disabled=!q.value.trim(); grow();});
q.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('f').requestSubmit();}});
q.addEventListener('focus',()=>{if(isPhone()&&B.classList.contains('half')) setDetent('full');});   /* typing needs the full sheet */
$('f').addEventListener('submit',e=>{e.preventDefault();const v=q.value.trim();if(!v)return;q.value='';q.style.height='';send.disabled=true;userMsg(v);answer(v);});
$('newChat').addEventListener('click',()=>{emptyState(); window.DP.rerender(); q.focus();});
emptyState();

/* site menu (phones): a short list of internal links under the header */
const menuBtn=$('menuBtn'), menu=$('menu');
function setMenu(o){menu.classList.toggle('open',o); menuBtn.setAttribute('aria-expanded',String(o)); menuBtn.innerHTML=`<i class="ph ${o?'ph-x':'ph-list'}"></i>`;}
menuBtn.addEventListener('click',e=>{e.stopPropagation(); setMenu(!menu.classList.contains('open'));});
document.addEventListener('click',e=>{if(menu.classList.contains('open')&&!menu.contains(e.target)) setMenu(false);});
addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.classList.contains('open')) setMenu(false);});
addEventListener('scroll',()=>{if(menu.classList.contains('open')) setMenu(false);},{passive:true});

/* reveal sections as they scroll in */
const rvo=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in'); rvo.unobserve(e.target);}}),{rootMargin:'0px 0px -8% 0px'});
document.querySelectorAll('.rv').forEach(el=>rvo.observe(el));
