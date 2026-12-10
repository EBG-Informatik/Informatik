{
// Kern: Enigma I mit Walzen I bis V, Umkehrwalze B und C, Ringstellung und Steckerbrett
const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const ROT={I:['EKMFLGDQVZNTOWYHXUSPAIBRCJ','Q'],II:['AJDKSIRUXBLHWTMCQGZNPYFVOE','E'],III:['BDFHJLCPRTXVZNYEIWGAKMUSQO','V'],IV:['ESOVPZJAYQUIRHXLNFTGKDCMWB','J'],V:['VZBRGITYUPSDNHLXAWMJQOFECK','Z']};
const UKW={B:'YRUHQSLDPXNGOKMIEBFZCWVJAT',C:'FVPJIAOYEDRZXWGCTKUQSBNMHL'};
const ix=c=>A.indexOf(c),md=n=>((n%26)+26)%26;
function fw(r,c){const s=r.pos-r.ring;return md(ix(ROT[r.w][0][md(c+s)])-s)}
function bw(r,c){const s=r.pos-r.ring;return md(ROT[r.w][0].indexOf(A[md(c+s)])-s)}
const atNotch=r=>A[r.pos]===ROT[r.w][1];
function step(R){const[L,M,Rr]=R;if(atNotch(M)){M.pos=md(M.pos+1);L.pos=md(L.pos+1)}else if(atNotch(Rr))M.pos=md(M.pos+1);Rr.pos=md(Rr.pos+1)}
function press(st,c){step(st.rot);const[L,M,R]=st.rot,p=st.plug;
  const k=c,s=p[k],r=fw(R,s),m=fw(M,r),l=fw(L,m),u=ix(UKW[st.ukw][l]),l2=bw(L,u),m2=bw(M,l2),r2=bw(R,m2),o=p[r2];
  return{k,s,r,m,l,u,l2,m2,r2,o}}

const st={rot:[{w:'I',ring:0,pos:0},{w:'II',ring:0,pos:0},{w:'III',ring:0,pos:0}],ukw:'B',plug:[...Array(26).keys()]};
let last=null,hist=[],tin='',tout='';
const $=id=>document.getElementById(id);
const QW=['QWERTZUIO','ASDFGHJK','PYXCVBNML'];

// Walzen
function drawRots(){
  $('rots').innerHTML=st.rot.map((r,i)=>{
    let lt='';for(let d=-3;d<=3;d++){const ch=A[md(r.pos+d)];lt+=`<div class="lt${d===0?' cur':''}${ch===ROT[r.w][1]?' nt':''}" style="top:${60+d*30}px">${ch}</div>`}
    return`<div class="rot"><div class="nm">${['Links','Mitte','Rechts'][i]} · ${r.w}</div>
    <button type="button" class="arr" data-i="${i}" data-d="-1" aria-label="Walze ${i+1} zurück">▲</button>
    <div class="drum"><div class="win"></div>${lt}</div>
    <button type="button" class="arr" data-i="${i}" data-d="1" aria-label="Walze ${i+1} vor">▼</button></div>`}).join('');
  syncSet();
}
$('rots').addEventListener('click',e=>{const b=e.target.closest('.arr');if(!b)return;const r=st.rot[+b.dataset.i];r.pos=md(r.pos+ +b.dataset.d);hist=[];last=null;refresh()});

// Lampen und Tasten
$('lamps').innerHTML=QW.map(r=>`<div class="row">${[...r].map(c=>`<div class="lamp" id="L${c}">${c}</div>`).join('')}</div>`).join('');
$('keys').innerHTML=QW.map(r=>`<div class="row">${[...r].map(c=>`<button type="button" class="key" data-c="${c}" aria-label="Taste ${c}">${c}</button>`).join('')}</div>`).join('');
function flash(c){const k=document.querySelector(`.key[data-c="${c}"]`);if(!k)return;k.classList.add('dn');setTimeout(()=>k.classList.remove('dn'),120)}
$('keys').addEventListener('pointerdown',e=>{const b=e.target.closest('.key');if(!b)return;e.preventDefault();type(b.dataset.c);flash(b.dataset.c)});

function type(ch){
  hist.push({pos:st.rot.map(r=>r.pos),tin,tout});if(hist.length>500)hist.shift();
  last=press(st,ix(ch));tin+=ch;tout+=A[last.o];refresh();
}
function undo(){const h=hist.pop();if(!h)return;st.rot.forEach((r,i)=>r.pos=h.pos[i]);tin=h.tin;tout=h.tout;last=null;refresh()}
document.addEventListener('keydown',e=>{
  if(e.target.matches('input,textarea,select')||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='Backspace'){e.preventDefault();undo();return}
  const c=e.key.toUpperCase();if(c.length===1&&ix(c)>=0){e.preventDefault();type(c);flash(c)}
});

// Diagramm
const svg=$('svg');
function drawDiag(){
  const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;
  const small=W<520,top=26,rh=(H-top-6)/26,y=i=>top+rh*i+rh/2;
  const cols=['UKW','Links','Mitte','Rechts','Stecker','Taste'];
  const gap=small?10:22,cw=(W-gap*5)/6,x=k=>k*(cw+gap);
  const fs=Math.min(13,rh*.78,cw/2.6);
  let o='';
  const css=getComputedStyle(svg),farbe=n=>css.getPropertyValue(n).trim();
  const ink=farbe('--enigma-tinte'),line=farbe('--border'),mut=farbe('--enigma-grau'),hin=farbe('--enigma-hinweg'),rueck=farbe('--enigma-rueckweg');
  const font='system-ui, sans-serif';
  cols.forEach((n,k)=>{
    const lbl=k>=1&&k<=3?(small?st.rot[k-1].w:n+' '+st.rot[k-1].w):n;
    o+=`<text x="${x(k)+cw/2}" y="16" text-anchor="middle" font-size="${small?12:14}" font-weight="600" fill="${mut}" font-family="${font}">${lbl}</text>`;
    o+=`<rect x="${x(k)}" y="${top}" width="${cw}" height="${rh*26}" rx="6" fill="none" stroke="${line}"/>`;
  });
  // feine Verdrahtung
  for(let k=1;k<=3;k++){const r=st.rot[k-1];for(let i=0;i<26;i++){const j=fw(r,i);o+=`<line x1="${x(k)+cw}" y1="${y(i)}" x2="${x(k)}" y2="${y(j)}" stroke="${ink}" stroke-opacity=".3" stroke-width="1.2"/>`}}
  for(let i=0;i<26;i++){const j=ix(UKW[st.ukw][i]);if(i<j){const cx=x(0)+cw-Math.max(8,(j-i)/26*cw*.9);o+=`<path d="M${x(0)+cw} ${y(i)} C${cx} ${y(i)},${cx} ${y(j)},${x(0)+cw} ${y(j)}" fill="none" stroke="${ink}" stroke-opacity=".3" stroke-width="1.2"/>`}}
  for(let i=0;i<26;i++)if(st.plug[i]>i)o+=`<line x1="${x(4)+cw}" y1="${y(i)}" x2="${x(4)}" y2="${y(st.plug[i])}" stroke="${ink}" stroke-opacity=".5" stroke-width="1.2"/>`;
  // Stromweg
  if(last){const P=last;
    const seg=(pts,c)=>`<polyline points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${small?2.4:3}" stroke-linejoin="round" stroke-linecap="round"/>`;
    const fwdPts=[[x(5)+cw,y(P.k)],[x(5),y(P.k)],[x(4)+cw,y(P.k)],[x(4),y(P.s)],[x(3)+cw,y(P.s)],[x(3),y(P.r)],[x(2)+cw,y(P.r)],[x(2),y(P.m)],[x(1)+cw,y(P.m)],[x(1),y(P.l)],[x(0)+cw,y(P.l)]];
    const backPts=[[x(0)+cw,y(P.u)],[x(1),y(P.u)],[x(1)+cw,y(P.l2)],[x(2),y(P.l2)],[x(2)+cw,y(P.m2)],[x(3),y(P.m2)],[x(3)+cw,y(P.r2)],[x(4),y(P.r2)],[x(4)+cw,y(P.o)],[x(5),y(P.o)],[x(5)+cw,y(P.o)]];
    const cx=x(0)+cw*.25;
    o+=seg(backPts,rueck)+seg(fwdPts,hin);
    o+=`<path d="M${x(0)+cw} ${y(P.l)} C${cx} ${y(P.l)},${cx} ${y(P.u)},${x(0)+cw} ${y(P.u)}" fill="none" stroke="${hin}" stroke-width="${small?2.4:3}"/>`;
  }
  // Buchstaben
  for(let k=0;k<6;k++)for(let i=0;i<26;i++){
    let ch=A[i],fill=ink,wt=500;
    if(k>=1&&k<=3){ch=A[md(i+st.rot[k-1].pos)];if(i===0){wt=700}}
    if(last&&k===5&&i===last.k){fill=hin;wt=700}
    if(last&&k===5&&i===last.o){fill=rueck;wt=700}
    const cxp=k>=1&&k<=3?x(k)+cw/2:(k===0?x(k)+cw*.72:x(k)+cw/2);
    o+=`<text x="${cxp}" y="${y(i)+fs*.36}" text-anchor="middle" font-size="${fs}" font-weight="${wt}" fill="${fill}" font-family="${font}">${ch}</text>`;
  }
  svg.innerHTML=o;
}
new ResizeObserver(drawDiag).observe(svg);

// Einstellungen
function buildSet(){
  let h='<div></div><div class="h">Links</div><div class="h">Mitte</div><div class="h">Rechts</div><span>Walze</span>';
  for(let i=0;i<3;i++)h+=`<select id="w${i}" aria-label="Walze ${i+1}">${Object.keys(ROT).map(k=>`<option>${k}</option>`).join('')}</select>`;
  h+='<span>Ring</span>';
  for(let i=0;i<3;i++)h+=`<select id="g${i}" aria-label="Ringstellung ${i+1}">${[...A].map((c,j)=>`<option value="${j}">${c} (${String(j+1).padStart(2,'0')})</option>`).join('')}</select>`;
  h+='<span>Start</span>';
  for(let i=0;i<3;i++)h+=`<select id="p${i}" aria-label="Walzenstellung ${i+1}">${[...A].map((c,j)=>`<option value="${j}">${c}</option>`).join('')}</select>`;
  $('set').innerHTML=h;
}
buildSet();
function syncSet(){st.rot.forEach((r,i)=>{$('w'+i).value=r.w;$('g'+i).value=r.ring;$('p'+i).value=r.pos});$('ukw').value=st.ukw}
$('set').addEventListener('change',e=>{const id=e.target.id,i=+id[1],v=e.target.value,r=st.rot[i];
  if(id[0]==='w')r.w=v;else if(id[0]==='g')r.ring=+v;else r.pos=+v;hist=[];last=null;refresh()});
$('ukw').addEventListener('change',e=>{st.ukw=e.target.value;last=null;refresh()});
function parsePlug(s){const p=[...Array(26).keys()],used=new Set(),t=s.toUpperCase().replace(/[^A-Z]/g,' ').trim();
  if(!t)return{p};const pr=t.split(/\s+/);
  for(const x of pr){if(x.length!==2)return{e:`„${x}“ ist kein Buchstabenpaar.`};const[a,b]=[ix(x[0]),ix(x[1])];
    if(a===b)return{e:`${x[0]} kann nicht mit sich selbst verbunden werden.`};
    if(used.has(a)||used.has(b))return{e:`Ein Buchstabe aus ${x} ist schon gesteckt.`};used.add(a);used.add(b);p[a]=b;p[b]=a}
  return{p}}
$('plug').addEventListener('input',e=>{const r=parsePlug(e.target.value);$('err').textContent=r.e||'';if(r.p){st.plug=r.p;last=null;refresh()}});
$('bStd').addEventListener('click',()=>{st.rot=[{w:'I',ring:0,pos:0},{w:'II',ring:0,pos:0},{w:'III',ring:0,pos:0}];st.ukw='B';st.plug=[...Array(26).keys()];$('plug').value='';$('err').textContent='';hist=[];last=null;refresh()});
$('bRnd').addEventListener('click',()=>{const ks=Object.keys(ROT).sort(()=>Math.random()-.5);const R=()=>Math.floor(Math.random()*26);
  st.rot=[0,1,2].map(i=>({w:ks[i],ring:R(),pos:R()}));st.ukw=Math.random()<.5?'B':'C';
  const l=[...A].sort(()=>Math.random()-.5),pairs=[];for(let i=0;i<20;i+=2)pairs.push(l[i]+l[i+1]);$('plug').value=pairs.join(' ');st.plug=parsePlug($('plug').value).p;$('err').textContent='';hist=[];last=null;refresh()});

// Text
$('bRun').addEventListener('click',()=>{for(const c of $('inp').value.toUpperCase().replace(/Ä/g,'AE').replace(/Ö/g,'OE').replace(/Ü/g,'UE').replace(/ß/g,'SS'))if(ix(c)>=0)type(c)});
$('bUndo').addEventListener('click',undo);
$('bClr').addEventListener('click',()=>{tin='';tout='';hist=[];last=null;refresh()});
$('bCopy').addEventListener('click',async()=>{const b=$('bCopy');try{await navigator.clipboard.writeText(grp(tout));b.textContent='Kopiert'}catch{b.textContent='Kopieren nicht möglich'}setTimeout(()=>b.textContent='Ausgabe kopieren',1500)});
const grp=s=>s.replace(/(.{5})/g,'$1 ').trim();

function refresh(){
  drawRots();drawDiag();
  document.querySelectorAll('.lamp.on').forEach(l=>l.classList.remove('on'));
  if(last){$('L'+A[last.o]).classList.add('on');
    $('msg').innerHTML=`Taste <b>${A[last.k]}</b> → Lampe <b>${A[last.o]}</b>`;
    const P=last,a=i=>A[i];
    $('path').textContent=`${a(P.k)} → Stecker ${a(P.s)} → R ${a(P.r)} → M ${a(P.m)} → L ${a(P.l)} → UKW ${a(P.u)} → L ${a(P.l2)} → M ${a(P.m2)} → R ${a(P.r2)} → Stecker ${a(P.o)}`;
  }else{$('msg').textContent='Drücke eine Taste';$('path').textContent=''}
  $('tin').textContent=grp(tin);$('tout').textContent=grp(tout);
}
refresh();
}

// Aufgaben
document.querySelectorAll('.exercise').forEach(formular => {
  const feld = formular.querySelector('input');
  const rueckmeldung = formular.querySelector('.feedback');
  formular.addEventListener('submit', ereignis => {
    ereignis.preventDefault();
    const antwort = feld.value.replace(/[\s.]/g, '').toUpperCase();
    const weitere = JSON.parse(formular.dataset.weitereLoesungen || '{}');
    const hinweise = JSON.parse(formular.dataset.hinweise || '{}');
    const richtig = antwort === formular.dataset.loesung || antwort in weitere;
    rueckmeldung.textContent = antwort in weitere
      ? weitere[antwort]
      : richtig
        ? (formular.dataset.erklaerung || 'Richtig!')
        : (hinweise[antwort] || 'Prüfe deine Antwort noch einmal.');
    rueckmeldung.dataset.result = richtig ? 'correct' : 'retry';
  });
  feld.addEventListener('input', () => {
    rueckmeldung.textContent = '';
  });
});
