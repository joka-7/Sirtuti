import { cleanRecord, cleanQuote, cleanBiz, priceQuote, rateToDisplay, rateFromDisplay, wallArea, isConflict, isExpiredTrash, newId, layoutOpenings, cleanPhoto, photoIds, HINGE, OUTWARD, GUESS, FORMAT, keepFields, CURRENCIES, SETTINGS_ID, TRASH_DAYS } from './model.js';
import { photoDb, shrink, photoBytes } from './photos.js';
import { toBoard, toPicture, lean, calibrate, corners } from './trace.js';

/* ---------- language ---------- */
const LANG=(()=>{try{const v=localStorage.getItem('sirtuti.lang');if(v==='he'||v==='en'||v==='fr')return v;
  if(localStorage.getItem('sketcher.v1'))return 'he';}catch(e){}           // existing users keep Hebrew
  const n=(navigator.language||'').toLowerCase();
  return n.startsWith('he')||n.startsWith('iw')?'he':n.startsWith('fr')?'fr':'en';})();
const DICT=LANG==='he'?null:((window.SIRTUTI_I18N||{})[LANG]||null);
const tt=s=>(DICT&&DICT[s]!=null)?DICT[s]:s;
const RTL=LANG==='he';
document.documentElement.lang=LANG; document.documentElement.dir=RTL?'rtl':'ltr';
document.querySelectorAll('[dir="rtl"]').forEach(e=>e.dir=RTL?'rtl':'ltr');
(function translateStatic(){
  if(!DICT) return; const he=/[֐-׿]/,w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),list=[]; let n;
  while((n=w.nextNode())) if(he.test(n.nodeValue)) list.push(n);
  list.forEach(n=>{const k=n.nodeValue.trim(); n.nodeValue=n.nodeValue.replace(k,tt(k));});
  document.querySelectorAll('[title],[aria-label],[placeholder]').forEach(e=>['title','aria-label','placeholder'].forEach(a=>{const v=e.getAttribute(a); if(v&&he.test(v)) e.setAttribute(a,tt(v));}));
  document.title=tt('שרטוטי');
})();
const $=s=>document.querySelector(s);
const ICON={
 undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
 redo:'<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
 folder:'<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.7-.9l-.8-1.2A2 2 0 0 0 7.9 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
 dl:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
 fit:'<path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"/>',
 mag:'<path d="m6 15-4-4 6.75-6.77a7.79 7.79 0 0 1 11 11L13 22l-4-4 6.39-6.36a2.14 2.14 0 0 0-3-3L6 15"/><path d="m5 8 4 4M12 15l4 4"/>',
 plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>',
 x:'<path d="M18 6 6 18M6 6l12 12"/>',
 copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
 trash:'<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
 cw:'<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
 ccw:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
 file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
 monitor:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
 right:'<path d="m9 18 6-6-6-6"/>',
 left:'<path d="m15 18-6-6 6-6"/>',
 pen:'<path d="M12 20h9"/><path d="M16.4 3.6a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
 arrow:'<path d="M5 19 19 5"/><path d="M9 5h10v10"/>',
 type:'<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 star:'<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z"/>',
 share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/>',
 quote:'<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
 spark:'<path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 16v4M17 18h4"/>',
 camera:'<path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/>',
 mic:'<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>',
 stop:'<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
 restore:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 8v4l3 2"/>',
 keyboard:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M7 15h10"/>',
 brief:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12h18"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1 .9-1 1.7M12 17h.01"/>',
 sync:'<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12A9 9 0 0 1 18.5 5.8L21 8"/><path d="M21 3v5h-5M3 21v-5h5"/>',
 multi:'<path d="M4 4h4M12 4h4M4 4v4M4 12v4M20 12v8h-8"/><path d="m7 7 3.6 9 1.6-3.8L16 10.6Z"/>',
 lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
 cube:'<path d="m12 2.5 8.5 4.8v9.4L12 21.5l-8.5-4.8V7.3Z"/><path d="m3.8 7.5 8.2 4.6 8.2-4.6M12 12.1v9.2"/>',
 up:'<path d="m18 15-6-6-6 6"/>', down:'<path d="m6 9 6 6 6-6"/>'
};
const ic=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[n]}</svg>`;
$('#undoBtn').innerHTML=ic('undo');$('#acctBtn').innerHTML=ic('user');$('#redoBtn').innerHTML=ic('redo');$('#listBtn').innerHTML=ic('folder')+'<span>'+tt("הסקיצות שלי")+'</span>';$('#expBtn').innerHTML=ic('dl');
$('#magBtn').innerHTML=ic('mag');$('#zinBtn').innerHTML=ic('plus');$('#zoutBtn').innerHTML=ic('minus');$('#fitBtn').innerHTML=ic('fit');$('#v3dBtn').innerHTML=ic('cube');$('#pickBtn').innerHTML=ic('multi');
$('#quoteBtn').innerHTML=ic('quote')+'<span>'+tt("הצעת מחיר")+'</span>';$('#aiBtn').innerHTML=ic('spark')+'<span>'+tt("עוזר AI")+'</span>';$('#moreBtn').innerHTML=ic('menu');
$('#docQuote').innerHTML=ic('quote');$('#docQuote').title=tt("הצעת מחיר");$('#docQuote').setAttribute('aria-label',tt("הצעת מחיר"));
[['add','plus',tt("צורה")],['draw','pen',tt("שרטוט")],['quote','quote',tt("הצעת מחיר")],['ai','spark',tt("עוזר AI")],['more','menu',tt("תפריט")]].forEach(([k,i,l])=>{$(`#bnav [data-go="${k}"]`).innerHTML=ic(i)+'<span>'+l+'</span>';});
$('#addBtn').innerHTML=ic('plus')+tt("<span>הוספת צורה</span>");
$('#drawBtn').innerHTML=ic('pen')+tt("<span>שרטוט ידני</span>");
$('#docBack').innerHTML=ic(RTL?'right':'left');$('#docList').innerHTML=ic('folder');$('#docWord').innerHTML=ic('dl')+'<span>'+tt("ייצוא")+'</span>';$('#docWord').title=tt("ייצוא");

const PALETTE=['#2f6fb0','#1f8a7a','#c27c12','#b5485d','#6b5bb5','#4f6272'];
const KIND_LABEL={rect:tt("מלבן / ריבוע"),tri:tt("משולש"),trap:tt("טרפז"),reg:tt("מצולע משוכלל"),L:tt("צורת L"),free:tt("מצולע חופשי"),circle:tt("עיגול"),line:tt("קו מידה"),arrow:tt("חץ"),text:tt("טקסט")};
const SHORT={rect:tt("מלבן"),tri:tt("משולש"),trap:tt("טרפז"),reg:tt("מצולע"),L:tt("חדר L"),free:tt("מצולע"),circle:tt("עיגול"),line:tt("קו"),arrow:tt("חץ"),text:tt("טקסט")};
const FIELDS={
 rect:[['w',tt("רוחב")],['h',tt("אורך")]],
 tri:[['a',tt("צלע א (בסיס)")],['b',tt("צלע ב")],['c',tt("צלע ג")]],
 trap:[['a',tt("בסיס תחתון")],['b',tt("בסיס עליון")],['h',tt("גובה")],['o',tt("הסטת העליון")]],
 reg:[['n',tt("מספר צלעות")],['s',tt("אורך צלע")]],
 L:[['w',tt("רוחב כולל")],['h',tt("אורך כולל")],['cw',tt("רוחב החיתוך")],['ch',tt("אורך החיתוך")]],
 circle:[['r',tt("רדיוס")]],
 line:[['len',tt("אורך")]],
 arrow:[['len',tt("אורך")]],
 text:[],
 free:[]
};
const DEF={rect:{w:4,h:3},tri:{a:4,b:3,c:5},trap:{a:5,b:3,h:2.5,o:1},reg:{n:5,s:2},L:{w:6,h:5,cw:2.5,ch:2},
 free:{segs:[{len:5,ang:90},{len:3,ang:90},{len:2,ang:270},{len:1.5,ang:90}]},circle:{r:1.5},line:{len:3},arrow:{len:2},text:{size:0.4}};
const PICK_ICON={
 rect:'<rect x="6" y="6" width="28" height="18"/>',tri:'<polygon points="6,25 34,25 14,5"/>',
 trap:'<polygon points="4,25 36,25 28,6 12,6"/>',reg:'<polygon points="20,3 35,14 29,27 11,27 5,14"/>',
 L:'<polygon points="6,4 20,4 20,14 34,14 34,27 6,27"/>',free:'<polygon points="5,24 12,6 26,4 35,16 24,27"/>',
 circle:'<circle cx="20" cy="15" r="11"/>',arrow:'<path d="M6 24 30 7M20 6h11v11" fill="none"/>',text:'<path d="M9 6h22M20 6v19M15 25h10" fill="none"/>',line:'<path d="M5 15H35M5 9V21M35 9V21" fill="none"/>'
};

const fmt=v=>(Math.round(v*100)/100).toFixed(2);
const num=v=>{const n=parseFloat(String(v).trim().replace(',','.'));return isFinite(n)?n:null};
/* ---------- units: everything is stored in meters; 'ft' only changes display and input ---------- */
const UNITS=(()=>{try{return localStorage.getItem('sirtuti.units')==='ft'?'ft':'m'}catch(e){return 'm'}})();
const IMP=UNITS==='ft',FT=0.3048,IN=0.0254,SQFT=10.7639104;
const r2=v=>Math.round(v*1000)/1000;
function fL(m){ // length for drawings/tables (no unit word in metric)
  if(!IMP) return fmt(m);
  const neg=m<0; let t=Math.round(Math.abs(m)/IN); const ft=Math.floor(t/12),inch=t%12;
  return (neg?'-':'')+(ft?ft+'′':'')+(ft&&inch?' ':'')+(inch||!ft?inch+'″':'');
}
const fA=a=>IMP?(Math.round(a*SQFT*10)/10).toFixed(1):fmt(a);
const uA=()=>IMP?'ft²':tt("מ״ר");
const uL=()=>IMP?'ft':tt("מ׳");
const fLU=m=>IMP?fL(m):fmt(m)+' '+uL();
const fAU=a=>fA(a)+' '+uA();
function dispLen(m){ // value shown in an input
  if(!IMP) return String(r2(m));
  const neg=m<0; let t=Math.round(Math.abs(m)/IN); const ft=Math.floor(t/12),inch=t%12;
  return (neg?'-':'')+ft+"' "+inch+'"';
}
function parseLen(str){ // input -> meters
  const v=String(str).trim().replace(/,/g,'.');
  if(!IMP) return num(v);
  const m=v.match(/^(-?)\s*(\d+(?:\.\d+)?)\s*('|′|ft|feet)?\s*(?:(\d+(?:\.\d+)?)\s*("|″|''|in|inch|inches)?)?\s*$/i);
  if(!m) return null;
  const sign=m[1]?-1:1,a=parseFloat(m[2]),b=m[4]!=null?parseFloat(m[4]):null;
  if(b==null&&/^("|″|''|in)/i.test(m[3]||'')) return null;
  if(b==null&&!m[3]&&/("|″|in)\s*$/i.test(v)) return sign*a*IN; // 30"
  return sign*(a*FT+(b||0)*IN);
}
const snapLen=d=>IMP?Math.round(d/IN)*IN:Math.round(d*20)/20;   // 1 inch or 5 cm
const niceDef=m=>IMP?Math.max(1,Math.round(m/FT))*FT:m;
$('#totalBtn small').textContent=IMP?'ft² '+tt("סה״כ"):tt("מ״ר סה״כ");

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=newId;
const normRot=a=>((Math.round(a*10)/10)%360+360)%360;
const LOCALE=LANG==='he'?'he-IL':LANG==='fr'?'fr-FR':'en-US';
const dateStr=t=>new Date(t).toLocaleDateString(LOCALE,{day:'numeric',month:'numeric',year:'2-digit'});

/* ---------- what this person wants to see (kept per device: a phone and a desktop need different things) ---------- */
const PREF_K='sirtuti.prefs';
const FEATURES=[['total',tt("סה״כ שטח למעלה")],['quote',tt("הצעות מחיר")],['ai',tt("עוזר AI")],['docs',tt("מסמכי פרויקט")],['v3d',tt("תצוגת תלת־ממד")],['magnet',tt("כפתור הצמדה")],['multi',tt("בחירת כמה צורות")],['zoom',tt("כפתורי הגדלה")],['scale',tt("סרגל קנה מידה")],['grid',tt("רשת ברקע")],['walls',tt("קירות ופתחים")],['sidelen',tt("מידות על הצלעות")],['perim',tt("היקף על השרטוט")]];
const prefs=(()=>{ let o={}; try{o=JSON.parse(localStorage.getItem(PREF_K)||'{}')||{};}catch(e){}
  const touch=matchMedia('(pointer:coarse)').matches;
  return {theme:['light','dark'].includes(o.theme)?o.theme:'auto',labels:['s','m','l'].includes(o.labels)?o.labels:'m',hide:Array.isArray(o.hide)?o.hide.filter(k=>FEATURES.some(f=>f[0]===k)):(touch?['zoom']:[])}; })();
const shows=k=>!prefs.hide.includes(k);
const savePrefs=()=>{try{localStorage.setItem(PREF_K,JSON.stringify(prefs));}catch(e){}};
const labelPx=()=>({s:12,m:13.5,l:17})[prefs.labels];
function applyPrefs(){
  if(prefs.theme==='auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme=prefs.theme;
  document.querySelectorAll('[data-feat]').forEach(e=>e.classList.toggle('off',!shows(e.dataset.feat)));
}
applyPrefs();

/* ---------- geometry ---------- */
let TM=null;
function textW(l,sz){ // width of a text line in the same units as sz
  try{ if(!TM) TM=document.createElement('canvas').getContext('2d'); TM.font='500 100px Rubik,Arial,"Noto Sans Hebrew",sans-serif'; return TM.measureText(l).width/100*sz; }
  catch(e){ return l.length*sz*.6; }
}
function localGeom(s){
  const p=s.p; let pts=[],closed=true,err='',circle=null,closeLen=null;
  switch(s.kind){
    case 'rect': pts=[[0,0],[p.w,0],[p.w,p.h],[0,p.h]]; break;
    case 'tri': {
      const a=p.a,b=p.b,c=p.c; const x=(a*a+c*c-b*b)/(2*a); let y2=c*c-x*x;
      if(!(a<b+c&&b<a+c&&c<a+b)){err=tt("שלוש הצלעות האלה לא יוצרות משולש: כל צלע צריכה להיות קצרה מסכום שתי האחרות.");}
      pts=[[0,0],[a,0],[x,-Math.sqrt(Math.max(y2,0))]]; break; }
    case 'trap': pts=[[0,0],[p.a,0],[p.o+p.b,-p.h],[p.o,-p.h]]; break;
    case 'reg': { const n=Math.round(p.n),R=p.s/(2*Math.sin(Math.PI/n));
      for(let i=0;i<n;i++){const t=Math.PI/2+Math.PI/n+2*Math.PI*i/n;pts.push([R*Math.cos(t),R*Math.sin(t)]);} break; }
    case 'L': { const {w,h}=p; let cw=p.cw,ch=p.ch;
      if(cw>=w||ch>=h){err=tt("מידות החיתוך צריכות להיות קטנות מהמידות הכוללות.");cw=Math.min(cw,w*.98);ch=Math.min(ch,h*.98);}
      pts=[[0,0],[w-cw,0],[w-cw,ch],[w,ch],[w,h],[0,h]]; break; }
    case 'free': { let x=0,y=0,hd=0; pts=[[0,0]];
      p.segs.forEach(g=>{x+=g.len*Math.cos(hd);y+=g.len*Math.sin(hd);pts.push([x,y]);hd+=(180-g.ang)*Math.PI/180;});
      if(p.open){ closed=false; if(pts.length<2) err=tt("צריך לפחות צלע אחת."); }
      else{ closeLen=Math.hypot(x,y); if(closeLen<1e-6) pts.pop();
        if(pts.length<3) err=tt("צריך לפחות שתי צלעות."); }
      break; }
    case 'circle': circle=p.r; pts=[[-p.r,-p.r],[p.r,-p.r],[p.r,p.r],[-p.r,p.r]]; break;
    case 'line': case 'arrow': pts=[[0,0],[p.len,0]]; closed=false; break;
    case 'text': { const ls=String(s.name||' ').split('\n'),sz=p.size||0.4; let mw=0; ls.forEach(l=>{mw=Math.max(mw,textW(l,sz));});
      const hw=Math.max(mw,sz*.8)/2+sz*.3,hh=ls.length*sz*1.25/2+sz*.2; pts=[[-hw,-hh],[hw,-hh],[hw,hh],[-hw,hh]]; closed=false; break; }
  }
  if(s.flip&&!circle) pts=pts.map(([x,y])=>[-x,y]);
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  pts.forEach(([x,y])=>{x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);});
  const cx=(x0+x1)/2,cy=(y0+y1)/2; pts=pts.map(([x,y])=>[x-cx,y-cy]);
  return {pts,closed,err,circle,closeLen,hw:(x1-x0)/2,hh:(y1-y0)/2};
}
function geom(s){
  const g=localGeom(s),r=s.rot*Math.PI/180,c=Math.cos(r),n=Math.sin(r);
  g.w=g.pts.map(([x,y])=>[s.x+x*c-y*n,s.y+x*n+y*c]); return g;
}
function sarea(P){let A=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];A+=a[0]*b[1]-b[0]*a[1];}return A/2;}
const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
function measures(s,g){
  if(g.circle) return {area:Math.PI*g.circle*g.circle,per:2*Math.PI*g.circle};
  if(!g.closed){let L=0;for(let i=0;i<g.pts.length-1;i++)L+=dist(g.pts[i],g.pts[i+1]);return {area:0,per:L};}
  let P=0;for(let i=0;i<g.pts.length;i++)P+=dist(g.pts[i],g.pts[(i+1)%g.pts.length]);
  return {area:Math.abs(sarea(g.pts)),per:P};
}
// Quantities a quote can be based on. Walls follow the outline of a room, or an open wall line.
const walls=(s,g=geom(s))=>s.kind==='line'||NOTE(s.kind)?0:wallArea(measures(s,g).per,s);
function measured(list){
  const t={floor:0,walls:0,per:0};
  list.forEach(sx=>sx.shapes.forEach(s=>{ if(s.include===false||s.kind==='line'||NOTE(s.kind)) return; const m=measures(s,geom(s));
    if(!isOpen(s)){t.floor+=m.area;t.per+=m.per;} t.walls+=wallArea(m.per,s); }));
  return t;
}
function inCentre([A,B,C]){const a=dist(B,C),b=dist(A,C),c=dist(A,B),t=a+b+c||1;return [0,1].map(i=>(a*A[i]+b*B[i]+c*C[i])/t);}
function centroid(P){
  const A=sarea(P); if(Math.abs(A)<1e-9){let x=0,y=0;P.forEach(p=>{x+=p[0];y+=p[1]});return [x/P.length,y/P.length];}
  let cx=0,cy=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],f=a[0]*b[1]-b[0]*a[1];cx+=(a[0]+b[0])*f;cy+=(a[1]+b[1])*f;}
  return [cx/(6*A),cy/(6*A)];
}

// Doors and windows on the walls. Lengths are those of the sides as they are drawn; a circle is one round side.
const sideLens=g=>g.circle?[2*Math.PI*g.circle]:g.w.slice(0,g.closed?g.w.length:-1).map((a,i)=>dist(a,g.w[(i+1)%g.w.length]));
const opens=(s,g)=>s.op&&s.kind!=='line'&&!NOTE(s.kind)&&!g.err?layoutOpenings(sideLens(g),s.op):[];
function openEnds(o,s,g,T){ // its two ends on screen and the direction into the room
  const S=([x,y])=>[x*T.k+T.ox,y*T.k+T.oy]; let a,b,n;
  if(g.circle){ const at=d=>S([s.x+g.circle*Math.cos(d/g.circle),s.y+g.circle*Math.sin(d/g.circle)]),m=(o.from+o.w/2)/g.circle; a=at(o.from); b=at(o.from+o.w); n=[-Math.cos(m),-Math.sin(m)]; }
  else{ const p=g.w[o.wall],q=g.w[(o.wall+1)%g.w.length],L=dist(p,q),u=[(q[0]-p[0])/L,(q[1]-p[1])/L],at=d=>S([p[0]+u[0]*d,p[1]+u[1]*d]),k=g.closed&&sarea(g.w)<0?-1:1; a=at(o.from); b=at(o.from+o.w); n=[-u[1]*k,u[0]*k]; }
  return {a,b,n,len:dist(a,b)};
}
function openSVG(s,g,T,exp){
  return opens(s,g).filter(o=>!(exp&&o.flags&GUESS)).map(o=>{   // a place the app guessed is shown faded here and never printed
    const {a,b,n,len}=openEnds(o,s,g,T),f=v=>v.map(x=>x.toFixed(1)).join(' '),off=(p,d)=>[p[0]+n[0]*d,p[1]+n[1]*d];
    let d=`<path d="M${f(a)}${g.circle?`A${g.circle*T.k} ${g.circle*T.k} 0 0 1 `:'L'}${f(b)}" fill="none" stroke="${exp?'#fff':'var(--board)'}" stroke-width="${o.t==='win'?7:5}"/>`;
    if(o.t==='win') d+=`<path d="M${f(off(a,-3))}L${f(off(b,-3))}L${f(off(b,3))}L${f(off(a,3))}ZM${f(a)}L${f(b)}" fill="none" stroke="#3b84b8" stroke-width="1.4"/>`;
    else{
      const [h,e]=o.flags&HINGE?[b,a]:[a,b],leaf=off(h,o.flags&OUTWARD?-len:len),cw=(leaf[0]-h[0])*(e[1]-h[1])-(leaf[1]-h[1])*(e[0]-h[0])>0?1:0;
      d+=`<path d="M${f(h)}L${f(leaf)}" stroke="#9a6236" stroke-width="2.4" stroke-linecap="round"/><path d="M${f(leaf)}A${len.toFixed(1)} ${len.toFixed(1)} 0 0 ${cw} ${f(e)}" fill="none" stroke="#9a6236" stroke-width="1.2"/>`;
    }
    return `<g class="op"${o.flags&GUESS?' opacity=".5" stroke-dasharray="4 3"':''}>${d}</g>`;
  }).join('');
}

/* ---------- drawing (screen coords via T={k,ox,oy}) ---------- */
function shapeSVG(s,T,o){
  const g=geom(s),m=measures(s,g),fs=o.fs,col=esc(s.color||PALETTE[0]);
  const P=g.w.map(([x,y])=>[x*T.k+T.ox,y*T.k+T.oy]);
  const C=[s.x*T.k+T.ox,s.y*T.k+T.oy];
  const id=o.exp?'':` data-id="${esc(s.id)}"`;
  const tight=g.closed&&!g.circle&&Math.min(g.hw,g.hh)*2*T.k<fs*4.2;   // too narrow for labels on its sides: a rectangle shows "7.50 × 1.50" in the middle instead
  const hs=Math.max(3,fs*.3);
  let body='',lab='';
  if(s.kind==='text'){
    const sz=(s.p.size||0.4)*T.k,ls=String(s.name||'').split('\n'),lh=1.25,hx=C[0].toFixed(1);
    if(!o.exp) body=`<polygon${id} points="${P.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}" fill="transparent"/>`;
    let y=C[1]-ls.length*sz*lh/2;
    ls.forEach(l=>{y+=sz*lh/2; if(l) lab+=`<text class="tn" x="${hx}" y="${y.toFixed(1)}" transform="rotate(${s.rot} ${hx} ${C[1].toFixed(1)})" font-size="${sz.toFixed(1)}" fill="${col}" text-anchor="middle" dominant-baseline="central" direction="${RTL?'rtl':'ltr'}" stroke-width="${Math.max(3,sz*.25).toFixed(1)}">${esc(l)}</text>`; y+=sz*lh/2;});
    return {body,lab};
  }
  if(g.circle){
    body=`<circle${id} cx="${C[0]}" cy="${C[1]}" r="${g.circle*T.k}" fill="${col}" fill-opacity="0.16" stroke="${col}" stroke-width="2"/>`;
  }else if(s.kind==='arrow'){
    const a=P[0],b=P[1],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,hl=Math.min(L*.6,Math.max(12,fs*1.1+6)),hw=hl*.45,bx=b[0]-ux*hl,by=b[1]-uy*hl;
    body=`<g${id}><line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="transparent" stroke-width="22"/>`+
      `<line x1="${a[0]}" y1="${a[1]}" x2="${bx}" y2="${by}" stroke="${col}" stroke-width="3" stroke-linecap="round"/>`+
      `<polygon points="${b[0]},${b[1]} ${bx-uy*hw},${by+ux*hw} ${bx+uy*hw},${by-ux*hw}" fill="${col}" stroke="${col}" stroke-width="1.5" stroke-linejoin="round"/></g>`;
  }else if(g.closed){
    body=`<polygon${id} points="${P.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}" fill="${col}" fill-opacity="0.16" stroke="${col}" stroke-width="2" stroke-linejoin="round"/>`;
  }else{
    const pl=P.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
    const tick=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,nx=-dy/L*7,ny=dx/L*7;
      return `<line x1="${a[0]-nx}" y1="${a[1]-ny}" x2="${a[0]+nx}" y2="${a[1]+ny}" stroke="${col}" stroke-width="2.5"/>`;};
    const n=P.length;
    body=`<g${id}><polyline points="${pl}" fill="none" stroke="transparent" stroke-width="22"/>`+
      `<polyline points="${pl}" fill="none" stroke="${col}" stroke-width="${s.kind==='line'?2.5:3}" stroke-linejoin="round"${s.kind==='line'?' stroke-dasharray="7 4"':''}/>`+
      tick(P[0],P[1])+tick(P[n-1],P[n-2])+`</g>`;
  }
  body+=openSVG(s,g,T,o.exp);
  // side lengths
  const sideLabels=s.labels!==false&&(o.exp||shows('sidelen'));
  if(sideLabels&&!g.circle&&s.kind!=='text'){
    const n=g.closed?P.length:P.length-1,A=sarea(P),ops=opens(s,g).filter(q=>!(o.exp&&q.flags&GUESS));
    for(let i=0;i<n;i++){
      const a=P[i],b=P[(i+1)%P.length],dx=b[0]-a[0],dy=b[1]-a[1],sl=Math.hypot(dx,dy);
      if(sl<(o.exp?8:fs*2.6)||(tight&&s.kind==='rect')) continue;
      const L=dist(g.pts[i],g.pts[(i+1)%g.pts.length]);
      let nx=dy/sl,ny=-dx/sl; // outward if A>0
      if(g.closed){ if(A<0){nx=-nx;ny=-ny;} nx=-nx;ny=-ny; } // closed: place inside the shape
      else if(ny>0||(Math.abs(ny)<1e-6&&nx>0)){nx=-nx;ny=-ny;}
      let mid=.5; const txt=fL(L),half=textW(txt,fs)/2+4,on=ops.filter(q=>q.wall===i).map(q=>[q.from*T.k,(q.from+q.w)*T.k]).sort((p,q)=>p[0]-q[0]);
      if(on.some(([p,q])=>p<sl/2+half&&q>sl/2-half)){ // a door is in the way: write the length on the longest clear stretch
        let from=0,best=[0,0]; [...on,[sl,sl]].forEach(([p,q])=>{if(p-from>best[1]-best[0])best=[from,p];from=Math.max(from,q);});
        if(best[1]-best[0]>half*2) mid=(best[0]+best[1])/2/sl;
      }
      const off=fs*.75+5,x=a[0]+dx*mid+nx*off,y=a[1]+dy*mid+ny*off;
      let ang=Math.atan2(dy,dx)*180/Math.PI; if(ang>90)ang-=180; if(ang<-90)ang+=180;
      lab+=`<text class="el" x="${x.toFixed(1)}" y="${y.toFixed(1)}" transform="rotate(${ang.toFixed(2)} ${x.toFixed(1)} ${y.toFixed(1)})" font-size="${fs}" text-anchor="middle" dominant-baseline="central" stroke-width="4">${txt}</text>`;
    }
  }
  // centre label
  const nm=esc(s.name||'');
  if(g.closed){
    const c=g.circle?C:s.kind==='tri'?inCentre(P):centroid(P);
    const bw=(s.kind==='tri'?4*m.area/m.per:Math.min(g.hw,g.hh)*2)*T.k;   // a triangle has room only for its inner circle
    let lines=[]; const showA=s.showArea!==false;
    {
      if(nm) lines.push(['cn',nm,fs*1.1]);
      if(showA) lines.push(['ca',fAU(m.area),fs*1.05]);
      if(s.showPer!==false&&(o.exp||shows('perim'))) lines.push(['cp',tt("היקף ")+fLU(m.per),fs*.88]);
      if(g.circle) lines.push(['cp',tt("רדיוס ")+fLU(g.circle),fs*.88]);
    }
    if(tight&&s.kind==='rect'&&sideLabels) lines.unshift(['el',fL(s.p.w)+' × '+fL(s.p.h),fs]);
    { // drop what does not fit instead of printing labels on top of each other: perimeter first, then name. An export keeps the name and area, smaller.
      const band=sideLabels&&!g.circle?(tight&&s.kind==='rect'?6:fs*3.2):4,room=bw-band,wide=(tight?Math.max(g.hw,g.hh):g.hw)*2*T.k-band;
      const need=()=>lines.reduce((t,l)=>t+l[2]*1.32,0);
      for(const c of o.exp?['cp','cp']:['cp','cp','cn','ca']) if(lines.length>1&&need()>room){ const i=lines.findLastIndex(l=>l[0]===c); if(i>=0) lines.splice(i,1); }
      if(o.exp){ const z=Math.max(.55,Math.min(1,room/need(),...lines.map(l=>wide/textW(l[1],l[2])))); lines.forEach(l=>l[2]*=z); }
      else lines=lines.filter(l=>textW(l[1],l[2])<=wide&&l[2]<=room+6);
    }
    const lh=1.32; let tot=lines.reduce((t,l)=>t+l[2]*lh,0),y=c[1]-tot/2;
    lines.forEach(([cl,t,f])=>{y+=f*lh/2;lab+=`<text class="${cl}" x="${c[0].toFixed(1)}" y="${y.toFixed(1)}" font-size="${f.toFixed(1)}" text-anchor="middle" dominant-baseline="central" direction="${RTL&&cl!=='el'?'rtl':'ltr'}" stroke-width="4">${t}</text>`;y+=f*lh/2;});
  }else if(nm){
    let bi=0,bl=-1; for(let i=0;i<P.length-1;i++){const l=dist(P[i],P[i+1]);if(l>bl){bl=l;bi=i;}}
    const a=P[bi],b=P[bi+1],dx=b[0]-a[0],dy=b[1]-a[1],sl=Math.hypot(dx,dy)||1;
    let nx=dy/sl,ny=-dx/sl; if(ny>0||(Math.abs(ny)<1e-6&&nx>0)){nx=-nx;ny=-ny;}
    const x=(a[0]+b[0])/2-nx*(fs*.8+5),y=(a[1]+b[1])/2-ny*(fs*.8+5);
    let ang=Math.atan2(dy,dx)*180/Math.PI; if(ang>90)ang-=180; if(ang<-90)ang+=180;
    lab+=`<text class="cp" x="${x.toFixed(1)}" y="${y.toFixed(1)}" transform="rotate(${ang.toFixed(2)} ${x.toFixed(1)} ${y.toFixed(1)})" font-size="${fs*.9}" text-anchor="middle" dominant-baseline="central" direction="${RTL?'rtl':'ltr'}" stroke-width="4">${nm}</text>`;
  }
  return {body,lab};
}
function outline(s,g,T){
  if(g.circle) return `<circle class="sel" cx="${s.x*T.k+T.ox}" cy="${s.y*T.k+T.oy}" r="${g.circle*T.k+5}"/>`;
  const pts=g.w.map(([x,y])=>(x*T.k+T.ox)+','+(y*T.k+T.oy)).join(' ');
  return g.closed||s.kind==='text'?`<polygon class="sel" points="${pts}"/>`:`<polyline class="sel" points="${pts}"/>`;
}
function openGrips(s,g,T){ // what a finger or the mouse takes hold of, and while one is moved how far it is from the corners
  return opens(s,g).map(o=>{ const {a,b,n,len}=openEnds(o,s,g,T),m=[(a[0]+b[0])/2,(a[1]+b[1])/2],on=(act&&act.type==='op'&&act.moved&&act.i===o.i&&act.n===o.n)||(!act&&focusOp===o.i+','+o.n);
    let x=`<g data-opn="${o.i},${o.n}"><path d="M${a.join(' ')}L${b.join(' ')}" stroke="transparent" stroke-width="28"/><circle class="opg" cx="${m[0]}" cy="${m[1]}" r="${len>16?5:3}"/></g>`;
    if(on&&!g.circle){ const p=g.w[o.wall],q=g.w[(o.wall+1)%g.w.length],L=dist(p,q);
      [[0,o.from],[o.from+o.w,L]].forEach(([u,v])=>{ if(v-u<.01) return; const c=(u+v)/2/L,at=k=>[(p[0]+(q[0]-p[0])*c)*T.k+T.ox-n[0]*k,(p[1]+(q[1]-p[1])*c)*T.k+T.oy-n[1]*k],seen=([x,y])=>x>18&&x<W-18&&y>10&&y<H-10,[X,Y]=seen(at(18))?at(18):at(-18); x+=`<text class="opd" x="${X}" y="${Y}" text-anchor="middle" dominant-baseline="central" stroke-width="4">${fL(v-u)}</text>`; }); }
    return x; }).join('');
}
function selSVG(s,T){
  const g=geom(s),P=g.w.map(([x,y])=>[x*T.k+T.ox,y*T.k+T.oy]),C=[s.x*T.k+T.ox,s.y*T.k+T.oy];
  let o='';
  if(g.circle) o+=`<circle class="sel" cx="${C[0]}" cy="${C[1]}" r="${g.circle*T.k+5}"/>`;
  else if(g.closed||s.kind==='text') o+=`<polygon class="sel" points="${P.map(p=>p.join(',')).join(' ')}"/>`;
  if(focusSide!=null&&s.kind==='free'&&!g.circle){
    const i=focusSide,a=P[i],b=g.closed?P[(i+1)%P.length]:P[i+1];
    if(a&&b) o+=`<line class="hl" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;
  }
  if(!g.circle&&s.kind!=='text') P.forEach(p=>o+=`<circle class="vdot" cx="${p[0]}" cy="${p[1]}" r="4"/>`);
  if(s.op&&!s.lock) o+=openGrips(s,g,T);
  if(!g.circle){
    const r=s.rot*Math.PI/180,ux=Math.sin(r),uy=-Math.cos(r),d0=g.hh*T.k,d1=d0+34;
    const hx=C[0]+ux*d1,hy=C[1]+uy*d1;
    o+=`<line class="rhl" x1="${C[0]+ux*d0}" y1="${C[1]+uy*d0}" x2="${hx}" y2="${hy}"/>`+
      `<g data-rot="1"><circle cx="${hx}" cy="${hy}" r="20" fill="transparent"/><circle class="rh" cx="${hx}" cy="${hy}" r="10"/>`+
      `<path d="M${hx+4.5} ${hy-1.5}a4.6 4.6 0 1 1-1.4-3.2M${hx+3.6} ${hy-6.2}v3.4h-3.4" fill="none" stroke="var(--accent-ink)" stroke-width="1.6" stroke-linecap="round"/></g>`;
  }
  return o;
}
function gridSVG(T,W,H){
  const U=IMP?FT:1,base=IMP?[1/12,0.25,0.5,1,2,5,10,25,50,100]:[0.1,0.25,0.5,1,2,5,10,25,50,100];
  const st=(base.find(x=>x*U*T.k>=16)||200)*U;
  const maj=st<U?U:st*5;let mi='',ma='';
  const xs=Math.floor(-T.ox/T.k/st)*st,ys=Math.floor(-T.oy/T.k/st)*st;
  for(let x=xs;x*T.k+T.ox<=W;x+=st){const X=Math.round(x*T.k+T.ox)+.5,isM=Math.abs(x/maj-Math.round(x/maj))<1e-4;(isM?(ma+=`M${X} 0V${H}`):(mi+=`M${X} 0V${H}`));}
  for(let y=ys;y*T.k+T.oy<=H;y+=st){const Y=Math.round(y*T.k+T.oy)+.5,isM=Math.abs(y/maj-Math.round(y/maj))<1e-4;(isM?(ma+=`M0 ${Y}H${W}`):(mi+=`M0 ${Y}H${W}`));}
  return `<path class="g-min" d="${mi}"/><path class="g-maj" d="${ma}"/>`;
}

/* ---------- state ---------- */
let sk=null,sel=null,view={k:40,ox:0,oy:0},magnet=true,W=0,H=0,focusSide=null,focusOp=null,draw=null,drawMode='pts';
const NOTE=k=>k==='arrow'||k==='text';   // annotations: never counted in areas
const isOpen=s=>s.kind==='line'||NOTE(s.kind)||(s.kind==='free'&&!!s.p.open);
let undoS=[],redoS=[],lastJSON='';
const svg=$('#board'),sheet=$('#sheet'),mainEl=$('#main');
const cur=()=>sk.shapes.find(s=>s.id===sel)||null;
// Several shapes at once: `multi` holds their ids while `sel` is empty; `picking` is the touch mode in which every tap adds or removes one.
let multi=[],picking=false;
const chosen=()=>multi.length?sk.shapes.filter(s=>multi.includes(s.id)):cur()?[cur()]:[];
const isMobile=()=>!matchMedia('(min-width:900px)').matches;

function sampleSketch(){
  return {id:'s'+uid(),name:tt("דוגמה: פרגולה"),example:true,updated:Date.now(),shapes:[
    {id:uid(),kind:'rect',name:tt("פרגולה ראשית"),p:{w:4.5,h:4.4},x:2.25,y:2.2,rot:0,color:'#4f6272'},
    {id:uid(),kind:'rect',name:tt("שלוחה / מעבר"),p:{w:7.5,h:1.5},x:8.25,y:0.75,rot:0,color:'#2f6fb0'},
    {id:uid(),kind:'line',name:tt("הפרש"),p:{len:2.9},x:5.4,y:2.95,rot:90,color:'#4f6272'}
  ]};
}
function newSketch(){
  return {id:'s'+uid(),name:tt("סקיצה חדשה"),updated:Date.now(),shapes:[]};
}

/* ---------- storage ---------- */
// Local copy is always the source of truth on this device. Optional mirrors: the Claude artifact store, or the
// user's own Google Drive (appDataFolder, see drive-sync.js). Edits and deletes not yet confirmed in Drive are
// remembered in `pending`, and `owner` records which Google account the local data belongs to.
const LS='sketcher.v1';
const IS_TAURI=!!(window.__TAURI_INTERNALS__||window.__TAURI__);
const IS_ANDROID=/android/i.test(navigator.userAgent||'');
const clone=o=>JSON.parse(JSON.stringify(o));
const local={
  read(){try{return JSON.parse(localStorage.getItem(LS)||'{}')||{}}catch(e){return {}}},
  // A full or blocked storage must be reported, never shown as "saved".
  write(o){try{localStorage.setItem(LS,JSON.stringify(o))}catch(e){throw Object.assign(new Error('storage'),{code:'quota_exceeded'})}},
  all(){return this.read().sketches||{}},
  put(raw){const s=cleanRecord(raw); if(!s) return; const o=this.read();o.sketches=o.sketches||{};o.sketches[s.id]=s;this.write(o);},
  del(id){const o=this.read();if(o.sketches&&o.sketches[id]){delete o.sketches[id];this.write(o);}}
};
// The record as it is stored and sent elsewhere, without what only matters on this device.
const plain=s=>{const {id,example,inFolder,...r}=cleanRecord({...s,shapes:s.shapes||[],updated:s.updated||Date.now()});return {...r,fmt:FORMAT};};
try{ // normalize stored records once per start, before anything is drawn
  const o=local.read(); if(o.sketches){ const c={}; Object.values(o.sketches).forEach(x=>{const y=cleanRecord(x); if(y) c[y.id]=y;}); if(JSON.stringify(c)!==JSON.stringify(o.sketches)){o.sketches=c; local.write(o);} }
}catch(e){}
const byNewest=(a,b)=>(b.updated||0)-(a.updated||0);
const liveSketches=()=>Object.values(local.all()).filter(x=>!isProj(x)&&!x.deleted).sort(byNewest);

/* ---------- business details and price list (syncs with the sketches) ---------- */
const BIZ_K='sirtuti.biz';
const BIZ_DEF={he:{cur:'ILS',vat:18},fr:{cur:'EUR',vat:20},en:{cur:'USD',vat:0}}[LANG];
const readBiz=()=>{try{return cleanBiz(JSON.parse(localStorage.getItem(BIZ_K)||'null'),BIZ_DEF);}catch(e){return cleanBiz(null,BIZ_DEF);}};
let biz=readBiz();
function storeBiz(b){ biz=cleanBiz(b,BIZ_DEF); try{localStorage.setItem(BIZ_K,JSON.stringify(biz));}catch(e){} }
const bizItem=()=>{const {updated,...data}=biz; return {id:SETTINGS_ID,kind:'settings',updated,data};};
function saveBiz(){ storeBiz({...biz,updated:Date.now()}); if(owner.get()) cloud.push(bizItem()); }
const isProj=x=>!!x&&x.kind==='project';
/* ---------- photos of project documents ---------- */
// The document holds an id, the picture itself is in IndexedDB. Photos not yet in Drive are in `pending` as k:'p', and
// those to take off Drive as k:'x'.
const photos={cache:new Map(),
  async get(id){
    if(this.cache.has(id)) return this.cache.get(id);
    const e=await photoDb.get(id).catch(()=>null),d=cleanPhoto(e&&e.data);
    if(d){ this.cache.set(id,d); if(this.cache.size>40) this.cache.delete(this.cache.keys().next().value); } return d;
  },
  async put(id,data,fromDrive){
    if(!cleanPhoto(data)) return false;
    await photoDb.put(id,data); if(owner.get()&&!fromDrive) pending.mark(id,{k:'p'});
    if(folder.on()) folder.putPhoto(id,data).catch(()=>folder.fail()); return true;
  },
  async drop(ids){ // only those no document shows any more, also not one in the trash
    const used=photoIds(Object.values(local.all()));
    for(const id of ids){ if(used.has(id)) continue; this.cache.delete(id); await photoDb.del(id); if(owner.get()) pending.mark(id,{k:'x'}); if(folder.on()) await folder.dropPhoto(id).catch(()=>{}); }
  },
  async tidy(){ // photos whose block was deleted; a day's grace, since a new one is stored just before its document
    const used=photoIds(Object.values(local.all())),old=[];
    for(const id of await photoDb.keys()) if(!used.has(id)){ const e=await photoDb.get(id); if(e&&Date.now()-e.at>86400e3) old.push(id); }
    await this.drop(old);
  },
  async all(recs){ const o={}; for(const id of photoIds(recs)){ const d=await this.get(id); if(d) o[id]=d; } return o; }
};
/* ---------- auto-save folder (desktop app) ---------- */
// Every sketch is mirrored to <folder>/<name> (<id>).sirtuti.json on each change. Picking a folder that
// Google Drive / OneDrive / Dropbox syncs gives a cloud backup. Files changed or added there are pulled in.
const folder={
  K:'sirtuti.folder',M:'sirtuti.folderFiles',warned:false,
  get path(){try{return localStorage.getItem(this.K)||''}catch(e){return ''}},
  set path(v){try{v?localStorage.setItem(this.K,v):localStorage.removeItem(this.K)}catch(e){}},
  map(){try{return JSON.parse(localStorage.getItem(this.M)||'{}')||{}}catch(e){return {}}},
  setMap(m){try{localStorage.setItem(this.M,JSON.stringify(m))}catch(e){}},
  fs(){return window.__TAURI__&&window.__TAURI__.fs},
  supported(){return IS_TAURI&&!IS_ANDROID&&!!this.fs()&&!!(window.__TAURI__.dialog)},
  on(){return this.supported()&&!!this.path},
  join(n){const p=this.path,sep=p.includes('\\')?'\\':'/';return p.replace(/[\\/]+$/,'')+sep+n;},
  fname(s){const nm=(s.name||tt("סקיצה")).replace(/[\\/:*?"<>|\u0000-\u001f]+/g,' ').trim().slice(0,60)||tt("סקיצה");return nm+' ('+String(s.id).slice(-6)+').sirtuti.json';},
  fail(){ if(!this.warned){this.warned=true;toast(tt("השמירה לתיקייה נכשלה. בחר את התיקייה מחדש בחלון „הסקיצות שלי\""));} },
  async write(s){
    if(!this.on()) return;
    if(s.deleted) return this.remove(s.id);
    const fs=this.fs(),m=this.map(),n=this.fname(s),old=m[s.id],at=this.path;
    await fs.writeTextFile(this.join(n),JSON.stringify({app:'sirtuti',format:1,sketch:{id:s.id,...plain(s)}},null,1));
    if(old&&old!==n){try{await fs.remove(this.join(old));}catch(e){}}
    m[s.id]=n; this.setMap(m); this.warned=false;
    const cur=local.all()[s.id]; if(cur&&cur.updated===s.updated&&cur.inFolder!==at){cur.inFolder=at;local.put(cur);}
  },
  photoName:id=>'photo-'+id+'.sirtuti.txt',
  putPhoto(id,data){ return this.fs().writeTextFile(this.join(this.photoName(id)),data); },
  dropPhoto(id){ return this.fs().remove(this.join(this.photoName(id))); },
  async remove(id){
    if(!this.on()) return; const m=this.map(),n=m[id]; if(!n) return;
    try{await this.fs().remove(this.join(n));}catch(e){}
    delete m[id]; this.setMap(m);
  },
  // read the folder; newer files win; files deleted on another computer remove the local copy
  async pull(){
    if(!this.on()) return 0;
    const fs=this.fs(),at=this.path,ents=await fs.readDir(at),m={},seen=new Set(); let n=0;
    const have=new Set(await photoDb.keys().catch(()=>[]));
    for(const e of ents){
      const ph=e.isFile&&/^photo-([\w-]+)\.sirtuti\.txt$/.exec(e.name);
      if(ph){ if(!have.has(ph[1])){ try{ const d=cleanPhoto(await fs.readTextFile(this.join(e.name))); if(d) await photoDb.put(ph[1],d); }catch(err){} } continue; }
      if(!e.isFile||!/\.sirtuti\.json$/i.test(e.name)) continue;
      try{
        const d=JSON.parse(await fs.readTextFile(this.join(e.name))),raw=d&&d.sketch,s=cleanRecord(keepFields(raw,raw&&local.all()[raw.id]));
        if(!s) continue;
        seen.add(s.id); m[s.id]=e.name;
        const cur=local.all()[s.id];
        if(!cur||(cur.updated||0)<(s.updated||0)){local.put({id:s.id,...plain(s),inFolder:at});n++;}
      }catch(err){}
    }
    Object.values(local.all()).forEach(s=>{if(s.inFolder===at&&!s.deleted&&!seen.has(s.id)){local.del(s.id);n++;}});
    this.setMap(m); return n;
  },
  async pushAll(){ const l=Object.values(local.all()); for(const s of l) await this.write(s); for(const [id,d] of Object.entries(await photos.all(l))) await this.putPhoto(id,d); },
  async choose(){
    try{
      const p=await window.__TAURI__.dialog.open({directory:true,multiple:false,recursive:true,title:tt("בחירת תיקייה לשמירה אוטומטית")});
      if(!p||Array.isArray(p)) return false;
      this.path=p; this.setMap({}); this.warned=false;
      await this.pull(); await this.pushAll();
      toast(tt("נשמר. כל שינוי יישמר גם בתיקייה")); return true;
    }catch(e){ this.fail(); return false; }
  },
  stop(){ this.path=''; this.setMap({}); toast(tt("השמירה לתיקייה הופסקה. הקבצים שכבר נשמרו נשארים שם")); }
};
let syncSt='';
// Which Google account the data on this device belongs to, and what has not reached Drive yet.
const owner={K:'sirtuti.owner',get(){try{return localStorage.getItem(this.K)||''}catch(e){return ''}},set(v){try{v?localStorage.setItem(this.K,v):localStorage.removeItem(this.K)}catch(e){}}};
const pending={K:'sirtuti.pending',
  read(){try{return JSON.parse(localStorage.getItem(this.K)||'{}')||{}}catch(e){return {}}},
  write(o){try{Object.keys(o).length?localStorage.setItem(this.K,JSON.stringify(o)):localStorage.removeItem(this.K)}catch(e){}},
  mark(id,v){const o=this.read();o[id]=v;this.write(o);},
  // clear only if no newer local change was made since (an edit made while the upload ran must still go out)
  landed(id,v){const o=this.read(),p=o[id]; if(p&&p.k===v.k&&(v.k==='d'||p.t===v.t)){delete o[id];this.write(o);}}
};
// Version stamps this device has pulled or sent, per record. If Drive holds a stamp that is not here while we also
// have an unsent edit, two devices changed the same sketch and both versions are kept.
const seen={K:'sirtuti.seen',
  read(){try{return JSON.parse(localStorage.getItem(this.K)||'{}')||{}}catch(e){return {}}},
  add(id,t){const o=this.read(),l=Array.isArray(o[id])?o[id]:[]; if(l.includes(t)) return; o[id]=[...l,t].slice(-6); try{localStorage.setItem(this.K,JSON.stringify(o));}catch(e){}},
  clear(){try{localStorage.removeItem(this.K);}catch(e){}}
};
// The stamp of the last version taken from another device, per record. It is sent along with every edit as `base`, so a
// device whose own later edit is not covered by it knows the other side never saw that edit.
const pulled={K:'sirtuti.pulled',
  read(){try{return JSON.parse(localStorage.getItem(this.K)||'{}')||{}}catch(e){return {}}},
  set(id,t){const o=this.read(); if(o[id]===t) return; o[id]=t; try{localStorage.setItem(this.K,JSON.stringify(o));}catch(e){}},
  clear(){try{localStorage.removeItem(this.K);}catch(e){}}
};
const baseOf=new WeakMap();   // open record → the stamp it was loaded or last saved with
const sameContent=(a,b)=>{const k=x=>{const {updated,...r}=plain(x);return JSON.stringify(r);};return k(a)===k(b);};
function keepBoth(other){ // save the other device's version next to ours
  const c=copyOf(other); c.name=(other.name||tt("סקיצה"))+tt(" (ממכשיר אחר)"); c.updated=other.updated||Date.now();
  local.put(c); if(owner.get()) cloud.push({id:c.id,...plain(c)});
  toast(tt("אותה סקיצה שונתה בשני מקומות. שמרתי את שתי הגרסאות"));
}
const store={remote:null,
  get mode(){return this.remote?this.remote.kind:(cloud.user?'drive':'local')},
  async initClaude(){
    try{
      if(!window.claude||!window.claude.use) return;
      const [user,db]=await Promise.all([window.claude.use('user'),window.claude.use('db')]);
      if(!user||!db) return; const id=await user.id(); if(!id) return;
      const col=()=>db.collection('data/users/'+id);
      this.remote={kind:'claude',uid:id,
        list:async()=>({docs:(await col().get()).docs.map(d=>cleanRecord({...d.data(),id:d.id})).filter(Boolean)}),
        save:(sid,body)=>col().doc(sid).set(body),
        remove:sid=>col().doc(sid).delete()};
    }catch(e){}
  },
  async list(){
    if(folder.on()){try{await folder.pull();}catch(e){folder.fail();}}
    if(cloud.user) await cloud.sync().catch(()=>{});
    const L=local.all(),all={};
    Object.values(L).forEach(s=>{if(s&&Array.isArray(s.shapes)) all[s.id]=s;});
    const r=this.remote;
    if(r){
      try{
        const {docs}=await r.list();
        docs.forEach(o=>{
          if(!Array.isArray(o.shapes)) return; const cur=all[o.id];
          if(!cur||(cur.updated||0)<=(o.updated||0)) all[o.id]=o;
        });
      }catch(e){}
    }
    return Object.values(all).filter(x=>!x.deleted).sort(byNewest);
  },
  async save(s){
    const prev=local.all()[s.id],base=baseOf.get(s);
    if(prev&&(s.updated||0)<=(prev.updated||0)&&!sameContent(prev,s)) s.updated=prev.updated+1;   // a slow clock must not make a newer edit look older
    const body=plain(s);
    // another tab (or a sync that landed meanwhile) saved a newer version than the one being edited here
    if(prev&&base&&(prev.updated||0)>base&&prev.updated!==body.updated&&!sameContent(prev,s)) keepBoth(prev);
    local.put({id:s.id,...body,...(prev&&prev.inFolder&&!s.deleted?{inFolder:prev.inFolder}:{})}); baseOf.set(s,body.updated);
    if(folder.on()) folder.write({id:s.id,...body}).catch(()=>folder.fail());
    if(owner.get()) cloud.push({id:s.id,...body});   // never blocks on the network: works offline, syncs later
    const r=this.remote; if(!r) return;
    if(r.kind==='claude') await r.save(s.id,body);
  },
  // move to the trash or back; a delete syncs like any other edit and can be undone for TRASH_DAYS days
  async trash(id,on){ const x=local.all()[id]; if(!x) return; if(on) x.deleted=Date.now(); else delete x.deleted; x.updated=Date.now(); await this.save(x); },
  async remove(id){
    const gone=photoIds([local.all()[id]||{}]); local.del(id); if(folder.on()) folder.remove(id);
    if(gone.size) photos.drop(gone).catch(()=>{});
    if(owner.get()) cloud.drop(id);
    const r=this.remote; if(!r) return;
    await r.remove(id);
  }
};
function setSync(st){ syncSt=st; if(!saving&&!saveT&&!sk.example) setStatus(savedText()); }
let saveT=null,saving=false,again=false;
function setStatus(t){$('#status').textContent=t;}
function savedText(){
  if(store.mode==='claude') return tt("נשמר בחשבון שלך");
  if(cloud.user) return syncSt==='pending'?tt("נשמר · מסנכרן ל-Drive…"):syncSt==='err'?tt("נשמר במכשיר · הסנכרון ל-Drive נכשל"):tt("נשמר ב-Google Drive שלך");
  if(owner.get()) return tt("נשמר במכשיר · לחץ על החשבון לחידוש הסנכרון");
  return IS_TAURI?(folder.on()?tt("נשמר במחשב ובתיקייה"):tt("נשמר במחשב הזה")):tt("נשמר בדפדפן הזה");
}
function scheduleSave(){
  sk.example=false;sk.updated=Date.now();setStatus(tt("שומר…"));
  clearTimeout(saveT);saveT=setTimeout(doSave,700);
}
async function doSave(){
  saveT=null;
  if(saving){again=true;return;} saving=true;
  try{await store.save(sk);saving=false;setStatus(savedText());askPersist();}
  catch(e){saving=false;setStatus(e&&e.code==='quota_exceeded'?tt("אין מקום לשמירה: מחק סקיצות ישנות"):tt("השמירה נכשלה, ננסה שוב בשינוי הבא"));}
  if(again){again=false;doSave();}
}

// Ask the browser not to evict the sketches when the disk runs low.
let asked=false; function askPersist(){ if(asked||IS_TAURI) return; asked=true; try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{});}catch(e){} }
// Closing the tab or switching apps within the save delay must not lose the last edit.
function flushNow(){ if(saveT){clearTimeout(saveT);doSave();} if(docSaveT) saveDocNow(); if(cloud.user&&cloud.d) cloud.d.flushed().catch(()=>{}); }
window.addEventListener('pagehide',flushNow);

/* ---------- Google Drive account (optional sync) ---------- */
// The sync module is only downloaded once the user has used it (or opens the account dialog), so people who
// never sign in never contact Google. Client ID: web/drive-config.js (empty = the account button stays hidden).
const cloud={d:null,user:null,failed:false,lastSync:0,syncing:null,gen:0,busy:false,retryT:null,
  configured(){return !!window.SIRTUTI_GOOGLE_CLIENT_ID&&!IS_TAURI&&!window.claude;},
  async init(){
    if(!this.configured()) return;
    $('#acctBtn').hidden=false; updAcct();
    let had=false; try{had=!!localStorage.getItem('sirtuti.drive.session')||!!owner.get();}catch(e){}
    if(had){ await this.load(); if(!this.user&&this.d) this.d.preload(); }
    setInterval(()=>{ if(!document.hidden&&this.user) this.sync().catch(()=>{}); },45000);
    window.addEventListener('online',()=>{ if(this.user) this.sync(true).catch(()=>{}); });
  },
  async load(){
    if(this.d) return this.d;
    try{
      const m=await import('./drive-sync.js'); this.errCode=m.signInErrorCode;
      this.d=m.createDriveSync({clientId:window.SIRTUTI_GOOGLE_CLIENT_ID});
      this.d.onAuthChange(u=>this.onUser(u));
    }catch(e){ this.failed=true; }
    return this.d;
  },
  async onUser(u){
    const was=this.user; this.user=u; updAcct();
    if(!u){ if(was){ syncSt=''; if(!sk.example) setStatus(savedText()); if(owner.get()) this.d.preload(); } return; }
    // Data that belongs to a different Google account is discarded, never merged into this one.
    if(owner.get()&&owner.get()!==u.uid) await this.wipe();
    if(!owner.get()) for(const id of await photoDb.keys().catch(()=>[])) pending.mark(id,{k:'p'});   // photos added before signing in
    owner.set(u.uid);
    await this.sync(true).catch(()=>{});
    if(!sk.example) setStatus(savedText());
  },
  // upload one sketch; the edit stays in `pending` until Drive confirms it
  push(item){
    if(this.busy) return Promise.resolve();
    pending.mark(item.id,{k:'u',t:item.updated});
    if(!this.user) return Promise.resolve();
    setSync('pending'); seen.add(item.id,item.updated);
    return this.d.upsert({...item,base:pulled.read()[item.id]||0}).then(()=>{ pending.landed(item.id,{k:'u',t:item.updated}); setSync('ok'); }).catch(()=>this.failed1());
  },
  drop(id){
    if(this.busy) return Promise.resolve();
    pending.mark(id,{k:'d'});
    if(!this.user) return Promise.resolve();
    return this.d.remove(id).then(()=>pending.landed(id,{k:'d'})).catch(()=>this.failed1());
  },
  // a failed upload is retried on its own (otherwise it waits for the next focus or list)
  failed1(){ setSync('err'); if(!this.retryT) this.retryT=setTimeout(()=>{ this.retryT=null; this.sync(true).catch(()=>{}); },30000); },
  // forget this device's data without saving anything first: pending saves are cancelled, an in-flight sync is voided
  async wipe(){
    this.busy=true; this.gen++;
    try{
      clearTimeout(saveT); saveT=null; clearTimeout(docSaveT); docSaveT=null;
      for(let i=0;i<40&&saving;i++) await new Promise(r=>setTimeout(r,50));
      doc=null; docv.hidden=true; setView(''); docReturn=null; $('#backDoc').hidden=true;
      const o=local.read(); o.sketches={}; local.write(o); pending.write({}); seen.clear(); pulled.clear(); photos.cache.clear(); await photoDb.clear().catch(()=>{});
      try{localStorage.removeItem(BIZ_K);}catch(e){} biz=readBiz(); if(assistant) assistant.reset();
      openSketch(sampleSketch());
    }finally{ this.busy=false; }
  },
  // Pull everything from Drive and merge: edits not yet uploaded win over Drive's copy, local deletes are replayed,
  // and ids Drive says were deleted elsewhere are dropped here.
  sync(force){
    if(!this.d||!this.user) return Promise.resolve();
    if(this.syncing) return this.syncing;
    if(!force&&Date.now()-this.lastSync<20000) return Promise.resolve();
    const gen=this.gen;
    this.syncing=(async()=>{
      try{
        await flushSketch(); if(docSaveT) await saveDocNow();
        setSync('pending');
        const rem=await this.d.loadAll();
        if(gen!==this.gen||this.busy) return;   // the device was wiped or switched account meanwhile: this answer is stale
        const settings=rem.items.find(o=>o.id===SETTINGS_ID),items=rem.items.map(cleanRecord).filter(Boolean);
        const L=local.all(),P=pending.read(),K=seen.read(),got=pulled.read(),bases=new Map(rem.items.map(o=>[o.id,o.base])),remote=new Map(items.map(o=>[o.id,o]));
        let changed=false;
        items.forEach(o=>{
          const c=L[o.id];
          if(P[o.id]){
            if(P[o.id].k==='u'&&!o.deleted&&isConflict({remote:o,local:c,known:K[o.id]})&&!sameContent(o,c)){ keepBoth(o); changed=true; }
            if(!(K[o.id]||[]).includes(o.updated)) pulled.set(o.id,o.updated);
            seen.add(o.id,o.updated); return;
          }
          seen.add(o.id,o.updated);
          if(!c||(c.updated||0)<(o.updated||0)){
            // our last edit reached Drive, but the other device wrote over it before it had seen it
            const b=bases.get(o.id); if(c&&!c.deleted&&typeof b==='number'&&got[o.id]!==c.updated&&b<c.updated&&!sameContent(o,c)) keepBoth(c);
            pulled.set(o.id,o.updated); local.put({...o,...(c&&c.inFolder?{inFolder:c.inFolder}:{})}); changed=true; }
        });
        if(settings&&(settings.updated||0)>biz.updated) storeBiz({...settings.data,updated:settings.updated});
        rem.deletedIds.forEach(id=>{ const p=P[id]; if(L[id]&&!(p&&p.k==='u')){ local.del(id); changed=true; } });
        const jobs=[];
        Object.values(local.all()).forEach(x=>{
          if(!x||!Array.isArray(x.shapes)) return; const o=remote.get(x.id),p=P[x.id]; if(p&&p.k==='d') return;
          if((p&&p.k==='u')||!o||(o.updated||0)<(x.updated||0)) jobs.push(this.push({id:x.id,...plain(x)}));
        });
        Object.keys(P).forEach(id=>{ if(P[id].k==='d') jobs.push(this.drop(id)); });
        if(biz.updated&&(!settings||(settings.updated||0)<biz.updated||P[SETTINGS_ID])) jobs.push(this.push(bizItem()));
        await Promise.all(jobs);
        if(changed) afterRemoteSync();
        if(await this.photos(gen)) showPhotos();
        if(gen!==this.gen||this.busy) return;
        this.lastSync=Date.now(); setSync(Object.keys(pending.read()).length?'err':'ok');
      }catch(e){ if(this.user) this.failed1(); throw e; }
      finally{ this.syncing=null; }
    })();
    return this.syncing;
  },
  // Send new photos, fetch those other devices added, and take deleted ones off Drive. Drive is asked only when there is something to do.
  async photos(gen){
    const stale=()=>gen!==this.gen||this.busy; if(!this.tidied) await photos.tidy().catch(()=>{});
    const P=pending.read(),of=k=>Object.keys(P).filter(id=>P[id].k===k),used=photoIds(Object.values(local.all()));
    let have; try{ have=new Set(await photoDb.keys()); }catch(e){ return false; }
    const want=[...used].filter(id=>!have.has(id)); let got=false;
    if(!want.length&&!of('p').length&&!of('x').length&&(this.tidied||!have.size)) return false;
    const there=await this.d.listPhotos(); if(stale()) return false;
    for(const id of of('p')){ const e=await photoDb.get(id),d=cleanPhoto(e&&e.data); if(d&&!there.has(id)) await this.d.putPhoto(id,d); if(stale()) return false; pending.landed(id,{k:'p'}); }
    for(const id of want){ const f=there.get(id); if(!f) continue; const d=cleanPhoto(await this.d.getPhoto(f[0].fileId)); if(stale()) return false; if(d){ await photos.put(id,d,true); got=true; } }
    const old=Date.now()-TRASH_DAYS*86400e3;
    for(const [id,f] of there){ const x=P[id]&&P[id].k==='x'; if(used.has(id)||!(x||f.every(y=>y.modifiedAt&&y.modifiedAt<old))) continue; for(const y of f) await this.d.removePhoto(y.fileId); if(stale()) return got; }
    of('x').forEach(id=>pending.landed(id,{k:'x'})); this.tidied=true; return got;
  },
  async signIn(){
    const d=await this.load(); if(!d){toast(tt("אין חיבור ל-Google כרגע"));return;}
    try{ await d.signIn(); closeModal(); toast(tt("מחובר. הסקיצות יישמרו ב-Google Drive שלך")); }
    catch(e){
      const c=cloud.errCode?cloud.errCode(e):'failed';
      if(c==='cancelled') return;
      toast(c==='popup-blocked'?tt("החלון נחסם. אפשר חלונות קופצים לאתר ונסה שוב"):c==='offline'?tt("אין חיבור לאינטרנט"):c==='not-configured'?tt("הסנכרון ל-Drive לא הוגדר בגרסה הזו"):tt("ההתחברות נכשלה"));
    }
  },
  // The device forgets the account and its data (it stays in the user's Drive); the next account starts clean.
  // Edits still waiting for Drive are uploaded first (the dialog warns when that may not be possible).
  async leave(){
    try{ await flushSketch(); if(doc&&docSaveT) await saveDocNow(); await this.d.flushed(); await new Promise(r=>setTimeout(r,0)); if(Object.values(pending.read()).some(p=>p.k==='p')) await this.sync(true); }catch(e){}
    await this.d.signOut(); await this.forget();
  },
  async forget(){
    if(assistant) assistant.reset(); try{localStorage.removeItem('sirtuti.ai');sessionStorage.removeItem('sirtuti.ai');}catch(e){}   // a shared computer must not keep the AI key either
    this.busy=true; this.gen++; owner.set(''); this.user=null; this.lastSync=0; syncSt=''; updAcct();
    this.busy=false; await this.wipe();
  }
};
let refreshT=null;
// After a sync changed local data, bring what is on screen up to date, so the next save cannot overwrite another
// device's newer work. Waits while the user is mid-edit.
function afterRemoteSync(){
  const typing=/INPUT|TEXTAREA/.test((document.activeElement||{}).tagName||'');
  const busy=saveT||saving||docSaveT||(act&&act.type!=='none')||typing||draw||trace||!modalEl.hidden;
  const L=local.all(),cur=L[sk.id],pd=doc?L[doc.id]:null;
  const skBehind=!sk.example&&cur&&(cur.updated||0)>(sk.updated||0),skGone=!sk.example&&(!cur||cur.deleted)&&!saveT&&!saving;
  const docBehind=doc&&pd&&(pd.updated||0)>(doc.updated||0),docGone=doc&&(!pd||pd.deleted)&&!docSaveT;
  if(sk.example){ const l=liveSketches(); if(l[0]&&!busy&&!undoS.length) openSketch(clone(l[0])); return; }
  if(!(skBehind||skGone||docBehind||docGone)) return;
  clearTimeout(refreshT); refreshT=null;
  if(busy){ refreshT=setTimeout(afterRemoteSync,1500); return; }
  if(docGone){ docv.hidden=true; doc=null; setView(''); }
  else if(docBehind) openDoc(clone(pd));
  if(skBehind&&!skGone) openSketch(clone(cur));
  else if(skGone){ const l=liveSketches(); openSketch(l[0]?clone(l[0]):sampleSketch()); }
  toast(tt("עודכן ממכשיר אחר"));
}
// another tab of this browser signed in, out or switched account: this tab's in-memory state is stale
window.addEventListener('storage',e=>{
  if(e.key===owner.K){ location.reload(); return; }
  if(e.key===LS){ afterRemoteSync(); return; }   // the same sketch was edited in another tab
  if(e.key===BIZ_K){ biz=readBiz(); return; }
  if(e.key==='sirtuti.drive.session'){
    let uid=null; try{uid=JSON.parse(e.newValue||'null')?.user?.uid||null;}catch(_){}
    if((uid||null)!==((cloud.user&&cloud.user.uid)||null)&&(uid||cloud.user)) location.reload();
  }
});
document.addEventListener('visibilitychange',()=>{ if(document.hidden) flushNow(); else if(cloud.user) cloud.sync().catch(()=>{}); });
function updAcct(){
  const b=$('#acctBtn'),u=cloud.user; b.classList.toggle('on',!!u); b.classList.toggle('warn',!u&&!!owner.get());
  const label=u?(tt("מחובר: ")+(u.email||'')):(owner.get()?tt("החיבור ל-Drive פג. לחץ להתחברות מחדש"):tt("התחברות לחשבון Google"));
  b.title=label; b.setAttribute('aria-label',label);
}
function showAcct(){
  const u=cloud.user,x=`<button class="ib" data-close aria-label="${esc(tt("סגירה"))}">${ic('x')}</button>`;
  if(u){
    modal(`<h2>${tt("חשבון Google")}${x}</h2>
    <div class="acct"><b>${esc(u.displayName||'')}</b><span dir="ltr">${esc(u.email||'')}</span></div>
    <div class="hint">${tt("הסקיצות נשמרות בתיקייה נסתרת ב-Google Drive שלך, ורק האפליקציה הזו יכולה לקרוא אותה. אין לנו שרת ואין לנו גישה אליהן. הן מסתנכרנות בין המכשירים שמחוברים לאותו חשבון, וגם בלי אינטרנט אפשר לעבוד.")}</div>
    <div class="hint">${cloud.lastSync?tt("סונכרן לאחרונה: ")+new Date(cloud.lastSync).toLocaleTimeString(LOCALE,{hour:'2-digit',minute:'2-digit'}):''}${Object.keys(pending.read()).length?' · '+tt("יש שינויים שמחכים לסנכרון"):''}</div>
    <div class="btnrow"><button class="primary" id="syncNow">${tt("סנכרון עכשיו")}</button></div>
    <div class="btnrow"><button class="chip" id="signOut">${tt("התנתקות")}</button><button class="chip danger" id="delAll">${tt("מחיקת כל הנתונים שלי מ-Drive")}</button></div>
    <div class="hint"><a href="https://joka-7.github.io/Sirtuti/privacy.html" target="_blank" rel="noopener" data-ext="1">${tt("מדיניות פרטיות")}</a></div>`);
    $('#syncNow').onclick=async()=>{ const b=$('#syncNow'); b.disabled=true; try{ await cloud.sync(true); toast(tt("הכול מסונכרן")); }catch(e){ toast(tt("הסנכרון נכשל, ננסה שוב")); } if(cloud.user&&$('#syncNow')) showAcct(); };
    const armed=(b,txt,run)=>b.onclick=async()=>{ if(!b.classList.contains('armed')){ b.classList.add('armed'); b.textContent=txt; return; } b.disabled=true; await run(); };
    const unsynced=Object.keys(pending.read()).length>0;
    armed($('#signOut'),unsynced?tt("שינויים אחרונים עוד לא עלו ל-Drive ועלולים ללכת לאיבוד. לחץ שוב להתנתקות בכל זאת"):tt("לחץ שוב: הסקיצות יימחקו מהמכשיר הזה (הן נשארות ב-Drive)"),async()=>{ await cloud.leave(); closeModal(); toast(tt("התנתקת. הסקיצות נשארות ב-Google Drive שלך")); });
    armed($('#delAll'),tt("לחץ שוב: מוחק את הסקיצות מ-Drive ומהמכשיר הזה"),async()=>{
      try{ await cloud.d.deleteAllSyncedData(); await cloud.forget(); closeModal(); toast(tt("הנתונים נמחקו מ-Google Drive ומהמכשיר הזה")); }
      catch(e){ $('#delAll').disabled=false; toast(tt("המחיקה נכשלה, נסה שוב")); }
    });
  }else{
    modal(`<h2>${tt("חשבון Google")}${x}</h2>
    <div class="hint" style="font-size:14.5px">${owner.get()?tt("החיבור ל-Google Drive פג. התחבר שוב כדי להמשיך לסנכרן. הסקיצות במכשיר נשמרות בינתיים."):tt("התחבר כדי לשמור את הסקיצות ב-Google Drive שלך ולפתוח אותן מכל מכשיר. הן נשמרות בתיקייה נסתרת שרק האפליקציה הזו קוראת, ואין לנו גישה אליהן. בלי התחברות הן נשמרות רק")+' '+(IS_TAURI?tt("במחשב הזה"):tt("בדפדפן הזה"))+'.'}</div>
    ${cloud.failed?tt("<div class=\"err\">לא ניתן להתחבר ל-Google כרגע. בדוק את החיבור לאינטרנט ונסה שוב.</div>"):''}
    <div class="btnrow"><button class="primary" id="signIn" disabled>${tt("התחברות עם Google")}</button></div>
    <div class="hint"><a href="https://joka-7.github.io/Sirtuti/privacy.html" target="_blank" rel="noopener" data-ext="1">${tt("מדיניות פרטיות")}</a></div>`);
    // Google's script is loaded now, so the click can open the popup synchronously (browsers block it otherwise)
    cloud.load().then(d=>d&&d.preload()).then(()=>{ const b=$('#signIn'); if(b) b.disabled=false; });
    $('#signIn').onclick=()=>cloud.signIn();
  }
}

/* ---------- history ---------- */
function snap(){return JSON.stringify({shapes:sk.shapes,quote:sk.quote,bg:sk.bg});}
function unsnap(j){const o=JSON.parse(j);sk.shapes=o.shapes;if(o.quote)sk.quote=o.quote;else delete sk.quote; if(o.bg)sk.bg=o.bg;else delete sk.bg;}
function commit(){
  const j=snap(); if(j===lastJSON) return;
  undoS.push(lastJSON); if(undoS.length>80) undoS.shift(); redoS=[]; lastJSON=j;
  scheduleSave(); updHist();
}
function resetHist(){undoS=[];redoS=[];lastJSON=snap();updHist();}
function updHist(){$('#undoBtn').disabled=!undoS.length;$('#redoBtn').disabled=!redoS.length;}
function undo(){ if(!undoS.length) return; redoS.push(lastJSON); lastJSON=undoS.pop(); unsnap(lastJSON); afterHist(); }
function redo(){ if(!redoS.length) return; undoS.push(lastJSON); lastJSON=redoS.pop(); unsnap(lastJSON); afterHist(); }
function afterHist(){ if(!cur()) sel=null; scheduleSave(); updHist(); openPanel(); render(); }

/* ---------- render ---------- */
const boxSVG=()=>act&&act.type==='box'&&act.moved?`<rect class="mbox" x="${Math.min(act.sx,act.x)}" y="${Math.min(act.sy,act.y)}" width="${Math.abs(act.x-act.sx)}" height="${Math.abs(act.y-act.sy)}"/>`:'';
function render(){
  const r=svg.getBoundingClientRect(); W=r.width; H=r.height;
  let bodies='',labs='';
  sk.shapes.forEach(s=>{const o=shapeSVG(s,view,{fs:labelPx()});bodies+=o.body;labs+=o.lab;});
  const s=cur();
  svg.innerHTML=(shows('grid')?gridSVG(view,W,H):'')+bodies+labs+(s?selSVG(s,view):'')+(multi.length?chosen().map(x=>outline(x,geom(x),view)).join(''):'')+boxSVG()+drawOverlay()+traceSVG();
  let tot=0; sk.shapes.forEach(x=>{if(x.include!==false&&!isOpen(x)){tot+=measures(x,geom(x)).area;}});
  $('#totalA').textContent=fA(tot);
  drawBg(); $('#empty').hidden=sk.shapes.length>0||!!sk.bg;
  const SU=IMP?FT:1,L=([0.25,0.5,1,2,5,10,20,50,100,200].find(v=>v*SU*view.k>=50)||500)*SU;
  $('#scalebar i').style.width=(L*view.k)+'px'; $('#scalebar span').textContent=IMP?fL(L):(L<1?L.toFixed(2):L)+tt(" מ׳");
}
function fit(){
  const r=svg.getBoundingClientRect(); W=r.width; H=r.height;
  const avH=!isMobile()?H:!sheet.hidden?H*0.48:trace?H*0.68:H;
  const plan=sk.bg&&!sk.bg.hide?corners(sk.bg):[]; if(!sk.shapes.length&&!plan.length){view={k:40,ox:W/2,oy:avH/2};return;}
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  [plan,...sk.shapes.map(s=>geom(s).w)].flat().forEach(([x,y])=>{x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);});
  const bw=Math.max(x1-x0,0.5),bh=Math.max(y1-y0,0.5);
  const k=Math.max(4,Math.min(400,Math.min((W-70)/bw,(avH-110)/bh)));
  view={k,ox:W/2-(x0+x1)/2*k,oy:avH/2-(y0+y1)/2*k+(avH===H?-10:0)};
}

/* ---------- plan to draw over ---------- */
// While `trace` is set the board works on the picture: first two points and the length between them, then moving it.
let trace=null,bgShown='';
const bgImg=$('#bgimg');
function drawBg(){
  const b=sk.bg; if(trace&&!b) setTrace(null);
  if(!b||(b.hide&&!trace)){ bgImg.hidden=true; return; }
  if(bgShown!==b.id){ const id=bgShown=b.id; bgImg.hidden=true; bgImg.removeAttribute('src'); photos.get(id).then(d=>{ if(bgShown!==id) return; if(d){ bgImg.src=d; drawBg(); } }); }
  bgImg.hidden=!bgImg.getAttribute('src'); bgImg.style.width=b.w+'px'; bgImg.style.height=b.h+'px'; bgImg.style.opacity=trace&&trace.step==='scale'?1:b.op;
  const [x,y]=toBoard(b,[0,0]); bgImg.style.transform=`translate(${x*view.k+view.ox}px,${y*view.k+view.oy}px) rotate(${b.rot}deg) scale(${b.k*view.k})`;
}
const endPts=()=>trace.ends.map(p=>{const [x,y]=toBoard(sk.bg,p);return [x*view.k+view.ox,y*view.k+view.oy];});
function traceSVG(){
  if(!trace||trace.step!=='scale') return ''; const [a,b]=endPts(),t=$('#bgFlat'); if(t) t.hidden=!tilted();
  return `<line class="trl" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`+[a,b].map(([x,y])=>`<g data-end><circle class="trh" cx="${x}" cy="${y}" r="16"/><path class="trc" d="M${x-9} ${y}h18M${x} ${y-9}v18"/></g>`).join('');
}
const tilted=()=>{const l=Math.abs(lean(sk.bg,...trace.ends));return l>.1&&l<=15;};
function setTrace(t){
  trace=t; const el=$('#bgbar'); el.hidden=!t; if(!draw) $('#addGroup').hidden=!!t; if(!t){ el.innerHTML=''; return; }
  const chip=(k,l)=>`<button class="chip" data-bg="${k}">${l}</button>`;
  el.innerHTML=t.step==='scale'?`<div class="dhint">${tt("גוררים את שתי הנקודות לשני הקצוות של מידה שידועה לך, וכותבים כמה היא באמת. אפשר לקרב עם שתי אצבעות או עם הגלגלת.")}</div>
    <div class="drow"><span class="inp"><input id="bgLen" inputmode="${IMP?'text':'decimal'}" dir="ltr" placeholder="${IMP?`12' 6&quot;`:'4.00'}" aria-label="${esc(tt("האורך האמיתי"))}">${IMP?'':`<em>${tt("מ׳")}</em>`}</span><button class="primary" data-bg="ok">${tt("אישור")}</button>${chip('cancel',tt("ביטול"))}</div>
    <label class="tg" id="bgFlat" hidden><input type="checkbox" id="bgStraight" checked>${tt("ליישר את התמונה לפי הקו")}</label>`
  :`<div class="dhint">${tt("גרירה על הלוח מזיזה את התוכנית. אחרי „סיום\" משרטטים מעליה. היא לא נכנסת לייצוא.")}</div>
    <label class="drow"><span>${tt("חוזק התמונה")}</span><input type="range" id="bgOp" min="10" max="100" value="${Math.round(sk.bg.op*100)}"></label>
    <div class="drow"><button class="primary" data-bg="done">${tt("סיום")}</button>${chip('scale',tt("שינוי מידה"))}${chip('turn',tt("סיבוב 90°"))}${chip('hide',sk.bg.hide?tt("הצגה"):tt("הסתרה"))}${chip('del',tt("הסרת התוכנית"))}</div>`;
}
function scaleBg(fresh){ const b=sk.bg; setTrace({step:'scale',fresh,ends:[[b.w*.25,b.h/2],[b.w*.75,b.h/2]]}); fit(); render(); }
function openPlan(){
  goBoard(); if(sk.bg){ if(draw) endDraw(); select(null); setTrace({step:'move'}); render(); return; }
  const f=document.createElement('input'); f.type='file'; f.accept='image/*'; f.id='bgFile'; f.hidden=true; f.onchange=()=>{ if(f.files[0]) addPlan(f.files[0]); f.remove(); }; $('#bgFile')?.remove(); document.body.append(f); f.click();
}
async function addPlan(file){
  const into=sk; toast(tt("מוסיף תמונות…")); let p,id='f'+uid();
  try{ p=await shrink(file,2400); if(!await photos.put(id,p.data)) throw 0; }catch(e){ toast(tt("לא הצלחתי לקרוא את התמונה")); return; }
  if(sk!==into) return; $('#toast').hidden=true;
  if(sk.example) openSketch(newSketch()); if(draw) endDraw(); select(null);
  const k=10/Math.max(p.w,p.h); let x=0,y=0;
  if(sk.shapes.length){ const all=sk.shapes.flatMap(s=>geom(s).w),X=all.map(q=>q[0]),Y=all.map(q=>q[1]); x=(Math.min(...X)+Math.max(...X))/2; y=(Math.min(...Y)+Math.max(...Y))/2; }
  sk.bg={id,w:p.w,h:p.h,x,y,k,rot:0,op:.6}; scaleBg(true);
}
function endScale(ok){
  if(ok){ const v=parseLen($('#bgLen').value),b=v>0&&calibrate(sk.bg,...trace.ends,v,tilted()&&$('#bgStraight').checked); if(!b){ $('#bgLen').focus(); toast(tt("כותבים את האורך האמיתי בין שתי הנקודות")); return; } sk.bg=b; }
  else if(trace.fresh){ delete sk.bg; setTrace(null); fit(); render(); return; }
  commit(); setTrace({step:'move'}); fit(); render();
}
$('#bgbar').addEventListener('click',e=>{
  const b=e.target.closest('[data-bg]'); if(!b||!trace) return;
  switch(b.dataset.bg){
    case 'ok': endScale(true); return;
    case 'cancel': endScale(false); return;
    case 'done': setTrace(null); render(); return;
    case 'scale': scaleBg(false); return;
    case 'turn': sk.bg.rot=(sk.bg.rot+90)%360; break;
    case 'hide': if(sk.bg.hide) delete sk.bg.hide; else sk.bg.hide=true; commit(); setTrace(sk.bg.hide?null:trace); render(); return;
    case 'del': { delete sk.bg; setTrace(null); render(); commit(); const j=lastJSON; toast(tt("התוכנית הוסרה"),{label:tt("ביטול"),run:()=>{ if(lastJSON===j) undo(); }}); return; }
  }
  commit(); render();
});
$('#bgbar').addEventListener('input',e=>{ if(e.target.id==='bgOp'){ sk.bg.op=+e.target.value/100; drawBg(); } });
$('#bgbar').addEventListener('change',e=>{ if(e.target.id==='bgOp') commit(); });
$('#bgbar').addEventListener('keydown',e=>{ if(e.target.id==='bgLen'&&e.key==='Enter'&&!e.isComposing){ e.preventDefault(); endScale(true); } });
function leaveTrace(){ if(!trace) return; if(trace.step==='scale'&&trace.fresh) delete sk.bg; setTrace(null); render(); }
function traceDown(p){
  if(trace.step==='move'){ act={type:'bg',sx:p.x,sy:p.y,x:sk.bg.x,y:sk.bg.y,moved:false}; return; }
  const d=endPts().map(q=>Math.hypot(q[0]-p.x,q[1]-p.y)),i=d[0]<=d[1]?0:1;   // the finger may hold it from the side, so it does not cover the spot
  if(d[i]<=60){ const q=endPts()[i]; act={type:'end',i,dx:q[0]-p.x,dy:q[1]-p.y,moved:true}; } else act={type:'pan',sx:p.x,sy:p.y,ox:view.ox,oy:view.oy,moved:false};
}

/* ---------- panel ---------- */
function fieldHTML(f,label,v,unit,txt){
  return `<label class="fld"><span>${label}</span><span class="inp"><input id="f-${f}" data-f="${f}" inputmode="${txt?'text':'decimal'}" dir="ltr" value="${esc(v)}">${unit?`<em>${unit}</em>`:''}</span></label>`;
}
function groupPanel(){
  multi=chosen().map(s=>s.id); if(!picking&&multi.length<2){ select(multi[0]||null); return; }
  const list=chosen(),n=list.length,area=list.filter(s=>!isOpen(s)).reduce((t,s)=>t+measures(s,geom(s)).area,0),locked=n>0&&list.every(s=>s.lock),all=n<sk.shapes.length?`<button class="chip" data-g="all">${tt("בחירת הכול")}</button>`:'';
  sheet.hidden=false; mainEl.classList.add('has-panel'); $('#addGroup').hidden=isMobile();
  sheet.innerHTML=`<div class="grab"></div><div class="shead"><b class="gn">${n?tt("צורות שנבחרו:")+' '+n+(area?` <small>${fAU(area)}</small>`:''):tt("בחירת כמה צורות")}</b><button class="ib" data-g="close" aria-label="${esc(tt("סגירה"))}">${ic('x')}</button></div>
    ${n&&isMobile()?'':`<div class="hint">${picking?tt("נגיעה בצורה מוסיפה או מורידה אותה. גרירה על הרקע מסמנת אזור."):tt("Shift ולחיצה מוסיפים או מורידים צורה. גרירה של אחת מהן מזיזה את כולן.")}</div>`}
    ${n?`<div class="row">${PALETTE.map(c=>`<button class="sw" data-gc="${c}" style="background:${c}" aria-label="${esc(tt("צבע"))}"></button>`).join('')}</div>
    <div class="row"><button class="chip" data-g="dup">${ic('copy')} ${tt("שכפול")}</button><button class="chip" data-g="lock">${ic('lock')} ${locked?tt("שחרור נעילה"):tt("נעילה במקום")}</button><button class="chip danger" data-g="del">${ic('trash')} ${tt("מחיקה")}</button>${all}</div>`:`<div class="row">${all}</div>`}`;
}
function groupAct(b){
  const list=chosen();
  if(b.dataset.gc){ list.forEach(s=>s.color=b.dataset.gc); render(); commit(); return; }
  switch(b.dataset.g){
    case 'close': select(null); return;
    case 'all': selectMany(sk.shapes.map(s=>s.id)); return;
    case 'dup': addCopies(list); return;
    case 'lock': { const on=!list.every(s=>s.lock); list.forEach(s=>{if(on)s.lock=true;else delete s.lock;}); commit(); openPanel(); return; }
    case 'del': removeSel();
  }
}
function selectMany(ids){ if(ids.length<2&&!picking){ select(ids[0]||null); return; } sel=null; multi=ids; openPanel(); render(); }
function setPicking(on){ picking=on; $('#pickBtn').classList.toggle('on',on); $('#pickBtn').setAttribute('aria-pressed',on); }
$('#pickBtn').onclick=()=>{ if(picking||multi.length){ select(null); return; } leaveTrace(); if(draw) endDraw(); const ids=sel?[sel]:[]; setPicking(true); selectMany(ids); if(isMobile()){ fit(); render(); } };
function openPanel(){
  if(picking||multi.length){ focusSide=null; groupPanel(); return; }
  const s=cur();
  focusSide=null; focusOp=null;
  if(!s){ if(!sheet.hidden){sheet.hidden=true;mainEl.classList.remove('has-panel');} $('#addGroup').hidden=!!draw; return; }
  sheet.hidden=false; mainEl.classList.add('has-panel'); $('#addGroup').hidden=!!draw||isMobile();
  let h=`<div class="grab"></div><div class="kind">${KIND_LABEL[s.kind]}</div>
  <div class="shead">${s.kind==='text'?`<textarea class="tx" id="f-name" rows="2" placeholder="${esc(tt("טקסט"))}" aria-label="${esc(tt("טקסט"))}">${esc(s.name)}</textarea>`:`<input id="f-name" placeholder="${esc(tt("שם (למשל: סלון)"))}" value="${esc(s.name)}" aria-label="${esc(tt("שם הצורה"))}">`}<button class="ib" data-act="close" aria-label="${esc(tt("סגירה"))}">${ic('x')}</button></div>`;
  if(s.kind==='free'){
    const op=!!s.p.open,minS=op?1:2;
    h+=`<div class="row" style="margin:0 0 10px"><label class="tg"><input type="checkbox" id="t-closed" ${op?'':'checked'}>${tt("צורה סגורה (חוזרת לנקודת ההתחלה)")}</label></div>`;
    h+=`<div class="seghead"><span></span><span>${tt("אורך צלע (")}${uL()})</span><span>${tt("זווית אחריה (°)")}</span><span></span></div><div class="segs">`;
    s.p.segs.forEach((g,i)=>{
      const last=i===s.p.segs.length-1;
      h+=`<div class="seg"><b>${i+1}</b><span class="inp"><input data-seg="${i}" data-k="len" id="sg-l${i}" inputmode="${IMP?'text':'decimal'}" dir="ltr" value="${dispLen(g.len)}"></span>`+
        (last?`<span class="hint" style="margin:0">${op?tt("סוף הקו"):tt("→ ואז סגירה")}</span>`:`<span class="inp"><input data-seg="${i}" data-k="ang" id="sg-a${i}" inputmode="decimal" dir="ltr" value="${g.ang}"></span>`)+
        `<button class="x" data-act="segdel" data-i="${i}" aria-label="${esc(tt("מחיקת צלע"))}" ${s.p.segs.length<=minS?'disabled':''}>${ic('x')}</button></div>`;
    });
    h+=`</div><div class="row" style="margin-top:8px"><button class="chip" data-act="segadd">${ic('plus')} ${tt("צלע")}</button>${op?'':tt("<span class=\"closing\">צלע סוגרת: <b id=\"p-close\"></b></span>")}</div>
    <div class="hint">${op?tt("קו פתוח: מתחיל ונגמר איפה שתחליט (קיר, גדר, צנרת). "):''}${tt("כשמקלידים באחת השורות, הצלע שלה מסומנת בשרטוט. הזווית היא הפנימית בפינה שאחרי הצלע: 90° לפינה רגילה, 270° לפינה פנימית")}${op?'.':tt(", והצלע האחרונה נסגרת לבד לנקודת ההתחלה.")}</div>`;
  }else{
    h+=`<div class="fields">`+FIELDS[s.kind].map(([f,l])=>fieldHTML(f,l,f==='n'?s.p[f]:dispLen(s.p[f]),f==='n'||IMP?'':tt("מ׳"),f!=='n'&&IMP)).join('')+`</div>`;
    if(s.kind==='text') h+=`<div class="row"><span class="lbl">${tt("גודל")}</span><button class="chip" data-act="ts-" aria-label="${esc(tt("הקטנה"))}">A−</button><button class="chip" data-act="ts+" aria-label="${esc(tt("הגדלה"))}">A+</button></div>`;
    if(s.kind==='trap') h+=`<div class="row"><button class="chip" data-act="sym">${tt("טרפז שווה שוקיים")}</button></div>`;
  }
  h+=`<div class="err" id="p-err" hidden></div>`;
  if(isOpen(s)){ if(s.kind==='free') h+=`<div class="info"><div><small>${tt("אורך כולל")}</small><b id="p-per"></b></div></div>`; }
  else h+=`<div class="info"><div><small>${tt("שטח")}</small><b id="p-area"></b></div><div><small>${tt("היקף")}</small><b id="p-per"></b></div></div>`;
  if(s.kind!=='circle') h+=`<div class="row rot"><span class="lbl">${tt("סיבוב")}</span><span class="inp"><input id="f-rot" data-f="rot" inputmode="decimal" dir="ltr" value="${s.rot}"><em>°</em></span>
    <button class="chip" data-act="r-15" aria-label="${esc(tt("סיבוב נגד כיוון השעון"))}">${ic('ccw')}15°</button><button class="chip" data-act="r+15" aria-label="${esc(tt("סיבוב עם כיוון השעון"))}">${ic('cw')}15°</button><button class="chip" data-act="r90">90°</button></div>`;
  if(shows('walls')&&s.kind!=='line'&&!NOTE(s.kind)) h+=wallsHTML(s);
  h+=`<div class="row"><span class="lbl">${tt("צבע")}</span>`+PALETTE.map(c=>`<button class="sw${c===s.color?' on':''}" data-color="${c}" style="background:${c}" aria-label="${esc(tt("צבע"))}"></button>`).join('')+`</div>`;
  h+=`<div class="row" style="gap:14px">`;
  if(s.kind!=='circle'&&s.kind!=='text') h+=`<label class="tg"><input type="checkbox" id="t-labels" data-t="labels" ${s.labels!==false?'checked':''}>${tt("מידות צלעות")}</label>`;
  if(!isOpen(s)) h+=`<label class="tg"><input type="checkbox" id="t-area" data-t="showArea" ${s.showArea!==false?'checked':''}>${tt("שטח בשרטוט")}</label><label class="tg"><input type="checkbox" id="t-per" data-t="showPer" ${s.showPer!==false?'checked':''}>${tt("היקף בשרטוט")}</label><label class="tg"><input type="checkbox" id="t-inc" data-t="include" ${s.include!==false?'checked':''}>${tt("כלול בסה״כ")}</label>`;
  if(['tri','trap','L','free'].includes(s.kind)) h+=`<label class="tg"><input type="checkbox" id="t-flip" data-t="flip" ${s.flip?'checked':''}>${tt("היפוך (מראה)")}</label>`;
  h+=`<label class="tg"><input type="checkbox" id="t-lock" data-t="lock" ${s.lock?'checked':''}>${tt("נעילה במקום")}</label>`;
  h+=`</div><div class="row"><button class="chip" data-act="dup">${ic('copy')} ${tt("שכפול")}</button><button class="chip" data-act="front">${ic('up')} ${tt("הבא לחזית")}</button><button class="chip" data-act="back">${ic('down')} ${tt("שלח לרקע")}</button><button class="chip danger" data-act="del">${ic('trash')} ${tt("מחיקה")}</button></div>`;
  sheet.innerHTML=h; updInfo();
}
// The two corners a door or window is measured from, named by where they are on screen
function cornerNames(g,wall){
  const p=g.w[wall],q=g.w[(wall+1)%g.w.length],dx=q[0]-p[0],dy=q[1]-p[1],k=Math.abs(dx)>=Math.abs(dy)-1e-9?[tt("משמאל"),tt("מימין"),dx>0]:[tt("מלמעלה"),tt("מלמטה"),dy>0];
  return k[2]?[k[0],k[1]]:[k[1],k[0]];
}
const MAX_POS=12;
function placeHTML(s,o,i){
  const g=geom(s),im=IMP?'text':'decimal',inp=(attr,id,v,ph)=>`<span class="inp"><input ${attr} id="${id}" inputmode="${im}" dir="ltr" value="${esc(v)}" placeholder="${esc(ph)}"></span>`;
  const rows=g.circle?[]:opens(s,g).filter(x=>x.i===i&&x.n<MAX_POS).sort((a,b)=>a.n-b.n).map(x=>{ const nm=cornerNames(g,x.wall),end=e=>`<label class="fld"><span data-posl="${i},${x.n},${e}">${nm[e]}</span>${inp(`data-pos="${i},${x.n}" data-end="${e}"`,`pos-${i}-${x.n}-${e}`,'','')}</label>`,first=nm[0]===tt("משמאל")||nm[0]===tt("מלמעלה")?0:1;
    return `<div class="opp"><b>${o.q>1?x.n+1:''}</b>${end(first)}${end(1-first)}</div>`; });
  if(o.t==='win') rows.push(`<div class="opp"><b></b><label class="fld"><span>${tt("גובה מהרצפה")}</span>${inp(`data-sill="${i}"`,'sill-'+i,o.sill!=null?dispLen(o.sill):'',dispLen(.9))}</label><span></span></div>`);
  return rows.join('');
}
function updPlaces(){ // distances follow the drawing, except in the field being typed in; a place the app guessed is only a grey hint
  const s=cur(); if(!s||!s.op) return; const g=geom(s); if(g.circle||g.err) return; const Ls=sideLens(g);
  opens(s,g).forEach(o=>{ const nm=cornerNames(g,o.wall); [o.from,Ls[o.wall]-o.from-o.w].forEach((d,e)=>{ const f=document.getElementById(`pos-${o.i}-${o.n}-${e}`); if(!f) return;
    sheet.querySelector(`[data-posl="${o.i},${o.n},${e}"]`).textContent=nm[e]; if(f===document.activeElement) return;
    const v=dispLen(Math.max(0,d)),g0=o.flags&GUESS; f.value=g0?'':v; f.placeholder=g0?v:''; }); });
}
function typePlace(s,key,end,v){
  const [i,n]=key.split(',').map(Number); freeze(s); const o=s.op[i],at=o.at[n]; if(!at) return;
  const L=sideLens(geom(s))[at[0]],w=Math.min(o.w,L),from=Math.max(0,Math.min(L-w,end?L-w-v:v)); o.at[n]=[at[0],Math.round((from+w/2)/L*1e5)/1e5,at[2]&3];
}
function wallsHTML(s){
  const u=IMP?'':`<em>${tt("מ׳")}</em>`,im=IMP?'text':'decimal';
  return `<details class="walls" ${s.ht?'open':''}><summary>${tt("קירות ופתחים")} <b id="p-walls"></b></summary>
    <label class="fld"><span>${tt("גובה קירות")}</span><span class="inp"><input id="f-ht" inputmode="${im}" dir="ltr" value="${s.ht?esc(dispLen(s.ht)):''}" placeholder="${IMP?`8' 0&quot;`:'2.70'}">${u}</span></label>
    ${(s.op||[]).length?`<div class="opn hint"><span></span><span>${tt("רוחב")}</span><span>${tt("גובה")}</span><span>${tt("כמות")}</span><span></span></div>`:''}
    ${(s.op||[]).map((o,i)=>`<div class="opn"><b>${o.t==='win'?tt("חלון"):tt("דלת")}</b>${['w','h','q'].map(k=>`<span class="inp"><input data-op="${i}" data-k="${k}" id="op-${k}${i}" inputmode="${k==='q'?'numeric':im}" dir="ltr" value="${esc(k==='q'?o.q:dispLen(o[k]))}" aria-label="${esc(k==='w'?tt("רוחב"):k==='h'?tt("גובה"):tt("כמות"))}"></span>`).join('')}<button class="x" data-act="opdel" data-i="${i}" aria-label="${esc(tt("מחיקה"))}">${ic('x')}</button></div>`+placeHTML(s,o,i)).join('')}
    ${(s.op||[]).length&&!geom(s).err?`<div class="hint">${tt("גוררים כל דלת וחלון למקום על הקיר, או מקלידים את המרחק מהפינה. נגיעה בדלת הופכת את כיוון הפתיחה. מה שעוד לא הוזז מופיע בקו מקווקו ולא נכנס לייצוא.")}</div>`:''}
    <div class="row"><button class="chip" data-act="opdoor">${ic('plus')} ${tt("דלת")}</button><button class="chip" data-act="opwin">${ic('plus')} ${tt("חלון")}</button>${s.ht?`<button class="chip" data-act="htall">${tt("אותו גובה לכל החדרים")}</button>`:''}</div></details>`;
}
function updInfo(){
  const s=cur(); if(!s) return; const g=geom(s),m=measures(s,g);
  const a=$('#p-area'); if(a) a.textContent=fAU(m.area);
  const pe=$('#p-per'); if(pe) pe.textContent=fLU(m.per);
  const c=$('#p-close'); if(c) c.textContent=fLU(g.closeLen||0);
  const wl=$('#p-walls'); if(wl) wl.textContent=s.ht?'· '+fAU(walls(s,g)):'';
  updPlaces(); const e=$('#p-err'); e.hidden=!g.err; e.textContent=g.err;
}
sheet.addEventListener('input',e=>{
  const t=e.target,s=cur(); if(!s) return;
  if(t.id==='f-name'){s.name=t.value;}
  else if(t.id==='f-ht'){ if(!t.value.trim()) delete s.ht; else { const v=parseLen(t.value); if(v===null||v<=0) return; s.ht=v; } }
  else if(t.dataset.op!=null){ const k=t.dataset.k,v=k==='q'?num(t.value):parseLen(t.value); if(v===null||v<=0) return; s.op[+t.dataset.op][k]=k==='q'?Math.max(1,Math.round(v)):v; }
  else if(t.dataset.pos){ const v=parseLen(t.value); if(v===null||v<0) return; typePlace(s,t.dataset.pos,+t.dataset.end,v); }
  else if(t.dataset.sill!=null){ const o=s.op[+t.dataset.sill]; if(!t.value.trim()) delete o.sill; else { const v=parseLen(t.value); if(v===null||v<0) return; o.sill=v; } }
  else if(t.dataset.f){
    const f=t.dataset.f,v=(f==='rot'||f==='n')?num(t.value):parseLen(t.value); if(v===null) return;
    if(f==='rot') s.rot=normRot(v);
    else if(f==='n'){ if(v<3||v>12) return; s.p.n=Math.round(v); }
    else if(f==='o') s.p.o=v;
    else { if(v<=0) return; s.p[f]=v; }
  }else if(t.dataset.seg!=null){
    const i=+t.dataset.seg,k=t.dataset.k,v=k==='len'?parseLen(t.value):num(t.value); if(v===null) return;
    if(k==='len'&&v<=0) return; if(k==='ang'&&(v<=0||v>=360)) return;
    s.p.segs[i][k]=v;
  }else return;
  render(); updInfo();
});
sheet.addEventListener('change',e=>{
  const t=e.target,s=cur(); if(!s) return;
  if(t.dataset.k==='q') setTimeout(()=>{ if(cur()!==s) return; const id=document.activeElement&&document.activeElement.id; openPanel(); const f=id&&document.getElementById(id); if(f&&sheet.contains(f)) f.focus(); });   // one row of places for each
  if(t.id==='t-closed'){
    if(!t.checked){ // closed -> open: keep the shape by turning the closing side into a real side
      let x=0,y=0,hd=0,last=0; s.p.segs.forEach(g=>{x+=g.len*Math.cos(hd);y+=g.len*Math.sin(hd);last=hd;hd+=(180-g.ang)*Math.PI/180;});
      const cl=Math.hypot(x,y);
      if(cl>0.01){ let tr=(Math.atan2(-y,-x)-last)*180/Math.PI; tr=((tr+180)%360+360)%360-180;
        s.p.segs[s.p.segs.length-1].ang=Math.round((180-tr)*10)/10; s.p.segs.push({len:Math.round(cl*100)/100,ang:90}); }
      s.p.open=true;
    }else s.p.open=false;
    render(); commit(); openPanel(); return;
  }
  if(t.dataset.t){ s[t.dataset.t]=t.checked; render(); updInfo(); }
  commit();
});
sheet.addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b) return; if(b.dataset.g||b.dataset.gc){ groupAct(b); return; } const s=cur(); if(!s) return;
  if(b.dataset.color){ s.color=b.dataset.color; sheet.querySelectorAll('.sw').forEach(x=>x.classList.toggle('on',x===b)); render(); commit(); return; }
  const a=b.dataset.act; if(!a) return;
  if(a!=='del'){const d=sheet.querySelector('[data-act="del"].armed'); if(d){d.classList.remove('armed');d.innerHTML=ic('trash')+tt(" מחיקה");}}
  switch(a){
    case 'close': select(null); return;
    case 'r-15': case 'r+15': case 'r90':
      s.rot=normRot(s.rot+(a==='r-15'?-15:a==='r+15'?15:90)); $('#f-rot').value=s.rot; break;
    case 'ts-': case 'ts+': s.p.size=Math.max(0.05,Math.min(8,Math.round(s.p.size*(a==='ts+'?1.2:1/1.2)*1000)/1000)); break;
    case 'sym': s.p.o=Math.round((s.p.a-s.p.b)/2*1000)/1000; $('#f-o').value=dispLen(s.p.o); break;
    case 'segadd': s.p.segs.push({len:niceDef(2),ang:90}); render(); commit(); openPanel(); return;
    case 'segdel': if(s.p.segs.length>(s.p.open?1:2)){s.p.segs.splice(+b.dataset.i,1);(s.op||[]).forEach(o=>{if(o.at) o.at=o.at.map(a=>!a||a[0]===+b.dataset.i?null:a[0]>+b.dataset.i?[a[0]-1,a[1],a[2]]:a);});} render(); commit(); openPanel(); return;
    case 'opdoor': case 'opwin': (s.op=s.op||[]).push(a==='opdoor'?{t:'door',w:0.8,h:2.05,q:1}:{t:'win',w:1.2,h:1.1,q:1}); if(!s.ht) s.ht=IMP?8*FT:2.7; render(); commit(); openPanel(); return;
    case 'opdel': s.op.splice(+b.dataset.i,1); if(!s.op.length) delete s.op; render(); commit(); openPanel(); return;
    case 'htall': sk.shapes.forEach(x=>{if(!isOpen(x)) x.ht=s.ht;}); commit(); toast(tt("גובה הקירות עודכן בכל החדרים")); return;
    case 'dup': { const c=JSON.parse(JSON.stringify(s)); c.id=uid(); c.x+=0.5; c.y+=0.5; c.name=s.name?s.name+tt(" (עותק)"):''; sk.shapes.push(c); commit(); select(c.id); return; }
    case 'front': { const i=sk.shapes.indexOf(s); sk.shapes.splice(i,1); sk.shapes.push(s); break; }
    case 'back': { const i=sk.shapes.indexOf(s); sk.shapes.splice(i,1); sk.shapes.unshift(s); break; }
    case 'del':
      removeSel(); return;
  }
  render(); updInfo(); commit();
});
sheet.addEventListener('focusin',e=>{const t=e.target; if(t.dataset&&t.dataset.pos){focusOp=t.dataset.pos;render();} if(t.dataset&&t.dataset.seg!=null){focusSide=+t.dataset.seg;render();}});
sheet.addEventListener('focusout',e=>{if(focusOp){focusOp=null;render();updPlaces();} if(focusSide!=null){focusSide=null;render();}});
function removeSel(){ const l=chosen(); if(!l.length) return; sk.shapes=sk.shapes.filter(x=>!l.includes(x)); commit(); select(null); const j=lastJSON; toast(l.length>1?tt("הצורות נמחקו"):tt("הצורה נמחקה"),{label:tt("ביטול"),run:()=>{ if(lastJSON===j) undo(); }}); }
function select(id){ sel=id; multi=[]; if(picking) setPicking(false); openPanel(); render(); }
function addCopies(list){
  const c=list.map(s=>{const x=clone(s); x.id=uid(); delete x.lock; x.x+=0.5; x.y+=0.5; return x;}); sk.shapes.push(...c); commit(); selectMany(c.map(x=>x.id)); return c;
}

/* ---------- hand drawing ---------- */
const toW=p=>[(p.x-view.ox)/view.k,(p.y-view.oy)/view.k];
function segDist(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy;if(L2<1e-12)return dist(p,a);
  let t=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L2;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy);}
function rdp(P,eps){
  if(P.length<3) return P.slice(); let dm=0,ix=0; const a=P[0],b=P[P.length-1];
  for(let i=1;i<P.length-1;i++){const d=segDist(P[i],a,b);if(d>dm){dm=d;ix=i;}}
  if(dm>eps){const l=rdp(P.slice(0,ix+1),eps),r=rdp(P.slice(ix),eps);return l.slice(0,-1).concat(r);}
  return [a,b];
}
// snap side directions to 15° steps, merge straight runs, and (for closed shapes) nudge lengths so the outline closes cleanly
function straighten(P,closed){
  const step=Math.PI/12,n=P.length,m=closed?n:n-1,minL=12/view.k;
  let sides=[];
  for(let i=0;i<m;i++){const a=P[i],b=P[(i+1)%n],L=dist(a,b);if(L<minL)continue;
    sides.push({h:Math.round(Math.atan2(b[1]-a[1],b[0]-a[0])/step),L});}
  const same=(x,y)=>((x.h-y.h)%24+24)%24===0;
  const merged=[];sides.forEach(sd=>{const l=merged[merged.length-1];if(l&&same(l,sd))l.L+=sd.L;else merged.push({...sd});});
  if(closed) while(merged.length>1&&same(merged[0],merged[merged.length-1])){merged[0].L+=merged.pop().L;}
  sides=merged; if(sides.length<(closed?3:1)) return null;
  const hs=sides.map(sd=>sd.h*step);
  if(closed){
    let a=0,b=0,c=0,rx=0,ry=0;
    sides.forEach((sd,i)=>{const cs=Math.cos(hs[i]),sn=Math.sin(hs[i]);a+=cs*cs;b+=cs*sn;c+=sn*sn;rx+=cs*sd.L;ry+=sn*sd.L;});
    const det=a*c-b*b;
    if(Math.abs(det)>1e-9){const lx=(c*rx-b*ry)/det,ly=(a*ry-b*rx)/det;
      const nl=sides.map((sd,i)=>sd.L-(Math.cos(hs[i])*lx+Math.sin(hs[i])*ly));
      if(nl.every((v,i)=>v>sides[i].L*0.4)) nl.forEach((v,i)=>sides[i].L=v);}
  }
  sides.forEach(sd=>sd.L=Math.max(IMP?IN:0.05,snapLen(sd.L)));
  const out=[[0,0]],cnt=closed?sides.length-1:sides.length;
  for(let i=0;i<cnt;i++){const l=out[out.length-1];out.push([l[0]+sides[i].L*Math.cos(hs[i]),l[1]+sides[i].L*Math.sin(hs[i])]);}
  const bb=Q=>{let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;Q.forEach(([x,y])=>{x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);});return [(x0+x1)/2,(y0+y1)/2];};
  const c0=bb(P),c1=bb(out);
  return out.map(([x,y])=>[x+c0[0]-c1[0],y+c0[1]-c1[1]]);
}
function polyToShape(P,closed){
  let pts=P.map(p=>p.slice()); if(closed&&sarea(pts)<0) pts.reverse();
  const n=pts.length,hs=[],segs=[];
  for(let i=0;i<n-1;i++) hs.push(Math.atan2(pts[i+1][1]-pts[i][1],pts[i+1][0]-pts[i][0]));
  for(let i=0;i<n-1;i++){
    let ang=90; if(i<n-2){let t=(hs[i+1]-hs[i])*180/Math.PI;t=((t+180)%360+360)%360-180;ang=Math.round((180-t)*10)/10;}
    segs.push({len:Math.round(dist(pts[i],pts[i+1])*100)/100,ang});
  }
  const cnt=sk.shapes.filter(x=>x.kind==='free'&&!!x.p.open===!closed).length+1;
  const s={id:uid(),kind:'free',name:closed?tt("שרטוט ")+cnt:'',p:{segs,open:!closed},x:0,y:0,rot:normRot(hs[0]*180/Math.PI),color:PALETTE[sk.shapes.length%PALETTE.length]};
  const g=geom(s); s.x=Math.round((pts[0][0]-g.w[0][0])*1000)/1000; s.y=Math.round((pts[0][1]-g.w[0][1])*1000)/1000;
  return s;
}
function snapCand(w){
  const L=draw.pts[draw.pts.length-1],thr=14/view.k;
  if(draw.pts.length>=3&&dist(w,draw.pts[0])<thr*1.5) return {pt:draw.pts[0].slice(),start:true};
  if(magnet){let best=null,bd=thr;sk.shapes.forEach(s=>snapPts(s).forEach(q=>{const d=dist(w,q);if(d<bd){bd=d;best=q;}}));
    if(best) return {pt:best.slice()};}
  if(L&&magnet){let d=dist(L,w),a=Math.atan2(w[1]-L[1],w[0]-L[0]);a=Math.round(a/(Math.PI/12))*(Math.PI/12);d=snapLen(d);
    return {pt:[L[0]+d*Math.cos(a),L[1]+d*Math.sin(a)]};}
  return {pt:w};
}
function drawOverlay(){
  if(!draw) return '';
  const S=w=>[w[0]*view.k+view.ox,w[1]*view.k+view.oy],J=Q=>Q.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
  if(draw.stroke) return `<polyline class="dstroke" points="${J(draw.stroke.map(S))}"/>`;
  const P=draw.pts.map(S); let o='';
  const lab=(a,b,L)=>{const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2-12;return `<text class="ca" x="${x}" y="${y}" font-size="13" text-anchor="middle" stroke-width="4">${fL(L)}</text>`;};
  if(P.length>1) o+=`<polyline class="dline" points="${J(P)}"/>`;
  for(let i=0;i<P.length-1;i++) o+=lab(P[i],P[i+1],dist(draw.pts[i],draw.pts[i+1]));
  if(draw.prev){const q=S(draw.prev.pt);
    if(P.length){const a=P[P.length-1];o+=`<line class="dprev" x1="${a[0]}" y1="${a[1]}" x2="${q[0]}" y2="${q[1]}"/>`+lab(a,q,dist(draw.pts[draw.pts.length-1],draw.prev.pt));}
    o+=`<circle class="dcur" cx="${q[0]}" cy="${q[1]}" r="${draw.prev.start?13:7}"/>`;}
  P.forEach((p,i)=>{const st=i===0&&P.length>=3;o+=`<circle class="${st?'dstart':'dvtx'}" cx="${p[0]}" cy="${p[1]}" r="${st?9:4.5}"/>`;});
  return o;
}
function updDrawBar(){
  $('#drawbar').hidden=!draw; svg.classList.toggle('drawing',!!draw);
  if(!draw) return;
  $('#addGroup').hidden=true;
  $('#dmPts').classList.toggle('on',draw.mode==='pts'); $('#dmFree').classList.toggle('on',draw.mode==='free');
  $('#dUndo').hidden=$('#dDone').hidden=draw.mode!=='pts';
  $('#dUndo').disabled=!draw.pts.length; $('#dDone').disabled=draw.pts.length<2;
  $('#dhint').textContent=draw.mode==='pts'
    ?(draw.pts.length<3?tt("גע בלוח כדי לסמן נקודות. אפשר לגרור לפני שמרימים את האצבע."):tt("לסגירת הצורה גע בנקודת ההתחלה (העיגול הגדול). „סיום\" משאיר קו פתוח בנקודה האחרונה."))
    :tt("צייר עם האצבע. אם תסיים ליד נקודת ההתחלה הצורה תיסגר. הקווים מתיישרים אוטומטית.");
}
function startDraw(){ leaveTrace(); select(null); draw={mode:drawMode,pts:[],prev:null,stroke:null}; updDrawBar(); render(); }
function endDraw(){ draw=null; updDrawBar(); $('#addGroup').hidden=false; render(); }
function finishDraw(closed,P){
  P=P||draw.pts;
  if(P.length<(closed?3:2)){toast(closed?tt("צורה סגורה צריכה לפחות 3 נקודות"):tt("צריך לפחות 2 נקודות"));return;}
  const s=polyToShape(P,closed); sk.shapes.push(s); commit(); endDraw(); select(s.id);
  toast(tt("אפשר עכשיו לתקן את אורך כל צלע בחלונית"));
}
function drawDown(p){
  if(draw.mode==='free'){draw.stroke=[toW(p)];}
  else draw.prev=snapCand(toW(p));
  act={type:'drawing'}; render();
}
function drawMove(p){
  if(draw.mode==='free'&&draw.stroke){const w=toW(p),l=draw.stroke[draw.stroke.length-1];if(dist(w,l)*view.k>2){draw.stroke.push(w);render();}}
  else if(draw.mode==='pts'){draw.prev=snapCand(toW(p));render();}
}
function drawUp(p){
  if(draw.mode==='free'){
    let P=draw.stroke; draw.stroke=null; if(!P||P.length<2){render();return;}
    P=rdp(P,8/view.k); let closed=false;
    if(P.length>=4&&dist(P[0],P[P.length-1])*view.k<40){closed=true;P.pop();}
    if(magnet){const Q=straighten(P,closed); if(Q) P=Q;}
    if(P.length<(closed?3:2)||(!closed&&dist(P[0],P[P.length-1])*view.k<10)){toast(tt("הקו קצר מדי, נסה שוב"));render();return;}
    finishDraw(closed,P); return;
  }
  const c=snapCand(toW(p)); draw.prev=null;
  if(c.start){finishDraw(true);return;}
  const l=draw.pts[draw.pts.length-1];
  if(!l||dist(l,c.pt)*view.k>=8) draw.pts.push(c.pt);
  updDrawBar(); render();
}
$('#drawBtn').onclick=startDraw;
$('#dmPts').onclick=()=>{drawMode='pts';draw.mode='pts';draw.stroke=null;updDrawBar();render();};
$('#dmFree').onclick=()=>{drawMode='free';draw.mode='free';draw.pts=[];draw.prev=null;updDrawBar();render();};
$('#dUndo').onclick=()=>{draw.pts.pop();updDrawBar();render();};
$('#dDone').onclick=()=>finishDraw(false);
$('#dCancel').onclick=endDraw;
function goBoard(){ closeModal(); if(!$('#ai').hidden&&isMobile()) closeAI(); }

/* ---------- adding ---------- */
function showPicker(){
  leaveTrace();
  modal(`<h2>${tt("איזו צורה להוסיף?")}<button class="ib" data-close aria-label="${esc(tt("סגירה"))}">${ic('x')}</button></h2><div class="picks">`+
    Object.keys(KIND_LABEL).filter(k=>!NOTE(k)).map(k=>`<button class="pick" data-kind="${k}"><svg viewBox="0 0 40 30">${PICK_ICON[k]}</svg>${KIND_LABEL[k]}</button>`).join('')+
    `</div><div class="picksec">${tt("הערות על הסקיצה")}</div><div class="picks">`+
    Object.keys(KIND_LABEL).filter(NOTE).map(k=>`<button class="pick" data-kind="${k}"><svg viewBox="0 0 40 30">${PICK_ICON[k]}</svg>${KIND_LABEL[k]}</button>`).join('')+
    `</div><div class="btnrow"><button class="chip" id="planBtn">${ic('file')} ${sk.bg?tt("התוכנית שברקע"):tt("שרטוט מעל תוכנית מצולמת")}</button></div><div class="hint" style="margin-top:12px">${tt("הצורה תופיע במרכז הלוח. אחר כך מזינים מידות, גוררים למקום ומסובבים בידית העגולה.")}</div>`);
  $('#planBtn').onclick=openPlan;
}
function defParams(kind){
  const p=clone(DEF[kind]); if(!IMP) return p;
  Object.keys(p).forEach(k=>{if(k!=='n'&&k!=='size'&&typeof p[k]==='number') p[k]=niceDef(p[k]);});
  if(p.segs) p.segs.forEach(g=>g.len=niceDef(g.len));
  return p;
}
// The free spot nearest to where the new shape was going to land, so rooms added one after another never pile up.
function freeSpot(s){
  const box=o=>{const w=geom(o).w,c=geom(o).circle,xs=w.map(p=>p[0]),ys=w.map(p=>p[1]);return c?[o.x-c,o.y-c,o.x+c,o.y+c]:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];};
  const B=sk.shapes.filter(o=>!isOpen(o)).map(box),m=box(s),w=m[2]-m[0],h=m[3]-m[1],G=.5;
  const free=([x,y])=>B.every(b=>x>=b[2]||x+w<=b[0]||y>=b[3]||y+h<=b[1]); if(free([m[0],m[1]])) return;
  const d=([x,y])=>Math.hypot(x-m[0],y-m[1]);
  const best=B.flatMap(b=>[[b[2]+G,m[1]],[b[0]-G-w,m[1]],[m[0],b[3]+G],[m[0],b[1]-G-h],[b[2]+G,b[1]],[b[0],b[3]+G]]).filter(free).sort((a,b)=>d(a)-d(b))[0];
  if(best){ s.x=Math.round((s.x+best[0]-m[0])*100)/100; s.y=Math.round((s.y+best[1]-m[1])*100)/100; }
}
function addShape(kind){
  closeModal();
  const r=svg.getBoundingClientRect(); W=r.width; H=r.height;
  const sy=isMobile()?H*0.26:H/2;
  const wx=(W/2-view.ox)/view.k, wy=(sy-view.oy)/view.k;
  const n=sk.shapes.filter(s=>s.kind===kind).length+1;
  const s={id:uid(),kind,name:kind==='line'||kind==='arrow'?'':kind==='text'?tt("טקסט"):SHORT[kind]+' '+n,p:defParams(kind),
    x:Math.round(wx*10)/10,y:Math.round(wy*10)/10,rot:0,color:NOTE(kind)?PALETTE[3]:PALETTE[sk.shapes.length%PALETTE.length]};
  if(kind==='arrow') s.labels=false;
  if(!isOpen(s)) freeSpot(s);
  sk.shapes.push(s); commit(); select(s.id);
  // make sure the new shape fits on screen
  const g=geom(s); const sz=Math.max(g.hw,g.hh)*2*view.k; const avail=isMobile()?H*0.4:Math.min(W,H)*0.6;
  const cx=s.x*view.k+view.ox,cy=s.y*view.k+view.oy,off=cx-sz/2<0||cx+sz/2>W||cy-sz/2<0||cy+sz/2>(isMobile()?H*.5:H);
  if(kind!=='text'&&off&&sz<=avail&&sz>=30){ view.ox+=W/2-cx; view.oy+=sy-cy; render(); }
  else if(kind!=='text'&&(sz>avail||sz<30)){ const k=Math.max(4,Math.min(400,avail/(Math.max(g.hw,g.hh)*2))); view.k=k; view.ox=W/2-s.x*k; view.oy=sy-s.y*k; render(); }
  setTimeout(()=>{const f=kind==='text'?$('#f-name'):sheet.querySelector('[data-f],[data-seg]'); if(f&&(kind==='text'||!isMobile())){f.focus();if(kind==='text')f.select();}},50);
}

/* ---------- pointer interaction ---------- */
const ptrs=new Map(); let act=null;
function spt(e){const r=svg.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
function snapPts(s){if(s.kind==='text')return [];const g=geom(s);return g.circle?[[s.x-g.circle,s.y],[s.x+g.circle,s.y],[s.x,s.y-g.circle],[s.x,s.y+g.circle]]:g.w;}
svg.addEventListener('pointerdown',e=>{
  try{svg.setPointerCapture(e.pointerId);}catch(_){}
  const p=spt(e); ptrs.set(e.pointerId,p);
  if(ptrs.size===2){
    const [a,b]=[...ptrs.values()];
    if(act&&act.moved&&['drag','rot','op','bg'].includes(act.type)) commit();
    if(draw){draw.prev=null;draw.stroke=null;}
    act={type:'pinch',d0:Math.hypot(b.x-a.x,b.y-a.y)||1,m0:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},v0:{...view}};
    return;
  }
  if(ptrs.size>2) return;
  if(draw){drawDown(p);return;}
  if(trace){traceDown(p);return;}
  const on=e.target.closest&&e.target.closest('[data-opn]');
  if(on&&cur()&&!cur().lock){ const s=cur(),g=geom(s),[i,n]=on.dataset.opn.split(',').map(Number),o=opens(s,g).find(x=>x.i===i&&x.n===n); if(o){ act={type:'op',s,i,n,sx:p.x,sy:p.y,grab:onWall(s,g,p,o.wall).d-o.from-o.w/2,moved:false}; return; } }
  const rt=e.target.closest&&e.target.closest('[data-rot]'),sh=e.target.closest&&e.target.closest('[data-id]');
  if(rt&&cur()&&!cur().lock){ act={type:'rot',moved:false}; }
  else if(sh){
    const s=sk.shapes.find(x=>x.id===sh.dataset.id); if(!s) return;
    const had=multi.includes(s.id),add=picking||e.shiftKey||e.ctrlKey||e.metaKey; let tap='';
    if(add){ if(had) tap='drop'; else selectMany([...chosen().map(x=>x.id),s.id]); }
    else if(had) tap='only'; else if(sel!==s.id) select(s.id);
    const moving=(multi.length?chosen():[s]).filter(o=>!o.lock);
    const rel=moving.flatMap(o=>snapPts(o)).map(([x,y])=>[x-s.x,y-s.y]);
    const others=[]; sk.shapes.forEach(o=>{if(!moving.includes(o)) snapPts(o).forEach(q=>others.push(q));});
    if(s.lock&&!tap&&!add){ act={type:'pan',sx:p.x,sy:p.y,ox:view.ox,oy:view.oy,moved:true}; return; }
    act={type:'drag',s,tap,still:s.lock,items:moving.map(o=>[o,o.x,o.y]),sx:p.x,sy:p.y,x0:s.x,y0:s.y,rel,others,moved:false};
  }else if(picking||e.shiftKey) act={type:'box',sx:p.x,sy:p.y,x:p.x,y:p.y,moved:false};
  else act={type:'pan',sx:p.x,sy:p.y,ox:view.ox,oy:view.oy,moved:false};
});
svg.addEventListener('pointermove',e=>{
  if(!ptrs.has(e.pointerId)) return; const p=spt(e); ptrs.set(e.pointerId,p);
  if(!act) return;
  if(act.type==='pinch'&&ptrs.size>=2){
    const [a,b]=[...ptrs.values()],d=Math.hypot(b.x-a.x,b.y-a.y),m={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    const k=Math.max(3,Math.min(600,act.v0.k*d/act.d0));
    const wx=(act.m0.x-act.v0.ox)/act.v0.k,wy=(act.m0.y-act.v0.oy)/act.v0.k;
    view={k,ox:m.x-wx*k,oy:m.y-wy*k}; render(); return;
  }
  if(act.type==='drawing'){ if(draw) drawMove(p); return; }
  if(act.type==='end'){ if(trace&&trace.ends) trace.ends[act.i]=toPicture(sk.bg,toW({x:p.x+act.dx,y:p.y+act.dy})); render(); return; }
  if(act.type==='bg'){ if(!sk.bg||(!act.moved&&Math.hypot(p.x-act.sx,p.y-act.sy)<3)) return; act.moved=true; sk.bg.x=act.x+(p.x-act.sx)/view.k; sk.bg.y=act.y+(p.y-act.sy)/view.k; render(); return; }
  if(act.type==='pan'){
    if(!act.moved&&Math.hypot(p.x-act.sx,p.y-act.sy)<5) return; act.moved=true;
    view.ox=act.ox+p.x-act.sx; view.oy=act.oy+p.y-act.sy; render();
  }else if(act.type==='drag'){
    if(act.still||(!act.moved&&Math.hypot(p.x-act.sx,p.y-act.sy)<3)) return; act.moved=true;
    let nx=act.x0+(p.x-act.sx)/view.k, ny=act.y0+(p.y-act.sy)/view.k;
    if(magnet){
      const thr=11/view.k; let bx=thr,by=thr,ax=0,ay=0;
      act.rel.forEach(([rx,ry])=>{const vx=nx+rx,vy=ny+ry; act.others.forEach(([qx,qy])=>{const dx=qx-vx,dy=qy-vy; if(Math.abs(dx)<Math.abs(bx)){bx=dx;ax=dx;} if(Math.abs(dy)<Math.abs(by)){by=dy;ay=dy;}});});
      nx+=ax; ny+=ay;
    }
    act.items.forEach(([o,x,y])=>{ o.x=Math.round((x+nx-act.x0)*1000)/1000; o.y=Math.round((y+ny-act.y0)*1000)/1000; }); render();
  }else if(act.type==='box'){
    if(!act.moved&&Math.hypot(p.x-act.sx,p.y-act.sy)<5) return; act.moved=true; act.x=p.x; act.y=p.y; render();
  }else if(act.type==='op'){
    if(!act.moved&&Math.hypot(p.x-act.sx,p.y-act.sy)<4) return; act.moved=true; moveOpening(act,p); render();
  }else if(act.type==='rot'){
    const s=cur(); if(!s) return; act.moved=true;
    const cx=s.x*view.k+view.ox,cy=s.y*view.k+view.oy;
    let a=Math.atan2(p.y-cy,p.x-cx)*180/Math.PI+90;
    a=magnet?Math.round(a/15)*15:Math.round(a);
    s.rot=normRot(a); const f=$('#f-rot'); if(f) f.value=s.rot; render();
  }
});
// Nearest point of a room's walls to a point on screen (or of one wall): {wall, d: metres along it, L, off: how far away}
function onWall(s,g,p,only){
  const [x,y]=toW(p),Ls=sideLens(g); let best=null;
  if(g.circle){ const a=Math.atan2(y-s.y,x-s.x); return {wall:0,d:((a+2*Math.PI)%(2*Math.PI))*g.circle,L:Ls[0]}; }
  Ls.forEach((L,i)=>{ if(L<1e-6||(only!=null&&only!==i)) return; const a=g.w[i],b=g.w[(i+1)%g.w.length],off=segDist([x,y],a,b);
    if(!best||off<best.off-1e-9) best={wall:i,L,off,d:((x-a[0])*(b[0]-a[0])+(y-a[1])*(b[1]-a[1]))/L}; });
  return best;
}
// Give every door and window of a room a stored place, so that moving one does not make the others jump.
function freeze(s){
  const g=geom(s),Ls=sideLens(g); s.op.forEach(o=>{ o.at=o.at||[]; });
  opens(s,g).forEach(o=>{ const at=s.op[o.i].at; for(let k=at.length;k<o.n;k++) at[k]=null; if(!at[o.n]||!(Ls[at[o.n][0]]>1e-6)) at[o.n]=[o.wall,(o.from+o.w/2)/Ls[o.wall],o.flags]; });
}
function moveOpening(a,p){
  const {s,i,n}=a; freeze(s); const o=s.op[i]; if(!o.at[n]) return;
  const g=geom(s),t=onWall(s,g,p),w=Math.min(o.w,t.L); let from=Math.max(0,Math.min(t.L-w,t.d-a.grab-w/2));
  if(magnet){ const thr=8/view.k; if(t.L-w-from<thr) from=t.L-w; else if(Math.abs(from-(t.L-w)/2)<thr) from=(t.L-w)/2; else from=Math.min(t.L-w,snapLen(from)); }
  o.at[n]=[t.wall,Math.round((from+w/2)/t.L*1e5)/1e5,o.at[n][2]&3];
}
function pickBox(b){
  const x0=Math.min(b.sx,b.x),x1=Math.max(b.sx,b.x),y0=Math.min(b.sy,b.y),y1=Math.max(b.sy,b.y);
  const hit=sk.shapes.filter(s=>{ const g=geom(s),P=g.w.map(([x,y])=>[x*view.k+view.ox,y*view.k+view.oy]),X=P.map(q=>q[0]),Y=P.map(q=>q[1]); return Math.max(...X)>=x0&&Math.min(...X)<=x1&&Math.max(...Y)>=y0&&Math.min(...Y)<=y1; });
  selectMany([...new Set([...chosen(),...hit].map(s=>s.id))]);
}
function endPtr(e){
  if(!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId);
  if(!act) return;
  if(act.type==='pinch'){ if(ptrs.size===0) act=null; else act={type:'none'}; return; }
  if(ptrs.size>0) return;
  if(act.type==='drawing'){ act=null; if(!draw) return;
    if(e.type==='pointerup') drawUp(spt(e)); else {draw.prev=null;draw.stroke=null;render();}
    return; }
  const done=act; act=null;
  if(['drag','rot','op','bg'].includes(done.type)&&done.moved){ commit(); if(done.type==='op'){ render(); updPlaces(); } return; }
  if(done.type==='box'){ if(e.type==='pointerup'&&done.moved) pickBox(done); else render(); return; }
  if(done.moved||e.type!=='pointerup') return;
  if(done.type==='pan'&&(sel||multi.length)) select(null);
  if(done.tap==='only') select(done.s.id); else if(done.tap==='drop') selectMany(multi.filter(id=>id!==done.s.id));
  if(done.type==='op'){ freeze(done.s); const o=done.s.op[done.i],a=o.at[done.n]; if(a){ a[2]=a[2]&GUESS||o.t==='win'?a[2]&3:(a[2]+1)&3; render(); commit(); } }
}
svg.addEventListener('pointerup',endPtr); svg.addEventListener('pointercancel',endPtr);
svg.addEventListener('wheel',e=>{e.preventDefault();const p=spt(e);zoomAt(p,Math.exp(-e.deltaY*0.0016));},{passive:false});
function zoomAt(p,f){const k=Math.max(3,Math.min(600,view.k*f)),wx=(p.x-view.ox)/view.k,wy=(p.y-view.oy)/view.k;view={k,ox:p.x-wx*k,oy:p.y-wy*k};render();}
$('#zinBtn').onclick=()=>zoomAt({x:W/2,y:H/2},1.3);
$('#zoutBtn').onclick=()=>zoomAt({x:W/2,y:H/2},1/1.3);
$('#fitBtn').onclick=()=>{fit();render();};
$('#magBtn').onclick=()=>{magnet=!magnet;$('#magBtn').classList.toggle('on',magnet);toast(magnet?tt("הצמדה פעילה: פינות מתיישרות, סיבוב בקפיצות של 15°"):tt("הצמדה כבויה: תנועה וסיבוב חופשיים"));};
$('#addBtn').onclick=showPicker;
$('#undoBtn').onclick=undo; $('#redoBtn').onclick=redo;
document.addEventListener('keydown',e=>{
  const inField=/INPUT|TEXTAREA|SELECT/.test(document.activeElement&&document.activeElement.tagName),mod=e.ctrlKey||e.metaKey,key=e.key.toLowerCase();
  if(!modalEl.hidden){ if(e.key==='Escape') closeModal(); else if(e.key==='Tab') trapTab(e); return; }   // a dialog is open: nothing behind it reacts
  if(mod&&key==='s'){ e.preventDefault(); flushNow(); toast(savedText()); return; }
  if(!docv.hidden) return;
  if(draw&&!inField){
    if(e.key==='Escape'){endDraw();return;}
    if(e.key==='Enter'&&draw.mode==='pts'){finishDraw(false);return;}
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'||e.key==='Backspace'){e.preventDefault();draw.pts.pop();updDrawBar();render();return;}
    return;
  }
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!inField){e.preventDefault();e.shiftKey?redo():undo();return;}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'&&!inField){e.preventDefault();redo();return;}
  if(inField) return; if(trace){ if(e.key==='Escape'){ if(trace.step==='scale') endScale(false); else leaveTrace(); } return; } const list=chosen();
  if(mod&&key==='v'&&clip){ e.preventDefault(); clip=addCopies(clip).map(clone); return; }
  if(mod&&key==='a'&&sk.shapes.length){ e.preventDefault(); selectMany(sk.shapes.map(s=>s.id)); return; }
  if(!mod&&!e.altKey){
    if(e.key==='?'){ showKeys(); return; }
    if(key==='+'||key==='='){ zoomAt({x:W/2,y:H/2},1.3); return; } if(key==='-'){ zoomAt({x:W/2,y:H/2},1/1.3); return; } if(key==='0'){ fit(); render(); return; }
    if(e.code==='KeyN'){ e.preventDefault(); showPicker(); return; } if(e.code==='KeyD'){ e.preventDefault(); startDraw(); return; }
  }
  if(e.key==='Escape') select(null);
  if(!list.length) return;
  if(mod&&key==='c'&&!String(getSelection())){ clip=clone(list); toast(tt("הועתק. אפשר להדביק גם בסקיצה אחרת")); return; }
  if(mod&&key==='d'){ e.preventDefault(); clip=addCopies(list).map(clone); return; }
  if(e.key==='Delete'||e.key==='Backspace'){ e.preventDefault(); removeSel(); return; }
  const free=list.filter(s=>!s.lock); if(!free.length) return;
  const st=e.shiftKey?0.5:0.05,mv={ArrowLeft:[-st,0],ArrowRight:[st,0],ArrowUp:[0,-st],ArrowDown:[0,st]}[e.key];
  if(mv){e.preventDefault();free.forEach(s=>{s.x=Math.round((s.x+mv[0])*1000)/1000;s.y=Math.round((s.y+mv[1])*1000)/1000;});render();commit();}
});
let clip=null;
new ResizeObserver(()=>render()).observe($('#wrap'));

/* ---------- sketch name ---------- */
$('#skname').addEventListener('input',e=>{sk.name=e.target.value;scheduleSave();});

/* ---------- modal + toast ---------- */
const modalEl=$('#modal'); let view3d=null;
let backTo=null;
function modal(h,wide){
  if(modalEl.hidden) backTo=document.activeElement;
  modalEl.innerHTML=`<div class="card${wide?' wide':''}" role="dialog" aria-modal="true" tabindex="-1">${h}</div>`; modalEl.hidden=false;
  const card=modalEl.firstChild,t=card.querySelector('h2'); if(t) card.setAttribute('aria-label',t.textContent.trim());
  card.focus({preventScroll:true});
}
function closeModal(){ if(modalEl.hidden) return; const priced=!!$('#qSum'); modalEl.hidden=true; modalEl.innerHTML=''; if(view3d){ view3d.destroy(); view3d=null; } if(priced&&doc) renderDoc(); if(refreshT) setTimeout(afterRemoteSync,0); if(backTo&&backTo.isConnected&&backTo!==document.body) backTo.focus({preventScroll:true}); backTo=null; }
function trapTab(e){
  const f=[...modalEl.querySelectorAll('button,a[href],input,select,textarea,summary')].filter(x=>!x.disabled&&x.offsetParent); if(!f.length) return;
  const i=f.indexOf(document.activeElement); if(e.shiftKey?i<=0:i===f.length-1){ e.preventDefault(); f[e.shiftKey?f.length-1:0].focus(); }
}
modalEl.addEventListener('click',e=>{
  if(e.target===modalEl||e.target.closest('[data-close]')){closeModal();return;}
  const k=e.target.closest('[data-kind]'); if(k){addShape(k.dataset.kind);return;}
});
let toastT;
function toast(t,action){
  const el=$('#toast'); el.textContent=t; el.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>el.hidden=true,action?7000:2800);
  if(action){ const b=document.createElement('button'); b.textContent=action.label; b.onclick=()=>{ el.hidden=true; action.run(); }; el.append(b); }
}

/* ---------- summary ---------- */
function rowsData(sx=sk){
  return sx.shapes.filter(s=>!isOpen(s)).map(s=>{const m=measures(s,geom(s));return {name:s.name||SHORT[s.kind],kind:SHORT[s.kind],area:m.area,per:m.per,inc:s.include!==false};});
}
$('#totalBtn').onclick=()=>{
  const rows=rowsData(),tot=rows.filter(r=>r.inc).reduce((t,r)=>t+r.area,0);
  if(!rows.length){toast(tt("אין עדיין צורות בשרטוט"));return;}
  modal(`<h2>${tt("סיכום שטחים")}<button class="ib" data-close aria-label="${esc(tt("סגירה"))}">${ic('x')}</button></h2><div class="tbl"><table><thead><tr><th>${tt("שם")}</th><th>${tt("צורה")}</th><th class="n">${tt("שטח (")}${uA()})</th><th class="n">${tt("היקף (")}${uL()})</th></tr></thead><tbody>`+
    rows.map(r=>`<tr style="${r.inc?'':'color:var(--ink-2)'}"><td>${esc(r.name)}${r.inc?'':tt(" <small>(לא נספר)</small>")}</td><td>${r.kind}</td><td class="n">${fA(r.area)}</td><td class="n">${fL(r.per)}</td></tr>`).join('')+
    `</tbody><tfoot><tr><td colspan="2">${tt("סה״כ")}</td><td class="n">${fA(tot)}</td><td></td></tr></tfoot></table></div>
    <div class="btnrow"><button class="primary" id="copySum">${''}${tt("העתקת הסיכום כטקסט")}</button></div><div class="hint" id="copyFallback" hidden></div>`);
  $('#copySum').onclick=()=>{
    const txt=sk.name+'\n'+rows.map(r=>`${r.name}: ${fAU(r.area)}, ${tt('היקף')} ${fLU(r.per)}${r.inc?'':' '+tt('(לא נספר)')}`).join('\n')+`\n${tt('סה״כ')}: ${fAU(tot)}`;
    const fb=()=>{const h=$('#copyFallback');h.hidden=false;h.innerHTML=`<textarea style="width:100%;height:140px;font:inherit" readonly>${esc(txt)}</textarea>`;h.querySelector('textarea').select();};
    try{navigator.clipboard.writeText(txt).then(()=>toast(tt("הסיכום הועתק")),fb);}catch(_){fb();}
  };
};

/* ---------- my sketches, project documents and the trash ---------- */
const xBtn=()=>`<button class="ib" data-close aria-label="${esc(tt("סגירה"))}">${ic('x')}</button>`;
let listQ='',listSort='new';
function listTabs(active){
  const n=Object.values(local.all()).filter(x=>x.deleted).length;
  return `<div class="tabs"><button class="${active==='sk'?'on':''}" data-tab="sk">${tt("סקיצות")}</button>${shows('docs')?`<button class="${active==='pj'?'on':''}" data-tab="pj">${tt("מסמכי פרויקט")}</button>`:''}${n||active==='tr'?`<button class="${active==='tr'?'on':''}" data-tab="tr">${tt("פח")} (${n})</button>`:''}</div>`;
}
modalEl.addEventListener('click',e=>{const t=e.target.closest('[data-tab]');if(!t)return; ({pj:showProjects,tr:showTrash}[t.dataset.tab]||showList)();});
const norm=s=>String(s||'').toLowerCase();
function pickRows(list){
  const q=norm(listQ).trim().split(/\s+/).filter(Boolean),hay=x=>norm([x.name,x.meta&&x.meta.client,x.meta&&x.meta.address,x.quote&&x.quote.client,x.quote&&x.quote.address,...x.shapes.map(s=>s.name)].join(' '));
  const by={new:byNewest,name:(a,b)=>String(a.name).localeCompare(String(b.name),LOCALE),area:(a,b)=>skArea(b)-skArea(a)}[listSort]||byNewest;
  return list.filter(x=>{const h=hay(x);return q.every(w=>h.includes(w));}).sort((a,b)=>(b.fav===true)-(a.fav===true)||by(a,b));
}
const listBar=area=>`<div class="lbar"><input id="lq" type="search" value="${esc(listQ)}" placeholder="${esc(tt("חיפוש לפי שם, לקוח, כתובת או חדר"))}" aria-label="${esc(tt("חיפוש"))}"><select id="lsort" aria-label="${esc(tt("מיון"))}"><option value="new">${tt("החדשות קודם")}</option><option value="name">${tt("לפי שם")}</option>${area?`<option value="area">${tt("לפי שטח")}</option>`:''}</select></div>`;
function bindBar(draw){
  const q=$('#lq'),so=$('#lsort'); if(!q) return; so.value=listSort; if(!so.value) so.value=listSort='new';
  q.oninput=()=>{listQ=q.value;draw();}; so.onchange=()=>{listSort=so.value;draw();};
}
async function openFromList(s){ await closeDoc(); docReturn=null; $('#backDoc').hidden=true; openSketch(clone(s)); closeModal(); if(!$('#ai').hidden&&isMobile()) closeAI(); }
async function trash(id,again){
  try{ await flushSketch(); await store.trash(id,true); }catch(_){ toast(tt("המחיקה נכשלה")); return; }
  if(id===sk.id){ const l=liveSketches(); openSketch(l[0]?clone(l[0]):newSketch()); }
  if(doc&&doc.id===id){ docv.hidden=true; doc=null; setView(''); }
  again(); toast(tt("הועבר לפח"),{label:tt("ביטול"),run:async()=>{ await store.trash(id,false); if(!modalEl.hidden) again(); }});
}
async function fav(id,again){ const x=local.all()[id]; if(!x) return; if(x.fav) delete x.fav; else x.fav=true; x.updated=Date.now(); await store.save(x); if(id===sk.id){ if(x.fav) sk.fav=true; else delete sk.fav; sk.updated=x.updated; baseOf.set(sk,x.updated); } if(doc&&doc.id===id){ if(x.fav) doc.fav=true; else delete doc.fav; baseOf.set(doc,x.updated); } again(); }
const favBtn=s=>`<button class="ib${s.fav?' fav':''}" data-fav="${esc(s.id)}" aria-pressed="${!!s.fav}" title="${esc(tt("הצמדה לראש הרשימה"))}" aria-label="${esc(tt("הצמדה לראש הרשימה"))}">${s.fav?ic('star').replace('fill="none"','fill="currentColor"'):ic('star')}</button>`;
function bindRows(el,again){
  el.querySelectorAll('[data-fav]').forEach(b=>b.onclick=()=>fav(b.dataset.fav,again).catch(()=>toast(tt("השמירה נכשלה"))));
  el.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>trash(b.dataset.del,again));
}
async function showList(){
  const title=`<h2>${tt("הסקיצות שלי")}${xBtn()}</h2>`;
  modal(title+listTabs('sk')+`<div class="hint">${tt("טוען…")}</div>`); const mine=modalEl.firstChild;
  await flushSketch();
  const all=await store.list(); if(modalEl.firstChild!==mine) return;   // closed or switched tab while loading
  const list=all.filter(x=>!isProj(x)); if(sk.example&&!list.find(x=>x.id===sk.id)) list.unshift(sk);
  modal(`${title}${listTabs('sk')}<div class="btnrow" style="margin:0 0 12px"><button class="primary" id="newSk">${ic('plus').replace('<svg','<svg width="16" height="16" style="vertical-align:-3px"')} ${tt("סקיצה חדשה")}</button></div>${list.length>3||listQ?listBar(true):''}<div class="sklist" id="rows"></div>
   ${folder.supported()?`<div class="fold"><b>${tt("שמירה אוטומטית לתיקייה")}</b>${folder.path?`<span dir="ltr" class="fpath">${esc(folder.path)}</span><div class="btnrow" style="margin-top:6px"><button class="chip" id="fdPick">${tt("החלפת תיקייה")}</button><button class="chip" id="fdStop">${tt("הפסקה")}</button></div>`:`<span>${tt("כל סקיצה תישמר גם כקובץ בתיקייה שתבחר, ותתעדכן בכל שינוי. בחר תיקייה של Google Drive, OneDrive או Dropbox כדי לקבל גיבוי בענן.")}</span><div class="btnrow" style="margin-top:6px"><button class="primary" id="fdPick">${tt("בחירת תיקייה")}</button></div>`}</div>`:''}
   <div class="hint">${store.mode==='claude'?tt("הסקיצות נשמרות בחשבון שלך וזמינות מכל מכשיר."):store.mode==='drive'?tt("הסקיצות נשמרות ב-Google Drive שלך ומסתנכרנות בין המכשירים."):(IS_TAURI?tt("הסקיצות נשמרות במחשב הזה."):tt("הסקיצות נשמרות בדפדפן הזה בלבד."))+(cloud.configured()&&!cloud.user?tt(" התחבר לחשבון Google כדי לשמור אותן גם בענן."):tt(" קובץ גיבוי מאפשר להעביר אותן למכשיר אחר."))}</div>`);
  const draw=()=>{
    const rows=pickRows(list),el=$('#rows');
    el.innerHTML=rows.map(s=>`<div class="sk${s.id===sk.id?' cur':''}"><button class="go" data-open="${esc(s.id)}">${s.shapes.length?`<img class="thumb" alt="" src="${previewSrc(s)}">`:''}<span class="meta"><b>${esc(s.name||tt("ללא שם"))}</b><small>${dateStr(s.updated||Date.now())} · ${fAU(skArea(s))}${s.id===sk.id?` · <span style="color:var(--accent)">${tt("פתוחה")}</span>`:''}</small></span></button>
     ${s.example?'':favBtn(s)}<button class="ib" data-dupsk="${esc(s.id)}" title="${esc(tt("שכפול סקיצה (שמירה בשם אחר)"))}" aria-label="${esc(tt("שכפול סקיצה (שמירה בשם אחר)"))}">${ic('copy')}</button>
     ${s.example?'':`<button class="ib" data-del="${esc(s.id)}" title="${esc(tt("מחיקת סקיצה"))}" aria-label="${esc(tt("מחיקת סקיצה"))}">${ic('trash')}</button>`}</div>`).join('')||`<div class="hint">${tt("לא נמצאו סקיצות.")}</div>`;
    el.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{ const s=list.find(x=>x.id===b.dataset.open); if(s.id===sk.id&&docv.hidden) closeModal(); else openFromList(s.id===sk.id?sk:s); });
    el.querySelectorAll('[data-dupsk]').forEach(b=>b.onclick=async()=>{
      const src=list.find(x=>x.id===b.dataset.dupsk),c=copyOf(src.id===sk.id?sk:src);
      try{ await store.save(c); }catch(_){ toast(tt("אין מקום לשמירה: מחק סקיצות ישנות")); return; }
      await openFromList(c); toast(tt("נוצר עותק. השינויים יישמרו בעותק בלבד, המקור נשאר כמו שהיה"));
      setTimeout(()=>{const n=$('#skname'); n.focus(); n.select();},50);
    });
    bindRows(el,showList);
  };
  draw(); bindBar(draw);
  if($('#fdPick')) $('#fdPick').onclick=async()=>{ if(await folder.choose()){ setStatus(savedText()); showList(); } };
  if($('#fdStop')) $('#fdStop').onclick=()=>{ folder.stop(); setStatus(savedText()); showList(); };
  $('#newSk').onclick=async()=>{ await openFromList(newSketch()); scheduleSave(); };
}
async function showProjects(){
  const title=`<h2>${tt("מסמכי פרויקט")}${xBtn()}</h2>`;
  modal(title+listTabs('pj')+`<div class="hint">${tt("טוען…")}</div>`); const mine=modalEl.firstChild;
  const list=(await store.list()).filter(isProj); if(modalEl.firstChild!==mine) return;
  modal(`${title}${listTabs('pj')}<div class="btnrow" style="margin:0 0 12px"><button class="primary" id="newProj">${tt("מסמך פרויקט חדש")}</button></div>
    ${list.length>3||listQ?listBar(false):''}<div class="sklist" id="rows"></div>
    <div class="hint">${list.length?tt("מחיקת מסמך לא מוחקת את הסקיצות שבו."):tt("מסמך פרויקט הוא סיכום ביקור בסגנון פתקים: כותבים טקסט, משימות, ומוסיפים תמונות וסקיצות באמצע. בסוף מייצאים ל-Word.")}</div>`);
  const draw=()=>{ const el=$('#rows');
    el.innerHTML=pickRows(list).map(p=>{const m=p.meta||{},n=(p.blocks||[]).filter(b=>b.t==='sk').length;
      return `<div class="sk${doc&&doc.id===p.id?' cur':''}"><button class="go" data-openp="${esc(p.id)}"><span class="meta"><b>${esc(p.name||tt("ללא שם"))}</b><small>${[m.client,m.address,fmtDate(m.date),n?n+' '+tt("סקיצות"):''].filter(Boolean).map(esc).join(' · ')}</small></span></button>
      ${favBtn(p)}<button class="ib" data-del="${esc(p.id)}" title="${esc(tt("מחיקת מסמך"))}" aria-label="${esc(tt("מחיקת מסמך"))}">${ic('trash')}</button></div>`;}).join('');
    el.querySelectorAll('[data-openp]').forEach(b=>b.onclick=async()=>{ const p=list.find(x=>x.id===b.dataset.openp); if(doc&&doc.id===p.id) closeModal(); else { await flushSketch(); await closeDoc(); openDoc(p); } });
    bindRows(el,showProjects); };
  draw(); bindBar(draw);
  $('#newProj').onclick=async()=>{ await closeDoc(); const p=newProject(); try{ await store.save(p); }catch(e){ toast(tt("אין מקום לשמירה: מחק סקיצות ישנות")); return; } openDoc(p); setTimeout(()=>{const t=$('#docTitle');t.focus();t.select();},50); };
}
function showTrash(){
  const list=Object.values(local.all()).filter(x=>x.deleted).sort((a,b)=>b.deleted-a.deleted);
  modal(`<h2>${tt("פח")}${xBtn()}</h2>${listTabs('tr')}<div class="hint" style="margin-bottom:10px">${tt("פריטים נמחקים לצמיתות אחרי 30 יום.").replace('30',TRASH_DAYS)}</div><div class="sklist">${list.map(s=>`<div class="sk"><div class="meta"><b>${esc(s.name||tt("ללא שם"))}</b><small>${tt("נמחק ב-")}${dateStr(s.deleted)}</small></div>
    <button class="chip" data-back="${esc(s.id)}">${ic('restore')} ${tt("שחזור")}</button><button class="ib" data-gone="${esc(s.id)}" title="${esc(tt("מחיקה לצמיתות"))}" aria-label="${esc(tt("מחיקה לצמיתות"))}">${ic('trash')}</button></div>`).join('')||`<div class="hint">${tt("הפח ריק.")}</div>`}</div>`);
  modalEl.querySelectorAll('[data-back]').forEach(b=>b.onclick=async()=>{ try{ await store.trash(b.dataset.back,false); toast(tt("שוחזר")); }catch(e){ toast(tt("השמירה נכשלה")); } showTrash(); });
  modalEl.querySelectorAll('[data-gone]').forEach(b=>b.onclick=async()=>{ if(!b.classList.contains('armed')){ b.classList.add('armed'); b.textContent=tt("למחוק?"); return; } await store.remove(b.dataset.gone); showTrash(); });
}
$('#listBtn').onclick=showList;
$('#listBtn').title=tt("הסקיצות והמסמכים שלי");$('#listBtn').setAttribute('aria-label',tt("הסקיצות והמסמכים שלי"));
function copyOf(s){ // independent copy under a new name; the original is untouched
  const c=clone(plain(s)); c.id='s'+uid(); c.name=(s.name||tt("סקיצה"))+tt(" (עותק)"); c.updated=Date.now();
  c.shapes.forEach(x=>{x.id=uid();}); return c;
}
function openSketch(s){
  setTrace(null); bgShown='';
  if(assistant) assistant.reset();
  sk=s; baseOf.set(sk,sk.example?0:sk.updated||0);
  sel=null; multi=[]; if(picking) setPicking(false); $('#skname').value=sk.name||''; sheet.hidden=true; mainEl.classList.remove('has-panel'); if(draw){draw=null;updDrawBar();} $('#addGroup').hidden=false;
  resetHist(); setStatus(sk.example?tt("דוגמה: תישמר אוטומטית אחרי השינוי הראשון"):savedText());
  requestAnimationFrame(()=>{fit();render();});
}

/* ---------- export ---------- */
function exportSVG(sx=sk,o={}){
  const hd=o.header!==false,tb=o.table!==false,ft=o.foot!==false;
  const efs=o.fs||21;
  if(!sx.shapes.length) return null;
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  sx.shapes.forEach(s=>geom(s).w.forEach(([x,y])=>{x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}));
  const Wd=1400,pad=70,head=hd?130:10,bw=Math.max(x1-x0,.5),bh=Math.max(y1-y0,.5);
  const k=Math.min((Wd-2*pad)/bw,1000/bh),dh=bh*k+2*pad;
  const rows=rowsData(sx),tot=rows.filter(r=>r.inc).reduce((t,r)=>t+r.area,0);
  const tH=tb&&rows.length?90+(rows.length+1)*42:0, Hd=Math.round(head+dh+tH+(ft?60:10));
  const T={k,ox:pad+((Wd-2*pad)-bw*k)/2-x0*k,oy:head+pad-y0*k};
  let b='',l='';sx.shapes.forEach(s=>{const o=shapeSVG(s,T,{fs:efs,exp:true});b+=o.body;l+=o.lab;});
  const R=Wd-pad,MX=v=>RTL?v:Wd-v;
  let g=`<svg xmlns="http://www.w3.org/2000/svg" width="${Wd}" height="${Hd}" viewBox="0 0 ${Wd} ${Hd}"><style>
  text{font-family:Rubik,Arial,"Noto Sans Hebrew",sans-serif}
  .el{fill:#1c232d;stroke:#fff;paint-order:stroke;font-weight:500}.cn{fill:#1c232d;stroke:#fff;paint-order:stroke;font-weight:700}
  .ca{fill:#b44612;stroke:#fff;paint-order:stroke;font-weight:700}.cp{fill:#5d6774;stroke:#fff;paint-order:stroke}
  .h1{font-size:40px;font-weight:700;fill:#1c232d}.h2{font-size:20px;fill:#5d6774}.th{font-size:19px;fill:#5d6774}.td{font-size:21px;fill:#1c232d}.tb{font-size:22px;font-weight:700;fill:#1c232d}
  </style><rect width="100%" height="100%" fill="#ffffff"/>
`+(hd?`<text class="h1" x="${MX(R)}" y="62" direction="${RTL?'rtl':'ltr'}" text-anchor="start">${esc(sx.name||tt("סקיצה"))}</text>
  <text class="h2" x="${MX(R)}" y="100" direction="${RTL?'rtl':'ltr'}" text-anchor="start">${sx.showDate===false?'':dateStr(Date.now())+' · '}${IMP?tt("מידות ברגל ואינץ׳"):tt("מידות במטרים")} ${tt("· סה״כ שטח")} ${fAU(tot)}</text>
  <line x1="${pad}" y1="${head-8}" x2="${R}" y2="${head-8}" stroke="#d8dcd3" stroke-width="2"/>`:'')+b+l;
  if(tb&&rows.length){
    let y=head+dh+40; const cols=[R,R-460,R-760,R-1010];
    g+=`<line x1="${pad}" y1="${y-30}" x2="${R}" y2="${y-30}" stroke="#d8dcd3" stroke-width="2"/>`;
    [tt("שם"),tt("צורה"),tt("שטח (")+uA()+')',tt("היקף (")+(IMP?'ft':tt("מ׳"))+')'].forEach((t,i)=>g+=`<text class="th" x="${MX(cols[i])}" y="${y}" direction="${RTL?'rtl':'ltr'}" text-anchor="start">${t}</text>`);
    rows.forEach(r=>{y+=42;g+=`<text class="td" x="${MX(cols[0])}" y="${y}" direction="${RTL?'rtl':'ltr'}" text-anchor="start"${r.inc?'':' fill-opacity=".55"'}>${esc(r.name)}${r.inc?'':tt(" (לא נספר)")}</text><text class="td" x="${MX(cols[1])}" y="${y}" direction="${RTL?'rtl':'ltr'}" text-anchor="start">${r.kind}</text><text class="td" x="${MX(cols[2])}" y="${y}" direction="${RTL?'rtl':'ltr'}" text-anchor="start">${fA(r.area)}</text><text class="td" x="${MX(cols[3])}" y="${y}" direction="${RTL?'rtl':'ltr'}" text-anchor="start">${fL(r.per)}</text>`;});
    y+=46; g+=`<line x1="${pad}" y1="${y-32}" x2="${R}" y2="${y-32}" stroke="#1c232d" stroke-width="1.5"/><text class="tb" x="${MX(cols[0])}" y="${y}" direction="${RTL?'rtl':'ltr'}" text-anchor="start">${tt("סה״כ")}</text><text class="tb" x="${MX(cols[2])}" y="${y}" direction="${RTL?'rtl':'ltr'}" text-anchor="start">${fA(tot)}</text>`;
  }
  if(ft) g+=`<text class="h2" x="${MX(R)}" y="${Hd-24}" direction="${RTL?'rtl':'ltr'}" text-anchor="start" font-size="16">${tt("סקיצה להערכה בלבד, אינה מדידה מדויקת")}</text>`;
  g+='</svg>';
  return {svg:g,w:Wd,h:Hd};
}
const dlP=(window.claude&&window.claude.use)?window.claude.use('downloads').catch(()=>null):Promise.resolve(null);
// Sharing hands the same generated file to the phone's share sheet (WhatsApp, mail...) instead of the downloads folder.
let shareNext=false;
const canShareFiles=(()=>{try{return !!navigator.canShare&&navigator.canShare({files:[new File(['x'],'x.png',{type:'image/png'})]});}catch(e){return false;}})();
async function shareFile(name,data){
  if(typeof data==='string') return '';
  try{ await navigator.share({files:[new File([data],name,{type:data.type})],title:name}); return 'cancel'; }
  catch(e){ return e&&e.name==='AbortError'?'cancel':''; }   // not allowed here: fall back to saving
}
async function shareText(txt){
  if(navigator.share){ try{ await navigator.share({text:txt}); return; }catch(e){ if(e&&e.name==='AbortError') return; } }
  const url='https://wa.me/?text='+encodeURIComponent(txt); if(!openExternal(url)) window.open(url,'_blank','noopener');
}
// Save a generated file: desktop app → native save dialog; browser → normal download; Claude → downloads capability.
async function saveFile(name,data,ext,label){
  const T=window.__TAURI__;
  if(shareNext){ shareNext=false; const r=await shareFile(name,data); if(r) return r; }
  if(IS_TAURI&&T&&T.dialog&&T.fs){
    const path=await T.dialog.save({defaultPath:name,filters:[{name:label,extensions:[ext]}]});
    if(!path) return 'cancel';
    if(typeof data==='string') await T.fs.writeTextFile(path,data);
    else await T.fs.writeFile(path,new Uint8Array(await data.arrayBuffer()));
    return 'saved';
  }
  if(window.claude){
    const dl=await dlP; if(!dl) return 'fallback';
    try{ await dl.save({filename:name,data}); return 'saved'; }catch(e){ return e&&e.code==='declined'?'cancel':'fallback'; }
  }
  const blob=typeof data==='string'?new Blob([data],{type:'application/json'}):data;
  const a=document.createElement('a'),u=URL.createObjectURL(blob);
  a.href=u; a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),4000);
  return 'saved';
}
async function backupOut(list){
  if(!list.length){toast(tt("אין סקיצות לגיבוי"));return;}
  const d=new Date(),ds=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const pics=await photos.all(list),json=JSON.stringify({app:'sirtuti',format:1,exported:d.toISOString(),settings:biz.updated?biz:undefined,sketches:list.map(s=>({id:s.id,...plain(s)})),photos:Object.keys(pics).length?pics:undefined},null,1);
  try{ const r=await saveFile('sirtuti-backup-'+ds+'.json',json,'json',tt("גיבוי שרטוטי"));
    if(r==='saved') toast(tt("נשמר גיבוי של ")+list.length+tt(" סקיצות")); else if(r==='fallback') toast(tt("שמירת קבצים לא זמינה כאן")); }
  catch(e){ toast(tt("שמירת הגיבוי נכשלה")); }
}
async function backupIn(file){
  if(file.size>200e6){ toast(tt("הקובץ גדול מדי")); return; }
  let data; try{ data=JSON.parse(await file.text()); }catch(e){ toast(tt("הקובץ לא נקרא: זה לא קובץ גיבוי של שרטוטי")); return; }
  const arr=Array.isArray(data&&data.sketches)?data.sketches:null;
  if(!arr){ toast(tt("הקובץ לא נקרא: זה לא קובץ גיבוי של שרטוטי")); return; }
  const have=local.all(); let n=0;
  try{
    const pics=data.photos&&typeof data.photos==='object'?data.photos:{},own=new Set(await photoDb.keys().catch(()=>[]));
    for(const raw of arr){
      const s=cleanRecord(raw&&typeof raw==='object'&&!raw.id?{...raw,id:'s'+uid()}:raw); if(!s) continue;
      const cur=have[s.id]; if(cur&&!cur.deleted&&(cur.updated||0)>=(s.updated||0)) continue;
      delete s.deleted; if(cur&&cur.deleted) s.updated=Date.now();   // importing brings back a sketch that is in the trash
      for(const id of photoIds([s])) if(!own.has(id)&&Object.hasOwn(pics,id)) await photos.put(id,pics[id]);
      await store.save(s); n++;
      if(s.id===sk.id) openSketch(clone(s));
    }
    if(data.settings&&cleanBiz(data.settings).updated>biz.updated){ storeBiz(data.settings); if(owner.get()) cloud.push(bizItem()); }
  }catch(e){ toast(tt("אין מקום לשמירה: מחק סקיצות ישנות")); return; }
  if(n===1&&arr.length===1){ const one=local.all()[arr[0].id]; if(one&&!isProj(one)){ await closeDoc(); openSketch(clone(one)); closeModal(); toast(tt("הסקיצה נפתחה")); return; } }
  toast(n?(tt("יובאו ")+n+tt(" סקיצות")):tt("כל הסקיצות בקובץ כבר קיימות")); showList();
}
$('#expBtn').onclick=()=>exportMenu([
  {icon:'image',label:tt('תמונה (PNG)'),desc:tt('לשליחה בוואטסאפ או להדבקה במסמך'),run:exportPng,share:true},
  {icon:'file',label:'PDF',desc:tt('דף A4 עם השרטוט וטבלת השטחים'),run:async()=>{toast(tt('מכין PDF…'));savePdf(await sketchPdf(sk),safeName(sk.name,tt('סקיצה')));},share:true},
  {icon:'folder',label:tt('קובץ סקיצה לעריכה'),desc:tt('אפשר לפתוח אותו שוב באפליקציה ולהמשיך לערוך (תפריט ← ייבוא מקובץ)'),run:()=>exportSketchFile(sk)}],
  {get:()=>sk.showDate!==false,set:v=>{if(v)delete sk.showDate; else sk.showDate=false; scheduleSave();}});
async function exportSketchFile(s){
  await flushSketch();
  const d=new Date(),json=JSON.stringify({app:'sirtuti',format:1,exported:d.toISOString(),sketches:[{id:s.id,...plain(s)}]},null,1);
  try{ const r=await saveFile(safeName(s.name,tt('סקיצה'))+'.sirtuti.json',json,'json',tt("גיבוי שרטוטי"));
    if(r==='saved') toast(tt("קובץ הסקיצה נשמר")); else if(r==='fallback') toast(tt("שמירת קבצים לא זמינה כאן")); }
  catch(e){ toast(tt("שמירת הגיבוי נכשלה")); }
}
async function exportPng(){
  const ex=exportSVG(); if(!ex){shareNext=false;toast(tt("אין צורות לשמירה"));return;}
  toast(tt("מכין תמונה…"));
  try{
    const img=new Image(); img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(ex.svg);
    await img.decode();
    const c=document.createElement('canvas'); c.width=ex.w*2; c.height=ex.h*2;
    const ctx=c.getContext('2d'); ctx.drawImage(img,0,0,c.width,c.height);
    const blob=await new Promise(r=>c.toBlob(r,'image/png'));
    const fname=((sk.name||tt("סקיצה")).replace(/[\\/:*?"<>|]+/g,' ').trim()||tt("סקיצה"))+'.png';
    const r=await saveFile(fname,blob,'png',tt("תמונה"));
    if(r==='saved'){ toast(tt("התמונה נשמרה")); return; }
    if(r==='cancel'){ $('#toast').hidden=true; return; }
    const url=URL.createObjectURL(blob);
    modal(`<h2>${tt("הסקיצה כתמונה")}<button class="ib" data-close aria-label="${esc(tt("סגירה"))}">${ic('x')}</button></h2><img class="expimg" src="${url}" alt="${esc(tt("סקיצה"))}"><div class="hint">${tt("בטלפון: לחיצה ארוכה על התמונה ← שמירה או שיתוף. במחשב: קליק ימני ← שמירת תמונה.")}</div>`);
  }catch(e){ toast(tt("יצירת התמונה נכשלה")); }
};

/* ---------- project documents ---------- */
// A project is stored like a sketch (same store, sync, folder, backup) with kind:'project'.
// blocks: {t:'h'|'p'|'todo'|'sk'|'areas'|'quote'|'img', v?:text, done?:bool, id?:sketch or photo id, w?, h?}
const docv=$('#docv'),dpage=$('#dpage');
let doc=null,docSaveT=null,curBlk=-1,docReturn=null;
const VIEW_K='sirtuti.view';
const setView=v=>{try{v?localStorage.setItem(VIEW_K,v):localStorage.removeItem(VIEW_K)}catch(e){}};
const getView=()=>{try{return localStorage.getItem(VIEW_K)||''}catch(e){return ''}};
const todayISO=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const fmtDate=iso=>{if(!iso)return '';const [y,m,d]=iso.split('-');return d&&m&&y?new Date(+y,+m-1,+d).toLocaleDateString(LOCALE,{day:'numeric',month:'numeric',year:'numeric'}):iso;};
function newProject(){
  return {id:'p'+uid(),kind:'project',name:tt("פרויקט חדש"),meta:{client:'',address:'',date:todayISO()},
    blocks:[{t:'h',v:tt("סיכום ביקור")},{t:'p',v:''}],shapes:[],updated:Date.now()};
}
const skById=id=>{const s=local.all()[id];return s&&!isProj(s)&&!s.deleted?s:(sk&&sk.id===id?sk:null);};
const skArea=s=>rowsData(s).filter(r=>r.inc).reduce((t,r)=>t+r.area,0);
function docSketchIds(){const seen=new Set(),out=[];(doc.blocks||[]).forEach(b=>{if(b.t==='sk'&&b.id&&!seen.has(b.id)){seen.add(b.id);out.push(b.id);}});return out;}
function areasData(){
  const groups=docSketchIds().map(id=>{const s=skById(id);if(!s)return null;const rows=rowsData(s).filter(r=>r.inc);
    return {name:s.name||tt("סקיצה"),rows,total:rows.reduce((t,r)=>t+r.area,0)};}).filter(Boolean);
  return {groups,total:groups.reduce((t,g)=>t+g.total,0)};
}
function previewSrc(s){const ex=exportSVG(s,{header:false,table:false,foot:false,fs:28});return ex?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(ex.svg):'';}

function blockHTML(b,i){
  const ctl=`<div class="bctl"><button data-mv="-1" aria-label="${esc(tt("למעלה"))}">${ic('up')}</button><button data-mv="1" aria-label="${esc(tt("למטה"))}">${ic('down')}</button><button data-rm aria-label="${esc(tt("מחיקה"))}">${ic('x')}</button></div>`;
  let c='';
  switch(b.t){
    case 'h': c=`<input class="bh" id="b${i}" data-f="v" value="${esc(b.v)}" placeholder="${esc(tt("כותרת"))}">`; break;
    case 'p': c=`<textarea class="bp" id="b${i}" data-f="v" rows="1" placeholder="${esc(tt("כתוב כאן… (שורה שמתחילה ב-״-״ תהיה רשימה)"))}">${esc(b.v)}</textarea>`; break;
    case 'todo': c=`<div class="btodo"><input type="checkbox" id="c${i}" data-f="done" ${b.done?'checked':''} aria-label="${esc(tt("בוצע"))}"><input class="bt${b.done?' done':''}" id="b${i}" data-f="v" value="${esc(b.v)}" placeholder="${esc(tt("משימה"))}"></div>`; break;
    case 'sk': { const s=skById(b.id);
      c=s?`<button class="bsk" data-edit="${esc(b.id)}"><img alt="${esc(s.name)}" src="${previewSrc(s)}"><span class="cap"><b>${esc(s.name||tt("סקיצה"))}</b><span>${fAU(skArea(s))}</span><span class="ed">${ic('pen')} ${tt("עריכת הסקיצה")}</span></span></button>`
        :`<div class="bmiss">${tt("הסקיצה נמחקה")}</div>`; break; }
    case 'areas': { const a=areasData();
      c=`<div class="bareas"><div class="bat">${tt("סיכום שטחים")}</div>`+(a.groups.length?`<div class="tbl"><table><thead><tr><th>${tt("פריט")}</th><th class="n">${tt("שטח (")}${uA()})</th></tr></thead><tbody>`+
        a.groups.map(g=>`<tr class="grp"><td colspan="2">${esc(g.name)}</td></tr>`+g.rows.map(r=>`<tr><td>${esc(r.name)}</td><td class="n">${fA(r.area)}</td></tr>`).join('')+
          (a.groups.length>1?`<tr class="sub"><td>${tt("סה״כ")}</td><td class="n">${fA(g.total)}</td></tr>`:'')).join('')+
        `</tbody><tfoot><tr><td>${tt("סה״כ")}${a.groups.length>1?tt(" בפרויקט"):''}</td><td class="n">${fA(a.total)}</td></tr></tfoot></table></div>`
        :`<div class="hint">${tt("הטבלה תתמלא אוטומטית מהסקיצות שבמסמך.")}</div>`)+`</div>`; break; }
  }
  if(b.t==='img') c=`<figure class="bimg"><img data-photo="${esc(b.id)}" width="${b.w}" height="${b.h}" alt="${esc(b.v||tt("תמונה"))}"><input class="bcap" id="b${i}" data-f="v" value="${esc(b.v)}" placeholder="${esc(tt("כיתוב לתמונה (לא חובה)"))}"></figure>`;
  if(b.t==='quote') c=`<div class="bareas"><div class="bat">${tt("הצעת מחיר")}</div>${quoteTableHTML(doc)}<button class="chip" data-quote="1">${ic('pen')} ${tt("עריכת הצעת המחיר")}</button></div>`;
  return `<div class="blk blk-${b.t}" data-i="${i}">${c}${ctl}</div>`;
}
function renderDoc(focusI){
  const m=doc.meta||(doc.meta={});
  $('#docTitle').value=doc.name||'';
  dpage.innerHTML=`<div class="dmeta">
      <label><span>${tt("לקוח")}</span><input id="dm-client" data-m="client" value="${esc(m.client)}" placeholder="${esc(tt("שם הלקוח"))}"></label>
      <label><span>${tt("כתובת")}</span><input id="dm-address" data-m="address" value="${esc(m.address)}" placeholder="${esc(tt("כתובת"))}"></label>
      <label><span>${tt("תאריך")}</span><input id="dm-date" data-m="date" type="date" value="${esc(m.date)}"></label>
    </div><div class="blocks">${doc.blocks.map(blockHTML).join('')}</div>
    <div class="addbar"><span>${tt("הוספה:")}</span>
      <button class="chip" data-add="h">${tt("כותרת")}</button><button class="chip" data-add="p">${tt("טקסט")}</button>
      <button class="chip" data-add="todo">${tt("משימה")}</button><button class="chip accent" data-add="sk">${ic('pen')} ${tt("סקיצה")}</button>
      <button class="chip" data-add="img">${ic('camera')} ${tt("תמונות")}</button><button class="chip" data-add="areas">${tt("סיכום שטחים")}</button>${shows('quote')?`<button class="chip" data-add="quote">${tt("הצעת מחיר")}</button>`:''}</div>`;
  dpage.querySelectorAll('textarea.bp').forEach(autoGrow); showPhotos();
  if(focusI!=null){const f=$('#b'+focusI);if(f){f.focus();try{const L=f.value.length;f.setSelectionRange(L,L);}catch(e){}}}
}
async function showPhotos(){
  if(!bgImg.getAttribute('src')){ bgShown=''; drawBg(); }
  for(const im of dpage.querySelectorAll('img[data-photo]:not([src])')){ const d=await photos.get(im.dataset.photo); im.closest('.bimg').classList.toggle('none',!d); if(d) im.src=d; else im.closest('.bimg').dataset.none=tt("התמונה עוד לא הגיעה למכשיר הזה"); }
}
async function addPhotos(files,after){
  const list=[...files].filter(f=>/^image\//.test(f.type)||/\.(jpe?g|png|webp|heic)$/i.test(f.name)); if(!list.length||!doc) return;
  const into=doc,add=[]; let bad=0; toast(tt("מוסיף תמונות…"));
  for(const f of list){ try{ const {data,w,h}=await shrink(f),id='f'+uid(); if(!await photos.put(id,data)) throw 0; add.push({t:'img',id,w,h,v:''}); }catch(e){ bad++; } }
  if(doc!==into) return;
  if(add.length){ const i=after>=0&&after<doc.blocks.length?after+1:doc.blocks.length; doc.blocks.splice(i,0,...add); curBlk=i+add.length-1; scheduleDocSave(); renderDoc(); }
  if(bad) toast(tt("חלק מהתמונות לא נוספו: הדפדפן לא מצליח לקרוא אותן או שאין מקום במכשיר")); else $('#toast').hidden=true;
}
function pickPhotos(after){ const f=document.createElement('input'); f.type='file'; f.accept='image/*'; f.multiple=true; f.id='phFile'; f.hidden=true; f.onchange=()=>{ addPhotos(f.files,after); f.remove(); }; $('#phFile')?.remove(); document.body.append(f); f.click(); }
dpage.addEventListener('paste',e=>{ if(e.clipboardData&&e.clipboardData.files.length){ e.preventDefault(); addPhotos(e.clipboardData.files,curBlk); } });
docv.addEventListener('dragover',e=>{ if(e.dataTransfer&&[...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
docv.addEventListener('drop',e=>{ if(e.dataTransfer&&e.dataTransfer.files.length){ e.preventDefault(); addPhotos(e.dataTransfer.files,curBlk); } });
function autoGrow(t){t.style.height='auto';t.style.height=(t.scrollHeight+2)+'px';}
function docStatus(t){$('#docStatus').textContent=t;}
function scheduleDocSave(){ docStatus(tt("שומר…")); clearTimeout(docSaveT); docSaveT=setTimeout(saveDocNow,600); }
async function saveDocNow(){
  if(!doc) return; clearTimeout(docSaveT); docSaveT=null;
  doc.updated=Date.now();
  try{ await store.save(doc); docStatus(savedText()); }catch(e){ docStatus(tt("השמירה נכשלה")); }
}
function insertBlock(b,after){
  const i=(after!=null&&after>=0&&after<doc.blocks.length)?after+1:doc.blocks.length;
  doc.blocks.splice(i,0,b); curBlk=i; scheduleDocSave(); renderDoc(['h','p','todo'].includes(b.t)?i:null); return i;
}
function openDoc(p){
  doc=clone(p); baseOf.set(doc,p.updated||0); doc.blocks=doc.blocks||[]; curBlk=-1; docReturn=null; $('#backDoc').hidden=true;
  renderDoc(); docStatus(savedText()); docv.hidden=false; setView(doc.id); closeModal();
}
async function closeDoc(){ if(!doc) return; if(docSaveT) await saveDocNow(); docv.hidden=true; doc=null; setView(''); }
async function flushSketch(){ if(saveT){clearTimeout(saveT);saveT=null;await doSave();} else if(saving){await new Promise(r=>setTimeout(r,300));} }
async function editSketchFromDoc(id){
  const s=skById(id); if(!s){toast(tt("הסקיצה לא נמצאה"));return;}
  if(docSaveT) await saveDocNow();
  docReturn=doc.id; const title=doc.name||tt("המסמך");
  docv.hidden=true; setView(''); openSketch(clone(s));
  $('#backDoc').innerHTML=`${ic('up')}<span>${tt("חזרה למסמך:")} ${esc(title)}</span>`; $('#backDoc').hidden=false;
}
$('#backDoc').onclick=async()=>{
  await flushSketch(); const p=local.all()[docReturn]; $('#backDoc').hidden=true;
  if(p) openDoc(p); else docReturn=null;
};
function pickSketchForDoc(after){
  const list=liveSketches();
  modal(`<h2>${tt("הוספת סקיצה למסמך")}<button class="ib" data-close aria-label="${esc(tt("סגירה"))}">${ic('x')}</button></h2>
    <div class="btnrow" style="margin:0 0 12px"><button class="primary" id="skNewForDoc">${ic('plus')} ${tt("סקיצה חדשה")}</button></div>
    ${list.length?`<div class="hint" style="margin-bottom:6px">${tt("או בחר סקיצה קיימת:")}</div><div class="sklist">`+list.map(s=>`<div class="sk"><div class="meta"><b>${esc(s.name||tt("ללא שם"))}</b><small>${dateStr(s.updated||Date.now())} · ${fAU(skArea(s))}</small></div><button class="chip" data-pick="${esc(s.id)}">${tt("הוספה")}</button></div>`).join('')+`</div>`:''}`);
  $('#skNewForDoc').onclick=async()=>{
    const n=docSketchIds().length+1,s=newSketch(); s.name=(doc.name||tt("פרויקט"))+tt(" – סקיצה ")+n; s.updated=Date.now();
    await store.save(s); insertBlock({t:'sk',id:s.id},after); closeModal(); editSketchFromDoc(s.id);
  };
  modalEl.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{insertBlock({t:'sk',id:b.dataset.pick},after);closeModal();});
}
// editing
dpage.addEventListener('focusin',e=>{const bl=e.target.closest('.blk');if(bl)curBlk=+bl.dataset.i;});
dpage.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset.m){ doc.meta[t.dataset.m]=t.value; scheduleDocSave(); return; }
  const bl=t.closest('.blk'); if(!bl) return; const b=doc.blocks[+bl.dataset.i];
  if(t.dataset.f==='v'){ b.v=t.value; if(t.tagName==='TEXTAREA') autoGrow(t); }
  else if(t.dataset.f==='done'){ b.done=t.checked; const x=bl.querySelector('.bt'); if(x) x.classList.toggle('done',b.done); }
  scheduleDocSave();
});
dpage.addEventListener('keydown',e=>{
  const t=e.target,bl=t.closest&&t.closest('.blk'); if(!bl||t.dataset.f!=='v') return;
  const i=+bl.dataset.i,b=doc.blocks[i];
  if(e.key==='Enter'&&(b.t==='todo'||b.t==='h')){ e.preventDefault(); insertBlock(b.t==='todo'?{t:'todo',v:'',done:false}:{t:'p',v:''},i); }
  else if(e.key==='Backspace'&&!t.value&&(b.t==='todo'||b.t==='h'||b.t==='p')&&doc.blocks.length>1){
    e.preventDefault(); doc.blocks.splice(i,1); scheduleDocSave(); renderDoc(i>0?i-1:0); }
});
dpage.addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.add){ const t=b.dataset.add;
    if(t==='sk') return pickSketchForDoc(curBlk);
    if(t==='img') return pickPhotos(curBlk);
    insertBlock(t==='todo'?{t,v:'',done:false}:t==='areas'||t==='quote'?{t}:{t,v:''},curBlk); if(t==='quote'&&!doc.quote) openQuote(); return; }
  if(b.dataset.quote) return openQuote();
  if(b.dataset.edit) return editSketchFromDoc(b.dataset.edit);
  const bl=b.closest('.blk'); if(!bl) return; const i=+bl.dataset.i;
  if(b.dataset.mv){ const j=i+(+b.dataset.mv); if(j<0||j>=doc.blocks.length) return;
    const [x]=doc.blocks.splice(i,1); doc.blocks.splice(j,0,x); curBlk=j; scheduleDocSave(); renderDoc(); return; }
  if(b.dataset.rm!=null){
    if(!b.classList.contains('armed')){ b.classList.add('armed'); b.innerHTML=tt("למחוק?"); return; }
    doc.blocks.splice(i,1); curBlk=Math.min(i,doc.blocks.length-1); scheduleDocSave(); renderDoc();
  }
});
$('#docTitle').addEventListener('input',e=>{doc.name=e.target.value;scheduleDocSave();});
$('#docBack').onclick=async()=>{ await closeDoc(); render(); };
$('#docList').onclick=()=>showProjects();
$('#docWord').onclick=()=>exportMenu([
  {icon:'file',label:'Word (.docx)',desc:tt('לעריכה נוספת ושליחה ללקוח'),run:exportWord,share:true},
  {icon:'file',label:'PDF',desc:tt('מסמך מוכן לשליחה והדפסה'),run:async()=>{if(!doc)return;await saveDocNow();toast(tt('מכין PDF…'));savePdf(await docPdf(),safeName(doc.name,tt('פרויקט')));},share:true}],
  {get:()=>doc&&doc.showDate!==false,set:v=>{if(!doc)return; if(v)delete doc.showDate; else doc.showDate=false; scheduleDocSave();}});

/* ---------- Word export ---------- */
async function svgPng(ex,scale){
  const img=new Image(); img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(ex.svg); await img.decode();
  const c=document.createElement('canvas'); c.width=Math.round(ex.w*scale); c.height=Math.round(ex.h*scale);
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return await new Promise(r=>c.toBlob(r,'image/png'));
}
async function exportWord(){
  if(!doc) return; await saveDocNow(); toast(tt("מכין קובץ Word…"));
  let D; try{ D=await import('./vendor/docx.js'); }catch(e){ toast(tt("ייצוא ל-Word לא זמין כרגע")); return; }
  const {Document,Packer,Paragraph,TextRun,ImageRun,HeadingLevel,Table,TableRow,TableCell,WidthType,BorderStyle,ShadingType}=D;
  const R=(text,o={})=>new TextRun({text:String(text??''),rightToLeft:RTL,font:'Arial',size:o.size||22,sizeComplexScript:o.size||22,
    bold:!!o.bold,boldComplexScript:!!o.bold,color:o.color,strike:!!o.strike});
  const P=(kids,o={})=>new Paragraph({bidirectional:RTL,children:[].concat(kids),heading:o.heading,
    spacing:{before:o.before||0,after:o.after??120},indent:o.indent?{start:o.indent}:undefined});
  const out=[],m=doc.meta||{};
  out.push(P(R(doc.name||tt("פרויקט"),{size:40,bold:true,color:'1C232D'}),{after:60,heading:HeadingLevel.TITLE}));
  const metaLine=[m.client&&(tt("לקוח: ")+m.client),m.address&&(tt("כתובת: ")+m.address),m.date&&doc.showDate!==false&&(tt("תאריך: ")+fmtDate(m.date))].filter(Boolean).join('   ·   ');
  if(metaLine) out.push(P(R(metaLine,{color:'5D6774'}),{after:240}));
  const cell=(t,o={})=>new TableCell({children:[P(R(t,{bold:o.bold,size:20}),{after:0})],width:{size:o.w,type:WidthType.PERCENTAGE},
    shading:o.fill?{type:ShadingType.CLEAR,color:'auto',fill:o.fill}:undefined,margins:{top:60,bottom:60,left:100,right:100}});
  const areasTable=()=>{
    const a=areasData(); if(!a.groups.length) return [P(R(tt("אין עדיין סקיצות במסמך."),{color:'5D6774'}))];
    const multi=a.groups.length>1;
    const rows=[new TableRow({tableHeader:true,children:[cell(tt("פריט"),{bold:true,w:70,fill:'E8EBE4'}),cell(tt("שטח (")+uA()+')',{bold:true,w:30,fill:'E8EBE4'})]})];
    a.groups.forEach(g=>{
      rows.push(new TableRow({children:[new TableCell({columnSpan:2,children:[P(R(g.name,{bold:true,size:20}),{after:0})],shading:{type:ShadingType.CLEAR,color:'auto',fill:'F3F4F0'},margins:{top:60,bottom:60,left:100,right:100}})]}));
      g.rows.forEach(r=>rows.push(new TableRow({children:[cell(r.name,{w:70}),cell(fA(r.area),{w:30})]})));
      if(multi) rows.push(new TableRow({children:[cell(tt("סה״כ"),{bold:true,w:70}),cell(fA(g.total),{bold:true,w:30})]}));
    });
    rows.push(new TableRow({children:[cell(multi?tt("סה״כ בפרויקט"):tt("סה״כ"),{bold:true,w:70,fill:'F6E3D8'}),cell(fA(a.total),{bold:true,w:30,fill:'F6E3D8'})]}));
    const bd={style:BorderStyle.SINGLE,size:4,color:'D8DCD3'};
    return [P(R(tt("סיכום שטחים"),{size:26,bold:true}),{before:200}),
      new Table({visuallyRightToLeft:RTL,width:{size:100,type:WidthType.PERCENTAGE},rows,
        borders:{top:bd,bottom:bd,left:bd,right:bd,insideHorizontal:bd,insideVertical:bd}}),P(R(''))];
  };
  const quoteTable=()=>{
    const {q,pr,rows}=quoteRows(doc),bd={style:BorderStyle.SINGLE,size:4,color:'D8DCD3'},w=[40,16,14,14,16];
    const line=(c,o={})=>new TableRow({children:c.map((t,i)=>cell(t,{w:w[i],...o}))});
    return [P(R(tt("הצעת מחיר"),{size:26,bold:true}),{before:200}),new Table({visuallyRightToLeft:RTL,width:{size:100,type:WidthType.PERCENTAGE},borders:{top:bd,bottom:bd,left:bd,right:bd,insideHorizontal:bd,insideVertical:bd},
      rows:[line(rows.head,{bold:true,fill:'E8EBE4'}),...rows.body.map(c=>line(c)),...quoteSums(q,pr).map(([l,v],i,all)=>line([l,'','','',v],{bold:i===all.length-1,fill:i===all.length-1?'F6E3D8':undefined}))]}),
      ...(q.notes?[P(R(q.notes))]:[]),P(R(''))];
  };
  for(const b of doc.blocks){
    if(b.t==='h'&&b.v) out.push(P(R(b.v,{size:28,bold:true,color:'1C232D'}),{before:240,after:100,heading:HeadingLevel.HEADING_2}));
    else if(b.t==='p'){
      String(b.v||'').split('\n').forEach(line=>{
        const li=line.match(/^\s*[-•*]\s+(.*)$/);
        out.push(li?P(R('•  '+li[1]),{indent:360,after:60}):P(R(line)));
      });
    }
    else if(b.t==='todo') out.push(P(R((b.done?'☑  ':'☐  ')+(b.v||''),{strike:false,color:b.done?'5D6774':undefined}),{after:60}));
    else if(b.t==='sk'){
      const s=skById(b.id); if(!s) continue; const ex=exportSVG(s,{header:false,table:false,foot:false,fs:28}); if(!ex) continue;
      const png=await svgPng(ex,1.6),buf=await png.arrayBuffer();
      let w=600,h=Math.round(600*ex.h/ex.w); if(h>720){w=Math.round(w*720/h);h=720;}
      out.push(P(R(s.name||tt("סקיצה"),{size:24,bold:true}),{before:200,after:60}));
      out.push(new Paragraph({children:[new ImageRun({type:'png',data:buf,transformation:{width:w,height:h}})],alignment:'center',spacing:{after:60}}));
      out.push(P(R(tt("סה״כ שטח: ")+fAU(skArea(s)),{color:'5D6774',size:20}),{after:200}));
    }
    else if(b.t==='img'){
      const d=await photos.get(b.id); if(!d) continue; const k=Math.min(560/b.w,520/b.h);
      out.push(new Paragraph({children:[new ImageRun({type:'jpg',data:photoBytes(d),transformation:{width:Math.round(b.w*k),height:Math.round(b.h*k)}})],alignment:'center',keepNext:!!b.v,spacing:{before:120,after:60}}));
      if(b.v) out.push(new Paragraph({bidirectional:RTL,alignment:'center',children:[R(b.v,{color:'5D6774',size:20})],spacing:{after:200}}));
    }
    else if(b.t==='areas') out.push(...areasTable());
    else if(b.t==='quote'&&doc.quote) out.push(...quoteTable());
  }
  out.push(P(R(tt("הסקיצות להערכה בלבד ואינן מדידה מדויקת."),{color:'8A939E',size:18}),{before:300}));
  const d=new Document({creator:'Sirtuti',title:doc.name||tt("פרויקט"),
    styles:{default:{document:{run:{font:'Arial'}}}},
    sections:[{properties:{page:{margin:{top:1100,bottom:1100,left:1000,right:1000}}},children:out}]});
  const blob=await Packer.toBlob(d);
  const fname=((doc.name||tt("פרויקט")).replace(/[\\/:*?"<>|]+/g,' ').trim()||tt("פרויקט"))+'.docx';
  try{ const r=await saveFile(fname,blob,'docx',tt("מסמך Word"));
    if(r==='saved') toast(tt("קובץ ה-Word נשמר")); else if(r==='cancel') $('#toast').hidden=true; else toast(tt("שמירת קבצים לא זמינה כאן")); }
  catch(e){ toast(tt("שמירת הקובץ נכשלה")); }
}

/* ---------- desktop downloads ---------- */
// Reads the latest published GitHub release and shows the right installer for each OS.
const REPO='joka-7/Sirtuti',RELEASES='https://github.com/'+REPO+'/releases/latest';
const DL_OS=[
  {k:'win',name:'Windows',files:[{re:/x64-setup\.exe$/i,label:tt("מתקין (מומלץ)")},{re:/\.msi$/i,label:tt("מתקין MSI (לארגונים)")}],
   steps:tt("מריצים את הקובץ. אם מופיע מסך „Windows protected your PC\", לוחצים More info ואז Run anyway. האזהרה מופיעה כי הקובץ לא חתום דיגיטלית.")},
  {k:'mac',name:'macOS',files:[{re:/\.dmg$/i,label:tt("קובץ DMG (מעבדי Intel ו-Apple)")}],
   steps:tt("פותחים את קובץ ה-DMG וגוררים את Sirtuti לתיקיית Applications. בפתיחה הראשונה: קליק ימני על האפליקציה ← Open ← Open.")},
  {k:'android',name:'Android',files:[{re:/android\.apk$/i,label:tt("קובץ APK")}],
   steps:tt("מורידים את הקובץ ופותחים אותו. בפעם הראשונה הטלפון יבקש לאשר התקנה מהדפדפן (מקורות לא ידועים): מאשרים וממשיכים. גירסה חדשה מתקינים באותה דרך, מעל הקיימת.")},
  {k:'linux',name:'Linux',files:[{re:/\.AppImage$/,label:tt("AppImage (כל הפצה)")},{re:/\.deb$/,label:'deb (Ubuntu / Debian)'},{re:/\.rpm$/,label:'rpm (Fedora / RHEL)'}],
   steps:tt("AppImage: נותנים הרשאת הרצה (chmod +x) ומריצים. deb או rpm: מתקינים עם מנהל החבילות של ההפצה.")}
];
function detectOS(){
  const ua=navigator.userAgent||'',p=((navigator.userAgentData&&navigator.userAgentData.platform)||navigator.platform||'');
  if(/android/i.test(ua)) return 'android';
  if(/iphone|ipad|ipod/i.test(ua)||(/mac/i.test(p)&&navigator.maxTouchPoints>1)) return 'ios';
  if(/win/i.test(p)||/windows/i.test(ua)) return 'win';
  if(/mac/i.test(p)) return 'mac';
  if(/linux|x11|cros/i.test(p+' '+ua)) return 'linux';
  return '';
}
const verNum=v=>String(v||'').replace(/^v/,'').split('.').map(n=>parseInt(n,10)||0);
const newer=(a,b)=>{const x=verNum(a),y=verNum(b);for(let i=0;i<3;i++){if((x[i]||0)!==(y[i]||0))return (x[i]||0)>(y[i]||0);}return false;};
function openExternal(url){
  const T=window.__TAURI__;
  if(IS_TAURI&&T&&T.opener){T.opener.openUrl(url).catch(()=>toast(tt("לא ניתן לפתוח את הקישור")));return true;}
  return false;
}
// The desktop app has no browser tabs: outside links open in the system browser.
document.addEventListener('click',e=>{ const a=e.target.closest&&e.target.closest('a[data-ext]'); if(a&&openExternal(a.href)) e.preventDefault(); });
async function showDownloads(){
  const head=`<h2>${IS_TAURI?tt("עדכונים"):tt("הורדת האפליקציה")}<button class="ib" data-close aria-label="${esc(tt("סגירה"))}">${ic('x')}</button></h2>`;
  modal(head+tt("<div class=\"hint\">טוען את הגירסה האחרונה…</div>"));
  let rel=null; try{const r=await fetch('https://api.github.com/repos/'+REPO+'/releases/latest',{headers:{Accept:'application/vnd.github+json'}});if(r.ok) rel=await r.json();}catch(e){}
  let mine=''; if(IS_TAURI&&window.__TAURI__&&window.__TAURI__.app){try{mine=await window.__TAURI__.app.getVersion();}catch(e){}}
  const os=detectOS(),assets=(rel&&rel.assets)||[],ver=rel?String(rel.tag_name||'').replace(/^v/,''):'';
  const mb=n=>(n/1048576).toFixed(n>1048576*10?0:1)+' MB';
  const order=[...DL_OS].sort((a,b)=>(b.k===os)-(a.k===os));
  let h=head;
  if(IS_TAURI) h+=`<div class="dlver">${mine?`${tt("הגירסה שלך:")} <b dir="ltr">${esc(mine)}</b>`:''}${ver?(mine&&newer(ver,mine)?`<span class="new">${tt("יש גירסה חדשה:")} <b dir="ltr">${esc(ver)}</b>${tt(". מורידים ומתקינים מעל הקיימת, הסקיצות נשמרות.")}</span>`:(mine?tt("<span>זו הגירסה העדכנית.</span>"):'')):''}</div>`;
  else if(os==='android') h+=`<div class="dlnote">${tt("להתקנה באנדרואיד: מורידים את קובץ ה-APK למטה. אפשר גם בלי הורדה: ב-Chrome, תפריט ⋮ ← „התקנת אפליקציה\".")}</div>`;
  else if(os==='ios') h+=`<div class="dlnote"><b>${tt("בטלפון לא צריך להוריד כלום.")}</b> ${os==='ios'?tt("ב-Safari: כפתור השיתוף ← „הוספה למסך הבית\"."):tt("ב-Chrome: תפריט ⋮ ← „התקנת אפליקציה\".")} ${tt("מקבלים אייקון ואפליקציה שעובדת גם בלי אינטרנט. הקבצים כאן מיועדים למחשב.")}</div>`;
  if(!rel) h+=`<div class="err">${tt("לא הצלחתי לטעון את רשימת ההורדות. אפשר להוריד ישירות מ-GitHub.")}</div>`;
  else h+=`<div class="hint" style="margin-bottom:10px">${tt("גירסה")} <span dir="ltr">${esc(ver)}</span>${rel.published_at?' · '+dateStr(Date.parse(rel.published_at)):''}${tt(". בוחרים את מערכת ההפעלה שלך:")}</div>`;
  if(rel) h+=order.map(o=>{
    const files=o.files.map(f=>{const a=assets.find(x=>f.re.test(x.name));return a?`<a class="dlfile" href="${esc(a.browser_download_url)}" target="_blank" rel="noopener" data-ext="1">${ic('dl')}<span><b>${f.label}</b><small dir="ltr">${esc(a.name)} · ${mb(a.size)}</small></span></a>`:'';}).join('');
    if(!files) return '';
    return `<div class="dlos${o.k===os?' mine':''}"><div class="dlh"><b>${o.name}</b>${o.k===os?tt("<span class=\"tag\">המחשב שלך</span>"):''}</div>${files}<div class="hint">${o.steps}</div></div>`;
  }).join('');
  h+=`<div class="btnrow"><a class="chip" href="${RELEASES}" target="_blank" rel="noopener" data-ext="1">${tt("כל הגירסאות ב-GitHub")}</a></div>`;
  if(!IS_TAURI) h+=`<div class="hint">${tt("אפשר גם בלי הורדה: ב-Chrome או Edge במחשב לוחצים על אייקון ההתקנה בשורת הכתובת. רק בדרך הזו אפשר להתחבר לחשבון Google.")}</div>`;
  modal(h);
}

/* ---------- automatic update check (desktop + Android apps) ---------- */
// At most every 6 hours, on start: if a newer release exists, offer a direct download of the installer for this OS.
async function checkUpdate(){
  const T=window.__TAURI__; if(!IS_TAURI||!T||!T.app||!modalEl.hidden) return;
  try{
    let last=0; try{last=+localStorage.getItem('sirtuti.updchk')||0;}catch(e){}
    if(Date.now()-last<6*3600e3) return;
    const mine=await T.app.getVersion(),r=await fetch('https://api.github.com/repos/'+REPO+'/releases/latest',{headers:{Accept:'application/vnd.github+json'}});
    if(!r.ok) return; try{localStorage.setItem('sirtuti.updchk',String(Date.now()));}catch(e){}
    const rel=await r.json(),ver=String(rel.tag_name||'').replace(/^v/,'');
    if(!ver||!newer(ver,mine)) return;
    try{ if(localStorage.getItem('sirtuti.updskip')===ver) return; }catch(e){}
    const os=detectOS(),entry=DL_OS.find(o=>o.k===os); if(!entry) return;
    let asset=null; for(const f of entry.files){ asset=(rel.assets||[]).find(x=>f.re.test(x.name)); if(asset) break; }
    if(!asset||!modalEl.hidden) return;
    modal(`<h2>${tt("יש גירסה חדשה")}<button class="ib" data-close aria-label="${esc(tt("סגירה"))}">${ic('x')}</button></h2>
      <div class="dlver">${tt("הגירסה שלך:")} <b dir="ltr">${esc(mine)}</b><span class="new">${tt("גירסה חדשה:")} <b dir="ltr">${esc(ver)}</b></span></div>
      <div class="hint" style="margin-bottom:12px">${tt("מורידים ומאשרים את ההתקנה מעל הקיימת. הסקיצות נשמרות.")}</div>
      <div class="btnrow"><a class="primary" id="updGo" href="${esc(asset.browser_download_url)}" target="_blank" rel="noopener" style="text-decoration:none">${tt("עדכון")}</a><button class="chip" id="updLater">${tt("אחר כך")}</button><button class="chip" id="updAll">${tt("כל אפשרויות ההורדה")}</button></div>`);
    $('#updGo').addEventListener('click',e=>{ if(openExternal(asset.browser_download_url)) e.preventDefault(); });
    $('#updLater').onclick=()=>{ try{localStorage.setItem('sirtuti.updskip',ver);}catch(e){} closeModal(); };
    $('#updAll').onclick=showDownloads;
  }catch(e){}
}

/* ---------- price quotes ---------- */
// A quote belongs to a sketch, or to a project document (then it measures every sketch in the document).
const BASIS={floor:()=>tt("שטח רצפה"),walls:()=>tt("שטח קירות"),per:()=>tt("היקף"),unit:()=>tt("יחידות"),hour:()=>tt("שעות")};
const basisUnit=b=>b==='floor'||b==='walls'?uA():b==='per'?uL():b==='hour'?tt("שעות"):tt("יח׳");
const money=(v,cur)=>new Intl.NumberFormat(LOCALE,{style:'currency',currency:cur}).format(v);
const newQuote=()=>cleanQuote({cur:biz.cur,vat:biz.vat,valid:biz.valid,items:[]});
const quoteSketches=rec=>isProj(rec)?docSketchIds().map(skById).filter(Boolean):[rec];
const priced=rec=>{const q=rec.quote||newQuote();return {q,pr:priceQuote(q,measured(quoteSketches(rec)),IMP)};};
function quoteSums(q,pr){
  const o=[]; if(pr.disc||pr.vat) o.push([tt("סכום ביניים"),money(pr.sub,q.cur)]);
  if(pr.disc) o.push([tt("הנחה")+' '+q.disc+'%','-'+money(pr.disc,q.cur)]);
  if(pr.vat) o.push([tt("מע״מ")+' '+q.vat+'%',money(pr.vat,q.cur)]);
  o.push([tt("סה״כ לתשלום"),money(pr.total,q.cur)]); return o;
}
function quoteRows(rec){
  const {q,pr}=priced(rec);
  return {q,pr,rows:{head:[tt("פריט"),tt("כמות"),tt("יחידה"),tt("מחיר ליחידה"),tt("סה״כ")],
    body:pr.lines.map(l=>[l.item.name||BASIS[l.item.basis]()+(l.item.waste&&l.auto?` (+${l.item.waste}%)`:''),String(l.qty),basisUnit(l.item.basis),money(l.rate,q.cur),money(l.total,q.cur)])}};
}
function quoteTableHTML(rec){
  const {q,pr,rows}=quoteRows(rec); if(!pr.lines.length) return `<div class="hint">${tt("עוד לא נוספו פריטים להצעה.")}</div>`;
  return `<div class="tbl"><table><thead><tr>${rows.head.map((t,i)=>`<th${i>2?' class="n"':''}>${t}</th>`).join('')}</tr></thead><tbody>${rows.body.map(r=>`<tr>${r.map((t,i)=>`<td${i>2?' class="n"':''}>${esc(t)}</td>`).join('')}</tr>`).join('')}</tbody><tfoot>${quoteSums(q,pr).map(([l,v])=>`<tr><td colspan="4">${l}</td><td class="n">${v}</td></tr>`).join('')}</tfoot></table></div>`;
}
function openQuote(){
  const inDoc=!docv.hidden&&!!doc,rec=inDoc?doc:sk,q=rec.quote?cleanQuote(rec.quote):newQuote();
  const live=()=>rec===(inDoc?doc:sk);
  // Typing saves; leaving a field also closes an undo step.
  const touch=done=>{ if(!live()) return; rec.quote=q; if(inDoc) scheduleDocSave(); else if(done) commit(); else scheduleSave(); };
  const remember=i=>{ if(!i.name.trim()||!i.rate) return; const c=biz.catalog.find(x=>x.name===i.name),n={...i,qty:1}; if(c&&c.rate===n.rate&&c.basis===n.basis&&c.waste===n.waste) return; if(c) Object.assign(c,n,{id:c.id}); else biz.catalog.push({...n,id:uid()}); saveBiz(); };
  const draw=()=>{
    const {pr}=priced({...rec,quote:q}),m=measured(quoteSketches(rec));
    modal(`<h2>${tt("הצעת מחיר")}${xBtn()}</h2>
      <div class="meas"><span>${tt("רצפה")} <b>${fAU(m.floor)}</b></span><span>${tt("היקף")} <b>${fLU(m.per)}</b></span>${m.walls?`<span>${tt("קירות")} <b>${fAU(m.walls)}</b></span>`:''}
      ${!m.walls&&!inDoc&&rec.shapes.some(s=>!isOpen(s))?`<span>${tt("גובה קירות לכל החדרים")} <input class="f" id="qHt" dir="ltr" style="width:84px;padding:5px 8px" placeholder="${IMP?`8' 0&quot;`:'2.70'}"></span>`:''}</div>
      <div id="qItems">${pr.lines.map((l,i)=>`<div class="qi" data-i="${i}">
        <label class="n"><span>${tt("פריט")}</span><input class="f" data-qt="name" id="q-n${i}" value="${esc(l.item.name)}" placeholder="${esc(tt("למשל: צביעת קירות"))}"></label>
        <label class="b"><span>${tt("לפי")}</span><select class="f" data-qs="basis">${Object.keys(BASIS).map(b=>`<option value="${b}" ${b===l.item.basis?'selected':''}>${BASIS[b]()}</option>`).join('')}</select></label>
        <label class="q"><span>${tt("כמות")} (${basisUnit(l.item.basis)})</span><input class="f" data-q="qty" dir="ltr" inputmode="decimal" value="${l.qty}" ${l.auto?'readonly tabindex="-1"':''}></label>
        <label class="r"><span>${tt("מחיר")} ${CURRENCIES[q.cur]}</span><input class="f" data-q="rate" id="q-r${i}" dir="ltr" inputmode="decimal" value="${l.item.rate?l.rate:''}" placeholder="0"></label>
        <label class="w"><span>${tt("פחת %")}</span><input class="f" data-q="waste" dir="ltr" inputmode="decimal" value="${l.item.waste||''}" placeholder="0" ${l.auto?'':'disabled'}></label>
        <label class="t"><span>${tt("סה״כ")}</span><span class="sum">${money(l.total,q.cur)}</span></label>
        <button class="x" data-qdel aria-label="${esc(tt("מחיקה"))}">${ic('x')}</button></div>`).join('')}</div>
      <div class="qadd">${[...biz.catalog.filter(c=>!q.items.some(i=>i.name===c.name)).map((c,i)=>({n:c.name,c:c.id})),
        ...(biz.catalog.length?[]:[[tt("צביעת קירות"),'walls'],[tt("צביעת תקרה"),'floor'],[tt("ריצוף"),'floor'],[tt("פנלים"),'per'],[tt("שעות עבודה"),'hour']].filter(([n])=>!q.items.some(i=>i.name===n)).map(([n,b])=>({n,b})))].map(o=>`<button class="chip" data-add-item="${esc(o.n)}" data-b="${o.b||''}" data-c="${o.c||''}">${ic('plus')} ${esc(o.n)}</button>`).join('')}<button class="chip accent" data-add-item="" data-b="unit" data-c="">${ic('plus')} ${tt("פריט אחר")}</button></div>
      <div class="form">${inDoc?'':`<label>${tt("לקוח")}<input class="f" data-qh="client" value="${esc(q.client)}"></label><label>${tt("כתובת")}<input class="f" data-qh="address" value="${esc(q.address)}"></label>`}
        <label>${tt("הנחה %")}<input class="f" data-qn="disc" dir="ltr" inputmode="decimal" value="${q.disc||''}" placeholder="0"></label><label>${tt("מע״מ %")}<input class="f" data-qn="vat" dir="ltr" inputmode="decimal" value="${q.vat||''}" placeholder="0"></label>
        <label>${tt("מטבע")}<select class="f" data-qh="cur">${Object.keys(CURRENCIES).map(c=>`<option ${c===q.cur?'selected':''} value="${c}">${CURRENCIES[c]} ${c}</option>`).join('')}</select></label><label>${tt("בתוקף (ימים)")}<input class="f" data-qn="valid" dir="ltr" inputmode="numeric" value="${q.valid||''}"></label>
        <label class="wide">${tt("הערות ותנאי תשלום")}<textarea class="f" data-qh="notes" rows="2">${esc(q.notes)}</textarea></label></div>
      <div class="qsum" id="qSum"></div>
      <div class="btnrow"><button class="primary" id="qPdf">${tt("שמירה כ-PDF")}</button>${canShareFiles?`<button class="chip" id="qShare">${ic('share')} ${tt("שיתוף PDF")}</button>`:''}<button class="chip" id="qText">${ic('share')} ${tt("שליחה כטקסט")}</button><button class="chip" id="qBiz">${ic('brief')} ${tt("פרטי העסק")}</button></div>
      ${biz.name?'':`<div class="hint">${tt("כדאי למלא פעם אחת את פרטי העסק, והם יופיעו בראש כל הצעה.")}</div>`}`,true);
    sums();
    const add=b=>{ const c=biz.catalog.find(x=>x.id===b.dataset.c); q.items.push(cleanQuote({items:[c?{...c,id:uid()}:{name:b.dataset.addItem,basis:b.dataset.b,rate:0,qty:1,waste:0}]}).items[0]); touch(true); draw(); const i=q.items.length-1,f=$(b.dataset.addItem?'#q-r'+i:'#q-n'+i); if(f) f.focus(); };
    modalEl.querySelectorAll('[data-add-item]').forEach(b=>b.onclick=()=>add(b));
    modalEl.querySelectorAll('[data-qdel]').forEach(b=>b.onclick=()=>{ q.items.splice(+b.closest('.qi').dataset.i,1); touch(true); draw(); });
    const ht=$('#qHt'); if(ht) ht.onchange=()=>{ const v=parseLen(ht.value); if(!(v>0)) return; rec.shapes.forEach(s=>{if(!isOpen(s)) s.ht=v;}); commit(); render(); openPanel(); draw(); };
    $('#qBiz').onclick=()=>showBiz(openQuote);
    const pdf=async share=>{ if(!q.items.length){ toast(tt("עוד לא נוספו פריטים להצעה.")); return; } shareNext=share; toast(tt('מכין PDF…')); savePdf(await quotePdf(rec),safeName(tt("הצעת מחיר")+' '+(rec.name||''),tt("הצעת מחיר"))); };
    $('#qPdf').onclick=()=>pdf(false); if($('#qShare')) $('#qShare').onclick=()=>pdf(true);
    $('#qText').onclick=()=>{ if(!q.items.length){ toast(tt("עוד לא נוספו פריטים להצעה.")); return; } const {pr:p}=priced({...rec,quote:q});
      shareText([biz.name,tt("הצעת מחיר")+': '+(rec.name||''),'',...p.lines.map(l=>`${l.item.name||BASIS[l.item.basis]()}: ${l.qty} ${basisUnit(l.item.basis)} × ${money(l.rate,q.cur)} = ${money(l.total,q.cur)}`),'',...quoteSums(q,p).map(x=>x.join(': ')),q.notes].filter((x,i)=>x||i===2).join('\n')); };
  };
  const sums=()=>{ const {pr}=priced({...rec,quote:q}); $('#qSum').innerHTML=quoteSums(q,pr).map(([l,v],i,a)=>`<div class="${i===a.length-1?'big':''}"><span>${l}</span><span>${v}</span></div>`).join('');
    modalEl.querySelectorAll('.qi').forEach((el,i)=>{ el.querySelector('.sum').textContent=money(pr.lines[i].total,q.cur); if(pr.lines[i].auto) el.querySelector('[data-q=qty]').value=pr.lines[i].qty; }); };
  modalEl.oninput=e=>{ const t=e.target,d=t.dataset; if(!modalEl.querySelector('#qSum')) return;
    const row=t.closest('.qi'),it=row&&q.items[+row.dataset.i];
    if(d.qt) it[d.qt]=t.value.slice(0,200);
    else if(d.q){ const v=t.value.trim()===''?0:num(t.value); if(v===null||v<0) return; it[d.q]=d.q==='rate'?rateFromDisplay(v,it.basis,IMP):d.q==='waste'?Math.min(100,v):v; }
    else if(d.qn){ const v=t.value.trim()===''?0:num(t.value); if(v===null||v<0) return; q[d.qn]=d.qn==='valid'?Math.round(v):Math.min(100,v); }
    else if(d.qh&&d.qh!=='cur') q[d.qh]=t.value; else return;
    touch(); sums(); };
  modalEl.onchange=e=>{ const t=e.target,d=t.dataset; if(!modalEl.querySelector('#qSum')) return;
    const row=t.closest('.qi'),it=row&&q.items[+row.dataset.i];
    if(d.qs){ const shown=rateToDisplay(it.rate,it.basis,IMP); it.basis=t.value; it.rate=rateFromDisplay(shown,it.basis,IMP); touch(true); draw(); return; }
    if(d.qh==='cur'){ q.cur=t.value; touch(true); draw(); return; }
    if(it) remember(it); if(d.qt||d.q||d.qn||d.qh) touch(true); };
  draw();
}
function quotePdfTable(P,rec){
  const {q,pr,rows}=quoteRows(rec); if(!pr.lines.length) return;
  P.y+=4; P.text(tt("הצעת מחיר"),{size:13,weight:700,after:4});
  P.table([{w:.38},{w:.12,end:true},{w:.12,end:true},{w:.18,end:true},{w:.2,end:true}],[{cells:rows.head,bold:true,fill:'#E8EBE4'},...rows.body.map(cells=>({cells})),
    ...quoteSums(q,pr).map(([l,v],i,a)=>({cells:[l,'','','',v],bold:i===a.length-1,fill:i===a.length-1?'#F6E3D8':undefined}))]);
  if(q.notes) P.text(q.notes,{size:10.5,after:6});
}
async function quotePdf(rec){
  if(document.fonts&&document.fonts.ready) await document.fonts.ready;
  const P=new PdfPages(),q=rec.quote||newQuote(),proj=isProj(rec),client=proj?rec.meta.client:q.client,address=proj?rec.meta.address:q.address;
  if(biz.name) P.text(biz.name,{size:17,weight:700,after:1});
  const line=[biz.taxid&&tt("ח.פ / ע.מ")+' '+biz.taxid,biz.phone,biz.email].filter(Boolean).join('  ·  '); if(line) P.text(line,{size:10,color:'#5D6774',after:2});
  if(biz.name||line) P.rule();
  P.text(tt("הצעת מחיר"),{size:22,weight:700,after:1}); P.text(rec.name||'',{size:13,after:2});
  const meta=[client&&tt("לקוח: ")+client,address&&tt("כתובת: ")+address,rec.showDate!==false&&tt("תאריך: ")+fmtDate(todayISO()),q.valid&&tt("בתוקף (ימים)")+': '+q.valid].filter(Boolean).join('   ·   '); if(meta) P.text(meta,{size:10,color:'#5D6774',after:6});
  const {pr,rows}=quoteRows(rec);
  P.table([{w:.38},{w:.12,end:true},{w:.12,end:true},{w:.18,end:true},{w:.2,end:true}],[{cells:rows.head,bold:true,fill:'#E8EBE4'},...rows.body.map(cells=>({cells})),
    ...quoteSums(q,pr).map(([l,v],i,a)=>({cells:[l,'','','',v],bold:i===a.length-1,fill:i===a.length-1?'#F6E3D8':undefined}))]);
  if(q.notes) P.text(q.notes,{size:11,after:8});
  if(biz.footer) P.text(biz.footer,{size:10,color:'#5D6774',after:8});
  P.need(60); P.y+=26; P.text(tt("חתימת הלקוח")+': ____________________      '+tt("תאריך")+': ______________',{size:11,after:14});
  for(const s of quoteSketches(rec)){ const ex=exportSVG(s,{header:false,table:false,foot:false,fs:28}); if(!ex) continue; if(proj) P.text(s.name||tt("סקיצה"),{size:12,weight:700,after:3}); await P.image(svgSrc(ex),ex.w,ex.h); }
  return P.finish(tt('סקיצה להערכה בלבד, אינה מדידה מדויקת'));
}
$('#quoteBtn').onclick=openQuote; $('#docQuote').onclick=openQuote;

/* ---------- AI assistant ---------- */
let assistant=null;
const undoTo=j=>{ if(lastJSON!==j){ toast(tt("היו שינויים אחרי זה. אפשר לחזור צעד צעד עם כפתור הביטול")); return false; } undo(); return true; };
async function openAI(){
  const el=$('#ai'); if(!el.hidden){ closeAI(); return; }
  select(null); if(draw) endDraw();
  if(!assistant){
    try{
      const m=await import('./ai.js');
      assistant=m.createAssistant(el,{tt,ic,lang:LANG,toast,close:closeAI,privacy:showPrivacy,sketch:()=>sk,
        measure:s=>{const g=geom(s),x=measures(s,g);return {...x,walls:walls(s,g),points:g.w};},
        polygon:(pts,closed)=>polyToShape(pts,closed),colorAt:i=>PALETTE[i%PALETTE.length],quoteDefaults:newQuote,
        changed:()=>{ if(!cur()) sel=null; fit(); openPanel(); render(); },
        commit:rec=>{ if(rec!==sk){ rec.updated=Date.now(); store.save(rec).catch(()=>{}); return null; } const before=lastJSON; commit(); return lastJSON!==before?lastJSON:null; },
        undo:undoTo});
    }catch(e){ toast(tt("לא הצלחתי לטעון את העוזר. בדוק את האינטרנט.")); return; }
  }
  el.hidden=false; mainEl.classList.add('has-ai'); navState(); assistant.open(); requestAnimationFrame(()=>{fit();render();assistant.focus();});
}
function closeAI(){ $('#ai').hidden=true; mainEl.classList.remove('has-ai'); navState(); requestAnimationFrame(()=>{fit();render();}); }
$('#aiBtn').onclick=openAI;
function navState(){ const on=!$('#ai').hidden; $('#aiBtn').classList.toggle('on',on); $('#bnav [data-go="ai"]').classList.toggle('on',on); }
$('#bnav').addEventListener('click',e=>{ const b=e.target.closest('[data-go]'); if(!b) return;
  switch(b.dataset.go){ case 'add': goBoard(); if(draw) endDraw(); showPicker(); break; case 'draw': goBoard(); startDraw(); break; case 'quote': openQuote(); break; case 'ai': openAI(); break; case 'more': showMore(); } });

/* ---------- 3D view ---------- */
let dims3d=true,wall3d=2.7;   // height used only for drawing rooms that have none; it never changes the sketch or a quote
async function open3d(){
  const list=sk.shapes.filter(s=>s.kind!=='line'&&!NOTE(s.kind)&&!geom(s).err); if(!list.length){ toast(tt("קודם מוסיפים צורה ללוח")); return; }
  let m; try{ m=await import('./view3d.js'); }catch(e){ toast(tt("לא הצלחתי לפתוח את התלת־ממד")); return; }
  const flat=list.some(s=>!s.ht),hasOp=list.some(s=>opens(s,geom(s)).some(o=>o.flags&GUESS));
  modal(`<h2>${tt("תצוגת תלת־ממד")}${xBtn()}</h2>
    <div class="v3"><canvas id="v3gl"></canvas><canvas id="v3tx" tabindex="0" role="img" aria-label="${esc(tt("תצוגת תלת־ממד"))}"></canvas></div>
    <div class="hint">${tt("זו הסקיצה שלך עם הקירות עומדים, להתרשמות ולהצגה ללקוח. משנים אותה על הלוח, לא כאן.")} ${tt("גוררים כדי לסובב, צובטים או גוללים כדי להתקרב. שתי אצבעות, או Shift וגרירה, מזיזות.")} ${tt("מידה שאין לה מקום מופיעה כשמתקרבים.")}${flat?' '+tt("הסימן ≈ ליד גובה: גובה לתצוגה בלבד, עוד לא נמדד."):''}${hasOp?' '+tt("דלתות וחלונות שלא הוזזו למקומם מופיעים במקום משוער."):''}</div>
    <div class="btnrow">${flat?`<label class="v3h">${tt("גובה קירות לתצוגה")} <input class="f" id="v3h" dir="ltr" value="${esc(dispLen(wall3d))}"></label>`:''}<button class="chip" id="v3dim">${tt("מידות")}</button><button class="chip" id="v3top">${tt("מבט מלמעלה")}</button><button class="chip" id="v3home">${tt("איפוס")}</button><button class="primary" id="v3save">${tt("שמירת תמונה")}</button></div>`,true);
  const view=m.createView($('#v3gl'),$('#v3tx'),{rtl:RTL}); if(!view){ closeModal(); toast(tt("לא הצלחתי לפתוח את התלת־ממד")); return; }
  view3d=view;
  const build=()=>view.setScene(m.buildScene(list.map(s=>{const g=geom(s),room=!isOpen(s); return {pts:g.w,circle:g.circle?{x:s.x,y:s.y,r:g.circle}:null,closed:room,ht:s.ht||wall3d,guess:!s.ht,sides:s.labels!==false,color:s.color,op:s.op,name:s.name,sub:room&&s.showArea!==false?fAU(measures(s,g).area):''};}),fL));
  build(); $('#v3tx').focus({preventScroll:true});
  if(flat) $('#v3h').onchange=e=>{ const v=parseLen(e.target.value); if(v>0&&v<=100){ wall3d=v; build(); } e.target.value=dispLen(wall3d); };
  const showDims=()=>{ const b=$('#v3dim'); b.classList.toggle('accent',dims3d); b.setAttribute('aria-pressed',dims3d); view.dims(dims3d); }; showDims();
  $('#v3dim').onclick=()=>{ dims3d=!dims3d; showDims(); };
  $('#v3top').onclick=()=>view.top(); $('#v3home').onclick=()=>view.reset();
  $('#v3save').onclick=async()=>{ try{ if(await saveFile(safeName(sk.name,tt("סקיצה"))+' 3D.png',await view.picture(),'png',tt("תמונה"))==='saved') toast(tt("התמונה נשמרה")); }catch(e){ toast(tt("שמירת הקובץ נכשלה")); } };
}
$('#v3dBtn').onclick=open3d;

/* ---------- PDF export ---------- */
// Pages are drawn on canvases (the browser handles Hebrew/RTL shaping), then packed into a PDF as JPEG images.
function pdfFromCanvases(canvases){
  const PW=595.28,PH=841.89,enc=new TextEncoder(),parts=[],offs=[]; let len=0;
  const push=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);len+=b.length;};
  const obj=(n,fn)=>{offs[n]=len;push(n+' 0 obj\n');fn();push('\nendobj\n');};
  const jpg=c=>{const d=atob(c.toDataURL('image/jpeg',0.9).split(',')[1]),u=new Uint8Array(d.length);for(let i=0;i<d.length;i++)u[i]=d.charCodeAt(i);return u;};
  push('%PDF-1.4\n'); push(new Uint8Array([37,226,227,207,211,10]));
  const N=canvases.length;
  obj(1,()=>push('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2,()=>push('<< /Type /Pages /Kids ['+canvases.map((_,i)=>(3+3*i)+' 0 R').join(' ')+'] /Count '+N+' >>'));
  canvases.forEach((c,i)=>{
    const pn=3+3*i,cn=pn+1,im=pn+2,bytes=jpg(c),cs='q '+PW+' 0 0 '+PH+' 0 0 cm /Im0 Do Q';
    obj(pn,()=>push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+PW+' '+PH+'] /Resources << /XObject << /Im0 '+im+' 0 R >> >> /Contents '+cn+' 0 R >>'));
    obj(cn,()=>{push('<< /Length '+cs.length+' >>\nstream\n');push(cs);push('\nendstream');});
    obj(im,()=>{push('<< /Type /XObject /Subtype /Image /Width '+c.width+' /Height '+c.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>\nstream\n');push(bytes);push('\nendstream');});
  });
  const n=3+3*N,xref=len;
  let x='xref\n0 '+n+'\n0000000000 65535 f \n'; for(let i=1;i<n;i++) x+=String(offs[i]).padStart(10,'0')+' 00000 n \n';
  push(x); push('trailer\n<< /Size '+n+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'});
}
class PdfPages{
  constructor(){ this.PW=595.28;this.PH=841.89;this.K=2.4;this.M=46;this.pages=[];this.newPage(); }
  get W(){return this.PW-2*this.M;}
  newPage(){
    const c=document.createElement('canvas'); c.width=Math.round(this.PW*this.K); c.height=Math.round(this.PH*this.K);
    const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.direction=RTL?'rtl':'ltr'; x.textBaseline='alphabetic';
    this.c=c;this.x=x;this.y=this.M;this.pages.push(c);
  }
  need(h){ if(this.y+h>this.PH-this.M-16) this.newPage(); }
  sx(off){ return (RTL?this.PW-this.M-off:this.M+off); }          // start edge + offset, in pt
  font(sz,w){ this.x.font=(w||400)+' '+(sz*this.K)+'px Rubik, Arial, "Noto Sans Hebrew", sans-serif'; }
  lines(str,sz,w,maxW){
    this.font(sz,w); const out=[];
    String(str).split('\n').forEach(par=>{ let line='';
      par.split(/\s+/).filter(Boolean).forEach(wd=>{ const t=line?line+' '+wd:wd;
        if(this.x.measureText(t).width/this.K>maxW&&line){out.push(line);line=wd;} else line=t; });
      out.push(line); });
    return out;
  }
  text(str,o={}){
    const sz=o.size||11,lh=o.lh||1.45,ind=o.indent||0,ls=this.lines(str,sz,o.weight,this.W-ind);
    ls.forEach(l=>{ this.need(sz*lh); this.font(sz,o.weight); this.x.fillStyle=o.color||'#1C232D'; this.x.textAlign='start';
      this.x.fillText(l,this.sx(ind)*this.K,(this.y+sz)*this.K); this.y+=sz*lh; });
    this.y+=o.after??4;
  }
  rule(color){ this.need(8); this.x.fillStyle=color||'#D8DCD3'; this.x.fillRect(this.M*this.K,(this.y+2)*this.K,this.W*this.K,1*this.K); this.y+=10; }
  checkbox(done,label){
    const sz=11; this.need(sz*1.5); const bx=RTL?this.PW-this.M-10:this.M,by=this.y+1.5,K=this.K;
    this.x.strokeStyle='#5D6774'; this.x.lineWidth=1*K; this.x.strokeRect(bx*K,by*K,10*K,10*K);
    if(done){ this.x.strokeStyle='#C4501A'; this.x.lineWidth=1.6*K; this.x.beginPath(); this.x.moveTo((bx+2)*K,(by+5)*K); this.x.lineTo((bx+4.3)*K,(by+7.8)*K); this.x.lineTo((bx+8.4)*K,(by+2.2)*K); this.x.stroke(); }
    this.text(label,{indent:17,color:done?'#5D6774':undefined,after:2});
  }
  async image(src,w,h){
    let s=Math.min(1,this.W/w,330/h); const dw=w*s,dh=h*s; this.need(dh+6);
    const img=new Image(); img.src=src; await img.decode();
    const x0=this.M+(this.W-dw)/2; this.x.drawImage(img,x0*this.K,this.y*this.K,dw*this.K,dh*this.K);
    this.x.strokeStyle='#D8DCD3'; this.x.lineWidth=1*this.K; this.x.strokeRect(x0*this.K,this.y*this.K,dw*this.K,dh*this.K);
    this.y+=dh+6;
  }
  // cols: [{w:fraction, end:bool}] ; rows: {cells:[], bold, fill, span}
  table(cols,rows){
    const K=this.K,rh=19,pad=6;
    rows.forEach(r=>{
      this.need(rh); const top=this.y;
      if(r.fill){ this.x.fillStyle=r.fill; this.x.fillRect(this.M*K,top*K,this.W*K,rh*K); }
      let off=0;
      cols.forEach((c,i)=>{ const cw=c.w*this.W,txt=r.cells[i]; 
        if(txt!=null&&txt!==''&&!(r.span&&i>0)){
          this.font(9.5,r.bold?700:400); this.x.fillStyle='#1C232D';
          const maxW=(r.span?this.W:cw)-2*pad; let t=String(txt);
          while(t.length>1&&this.x.measureText(t).width/K>maxW) t=t.slice(0,-2)+'…';
          if(c.end&&!r.span){ this.x.textAlign='end'; this.x.fillText(t,this.sx(off+cw-pad)*K,(top+13)*K); }
          else { this.x.textAlign='start'; this.x.fillText(t,this.sx(off+pad)*K,(top+13)*K); }
        }
        off+=cw; });
      this.x.fillStyle='#D8DCD3'; this.x.fillRect(this.M*K,(top+rh)*K,this.W*K,0.8*K);
      this.y+=rh;
    });
    this.x.textAlign='start'; this.y+=8;
  }
  finish(foot){
    const n=this.pages.length;
    this.pages.forEach((c,i)=>{ const x=c.getContext('2d'); x.direction=RTL?'rtl':'ltr'; x.font='400 '+(8*this.K)+'px Rubik, Arial, sans-serif'; x.fillStyle='#8A939E'; x.textAlign='center';
      x.fillText((foot?foot+'   ·   ':'')+(i+1)+' / '+n,(this.PW/2)*this.K,(this.PH-22)*this.K); });
    return pdfFromCanvases(this.pages);
  }
}
const svgSrc=ex=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(ex.svg);
async function sketchPdf(s){
  if(document.fonts&&document.fonts.ready) await document.fonts.ready;
  const ex=exportSVG(s,{header:false,table:false,foot:false,fs:26}); if(!ex) return null;
  const P=new PdfPages(),rows=rowsData(s),tot=rows.filter(r=>r.inc).reduce((t,r)=>t+r.area,0);
  P.text(s.name||tt('סקיצה'),{size:20,weight:700,after:2});
  P.text((s.showDate===false?'':dateStr(Date.now())+'  ·  ')+(IMP?tt('מידות ברגל ואינץ׳'):tt('מידות במטרים'))+'  ·  '+tt('סה״כ שטח: ')+fAU(tot),{size:10,color:'#5D6774',after:2});
  P.rule(); await P.image(svgSrc(ex),ex.w,ex.h);
  if(rows.length){
    P.table([{w:.4},{w:.2},{w:.2,end:true},{w:.2,end:true}],
      [{cells:[tt('שם'),tt('צורה'),tt('שטח (')+uA()+')',tt('היקף (')+uL()+')'],bold:true,fill:'#E8EBE4'}]
      .concat(rows.map(r=>({cells:[r.name+(r.inc?'':' '+tt('(לא נספר)')),r.kind,fA(r.area),fL(r.per)]})))
      .concat([{cells:[tt('סה״כ'),'',fA(tot),''],bold:true,fill:'#F6E3D8'}]));
  }
  return P.finish(tt('סקיצה להערכה בלבד, אינה מדידה מדויקת'));
}
async function docPdf(){
  if(document.fonts&&document.fonts.ready) await document.fonts.ready;
  const P=new PdfPages(),m=doc.meta||{};
  P.text(doc.name||tt('פרויקט'),{size:22,weight:700,after:2});
  const meta=[m.client&&(tt('לקוח: ')+m.client),m.address&&(tt('כתובת: ')+m.address),m.date&&doc.showDate!==false&&(tt('תאריך: ')+fmtDate(m.date))].filter(Boolean).join('   ·   ');
  if(meta) P.text(meta,{size:10,color:'#5D6774',after:2});
  P.rule();
  for(const b of doc.blocks){
    if(b.t==='h'&&b.v){ P.y+=6; P.text(b.v,{size:15,weight:700,after:3}); }
    else if(b.t==='p'){ String(b.v||'').split('\n').forEach(line=>{ const li=line.match(/^\s*[-•*]\s+(.*)$/);
        if(li) P.text('•  '+li[1],{indent:12,after:1}); else if(line.trim()) P.text(line,{after:1}); else P.y+=8; }); P.y+=4; }
    else if(b.t==='todo') P.checkbox(!!b.done,b.v||'');
    else if(b.t==='sk'){ const s=skById(b.id); if(!s) continue; const ex=exportSVG(s,{header:false,table:false,foot:false,fs:28}); if(!ex) continue;
      P.y+=4; P.text(s.name||tt('סקיצה'),{size:12,weight:700,after:3}); await P.image(svgSrc(ex),ex.w,ex.h);
      P.text(tt('סה״כ שטח: ')+fAU(skArea(s)),{size:9.5,color:'#5D6774',after:8}); }
    else if(b.t==='img'){ const d=await photos.get(b.id); if(!d) continue; P.y+=4; const k=1000/Math.max(b.w,b.h); await P.image(d,b.w*k,b.h*k); if(b.v) P.text(b.v,{size:9.5,color:'#5D6774',after:8}); }
    else if(b.t==='quote'&&doc.quote) quotePdfTable(P,doc);
    else if(b.t==='areas'){ const a=areasData(); P.y+=4; P.text(tt('סיכום שטחים'),{size:13,weight:700,after:4});
      if(!a.groups.length){ P.text(tt('אין עדיין סקיצות במסמך.'),{color:'#5D6774'}); continue; }
      const multi=a.groups.length>1,rows=[{cells:[tt('פריט'),tt('שטח (')+uA()+')'],bold:true,fill:'#E8EBE4'}];
      a.groups.forEach(g=>{ rows.push({cells:[g.name,''],bold:true,fill:'#F3F4F0',span:true});
        g.rows.forEach(r=>rows.push({cells:[r.name,fA(r.area)]})); if(multi) rows.push({cells:[tt('סה״כ'),fA(g.total)],bold:true}); });
      rows.push({cells:[multi?tt('סה״כ בפרויקט'):tt('סה״כ'),fA(a.total)],bold:true,fill:'#F6E3D8'});
      P.table([{w:.7},{w:.3,end:true}],rows); }
  }
  return P.finish(tt('הסקיצות להערכה בלבד ואינן מדידה מדויקת.'));
}
const safeName=(n,fb)=>(String(n||'').replace(/[\\/:*?"<>|]+/g,' ').trim()||fb);
async function savePdf(blob,name){
  if(!blob){shareNext=false;toast(tt('אין צורות לשמירה'));return;}
  try{ const r=await saveFile(name+'.pdf',blob,'pdf','PDF');
    if(r==='saved') toast(tt('קובץ ה-PDF נשמר')); else if(r==='cancel') $('#toast').hidden=true; else toast(tt('שמירת קבצים לא זמינה כאן')); }
  catch(e){ toast(tt('שמירת הקובץ נכשלה')); }
}
function exportMenu(opts,date){
  modal(`<h2>${tt('ייצוא')}<button class="ib" data-close aria-label="${esc(tt('סגירה'))}">${ic('x')}</button></h2><div class="expopts">`+
    opts.map((o,i)=>`<div style="display:flex;gap:6px"><button class="expopt" style="flex:1" data-exp="${i}">${ic(o.icon)}<span><b>${o.label}</b><small>${o.desc}</small></span></button>${o.share&&canShareFiles?`<button class="expopt" data-exp="${i}" data-share="1" title="${esc(tt("שיתוף"))}" aria-label="${esc(tt("שיתוף")+' '+o.label)}">${ic('share')}</button>`:''}</div>`).join('')+`</div>`+
    (date?`<label class="tg" style="margin-top:14px"><input type="checkbox" id="expDate" ${date.get()?'checked':''}>${tt('הצגת התאריך בכותרת')}</label>`:''));
  if(date) $('#expDate').onchange=e=>date.set(e.target.checked);
  modalEl.querySelectorAll('[data-exp]').forEach(b=>b.onclick=()=>{closeModal();shareNext=!!b.dataset.share;opts[+b.dataset.exp].run();});
}

/* ---------- welcome tour ---------- */
const TOUR_K='sirtuti.tour';
function tourSteps(){return [
 {i:'📐',t:tt("ברוכים הבאים לשרטוטי"),b:`<p>${tt("סקיצות עם מידות לביקורי שטח: מציירים חדרים וחלקות, מזינים מידות, ומקבלים שטח והיקף לכל צורה וסה״כ להצעת מחיר. זו הערכה מהירה, לא מדידה מדויקת.")}</p><p>${tt("המדריך הקצר הזה עובר על כל מה שאפשר לעשות. אפשר לפתוח אותו שוב מהתפריט.")}</p>`},
 {i:'▭',t:tt("הוספת צורות"),b:`<ul><li>${tt("„הוספת צורה\": מלבן, משולש, טרפז, מצולע, חדר L, עיגול, קו מידה ומצולע חופשי.")}</li><li>${tt("מזינים מידות בחלונית, גוררים למקום ומסובבים בידית העגולה.")}</li><li>${tt("„הצמדה לפינות\" (המגנט) מיישרת פינות של צורות זו לזו.")}</li><li>${tt("שכפול, הבאה לחזית, ביטול ושחזור זמינים תמיד.")}</li></ul>`},
 {i:'✏️',t:tt("שרטוט ידני"),b:`<ul><li>${tt("„שרטוט ידני\": נקודה אחר נקודה או ביד חופשית, והקווים מתיישרים אוטומטית.")}</li><li>${tt("סוגרים את הצורה בנקודת ההתחלה, או משאירים קו פתוח (קיר, גדר, צנרת).")}</li><li>${tt("אחר כך אפשר לתקן את אורך כל צלע ואת הזוויות בחלונית.")}</li></ul>`},
 {i:'💬',t:tt("טקסט וחצים"),b:`<p>${tt("ב„הוספת צורה\" ← „הערות על הסקיצה\" אפשר להוסיף טקסט חופשי (כמה שורות, בכל גודל וצבע) וחצים. גוררים, מסובבים ומשכפלים אותם כמו כל צורה. הם מופיעים בייצוא ולא נספרים בשטח.")}</p>`},
 {i:'∑',t:tt("שטחים וסה״כ"),b:`<ul><li>${tt("הלחצן למעלה מציג את סה״כ השטח. לחיצה עליו פותחת טבלה שאפשר להעתיק כטקסט.")}</li><li>${tt("לכל צורה אפשר להסתיר מידות, שטח או היקף, ולבחור אם היא נכללת בסה״כ.")}</li><li>${tt("ב„הגדרות\" בוחרים מטרי או רגל ואינץ׳. המידות נשמרות במדויק ורק התצוגה משתנה.")}</li></ul>`},
 {i:'₪',t:tt("הצעת מחיר ועוזר AI"),b:`<ul><li>${tt("„הצעת מחיר\": בוחרים עבודה ומחיר, והכמויות נלקחות מהסקיצה. מוסיפים הנחה ומע״מ ושולחים PDF ללקוח.")}</li><li>${tt("לצביעת קירות ממלאים גובה קירות, ומוסיפים דלתות וחלונות: גוררים אותם למקום, והשטח שלהם יורד מהקיר.")}</li><li>${tt("„עוזר AI\" משרטט לפי תיאור, הכתבה או צילום של סקיצה מהמחברת. צריך מפתח אישי, ויש גם בחינם.")}</li><li>${tt("יש צילום של תוכנית? ב„הוספת צורה\" בוחרים „שרטוט מעל תוכנית מצולמת\", מסמנים מידה אחת ומשרטטים מעליה.")}</li><li>${tt("לא צריך הכול? ב„הגדרות ותצוגה\" בוחרים מה להציג.")}</li></ul>`},
 {i:'📁',t:tt("שמירה והסקיצות שלי"),b:`<ul><li>${tt("הכול נשמר אוטומטית. כל הסקיצות נמצאות ב„הסקיצות שלי\".")}</li><li>${tt("משם פותחים, מחפשים, משכפלים ומוחקים. מה שנמחק מחכה 30 יום בפח. גיבוי וייבוא נמצאים בתפריט.")}</li><li>${tt("אפשר להתחבר לחשבון Google כדי לסנכרן בין מכשירים, ובאפליקציה למחשב לשמור אוטומטית לתיקייה.")}</li></ul>`},
 {i:'📤',t:tt("ייצוא ומסמכי פרויקט"),b:`<ul><li>${tt("כפתור ההורדה: תמונה, PDF, או קובץ סקיצה שאפשר לפתוח ולערוך שוב. אפשר לבחור אם התאריך יופיע בכותרת.")}</li><li>${tt("„מסמכי פרויקט\" (בחלון „הסקיצות שלי\"): סיכום ביקור עם לקוח, כתובת, טקסט, משימות, תמונות מהשטח וסקיצות, וטבלת שטחים אוטומטית. מייצאים ל-Word או PDF.")}</li></ul>`}
];}
function showTour(i=0){
  const st=tourSteps(),n=st.length,x=st[i],last=i===n-1;
  modal(`<h2>${x.t}<button class="ib" data-close aria-label="${esc(tt("סגירה"))}">${ic('x')}</button></h2><div class="tour"><div class="big">${x.i}</div>${x.b}</div>
    <div class="dots">${st.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}</div>
    <div class="btnrow" style="justify-content:space-between"><button class="chip" id="tourPrev" ${i?'':'disabled'}>${tt("הקודם")}</button><button class="primary" id="tourNext">${last?tt("מתחילים!"):tt("הבא")}</button></div>`);
  try{localStorage.setItem(TOUR_K,'1');}catch(e){}
  $('#tourPrev').onclick=()=>showTour(i-1);
  $('#tourNext').onclick=()=>last?closeModal():showTour(i+1);
}
function maybeTour(){ let seen=true; try{seen=!!localStorage.getItem(TOUR_K);}catch(e){} if(!seen&&!Object.keys(local.all()).length&&!doc) showTour(0); }

/* ---------- menu, settings, business details ---------- */
function showMore(){
  const rows=[['folder',tt("הסקיצות שלי"),showList],...(shows('docs')?[['file',tt("מסמכי פרויקט"),showProjects]]:[]),...(shows('v3d')?[['cube',tt("תצוגת תלת־ממד"),open3d]]:[]),['file',tt("שרטוט מעל תוכנית"),openPlan],null,
    ['gear',tt("הגדרות ותצוגה"),showSettings],['brief',tt("פרטי העסק ומחירון"),()=>showBiz()],...(cloud.configured()?[['sync',tt("חשבון וסנכרון"),showAcct]]:[]),null,
    ['dl',tt("גיבוי לקובץ"),async()=>backupOut((await store.list()).filter(x=>!x.example))],['file',tt("ייבוא מקובץ"),pickBackup],['monitor',IS_TAURI?tt("עדכונים"):tt("הורדת האפליקציה"),showDownloads],null,
    ['help',tt("מדריך למשתמש חדש"),()=>showTour(0)],['lock',tt("פרטיות"),showPrivacy],...(matchMedia('(pointer:fine)').matches?[['keyboard',tt("קיצורי מקלדת"),showKeys]]:[])];
  modal(`<h2>${tt("תפריט")}${xBtn()}</h2><div class="menu">${rows.map((x,i)=>x?`<button data-m="${i}">${ic(x[0])}<span>${x[1]}</span></button>`:'<hr>').join('')}</div>`);
  modalEl.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>rows[+b.dataset.m][2]());
}
function showPrivacy(){
  modal(`<h2>${tt("פרטיות: לאן התמונות הולכות")}${xBtn()}</h2><div class="priv"><p><b>${tt("לשרטוטי אין שרת, ולכן שום תמונה לא מגיעה למי שמפעיל אותה.")}</b></p><h3>${tt("תוכנית ברקע ותמונות במסמך")}</h3><p>${tt("נשמרות במכשיר הזה. אם מתחברים ל-Google, הן נשמרות גם בתיקייה מוסתרת ב-Drive שלך, שמבין האפליקציות רק שרטוטי ניגשת אליה.")}</p><h3>${tt("קובץ גיבוי ותיקיית שמירה אוטומטית")}</h3><p>${tt("כוללים גם את התמונות. מי שמקבל את הקובץ יכול לראות אותן.")}</p><h3>${tt("תמונות שמצרפים לעוזר ה-AI")}</h3><p>${tt("רק הן נשלחות, ישר מהמכשיר לשירות שבחרת: Google, ‏Anthropic או OpenAI. אם השירות נכשל ושמרת גם אחר, הן נשלחות גם אליו. איתן נשלחות השיחה והסקיצה הפתוחה, בלי שדות הלקוח והכתובת.")}</p><p>${tt("השירות שומר אותן לפי התנאים שלו. במסלול החינמי של Gemini, Google עשויה להשתמש בהן כדי לשפר את המוצרים שלה.")}</p><p>${tt("אם בחרת Ollama, הן נקראות במחשב שלך ולא נשלחות, אלא אם הוא נכשל ושמרת גם שירות אחר.")}</p><h3>${tt("מה יורד מהתמונה ומה נשאר")}</h3><p>${tt("נתוני המיקום והמצלמה שהטלפון מצרף לקובץ יורדים. מה שרואים בתמונה נשאר, אז כדאי שלא יופיעו בה אנשים, מסמכים או כתובת.")}</p><h3>${tt("מחיקה")}</h3><p>${tt("תוכנית שהוסרה נשמרת לפחות יום כדי שאפשר יהיה לבטל, ואז מנוקה מהמכשיר ומה-Drive בפתיחה או בסנכרון. קבצי גיבוי שכבר שמרת לא משתנים.")}</p></div>
    <div class="hint"><a href="https://joka-7.github.io/Sirtuti/privacy.html" target="_blank" rel="noopener" data-ext="1">${tt("למדיניות הפרטיות המלאה")}</a></div>`);
}
$('#moreBtn').onclick=showMore;
function pickBackup(){ const f=document.createElement('input'); f.type='file'; f.accept='.json,application/json'; f.id='bkFile'; f.hidden=true; f.onchange=()=>{ if(f.files[0]) backupIn(f.files[0]); f.remove(); }; $('#bkFile')?.remove(); document.body.append(f); f.click(); }
function showKeys(){
  const C=/mac/i.test(navigator.platform||'')?'⌘':'Ctrl';
  modal(`<h2>${tt("קיצורי מקלדת")}${xBtn()}</h2><table><tbody>${[['N',tt("הוספת צורה")],['D',tt("שרטוט ידני")],[C+' + Z',tt("ביטול")],[C+' + Y',tt("שחזור")],[C+' + C / V',tt("העתקה והדבקה, גם בין סקיצות")],[C+' + D',tt("שכפול")],[C+' + A',tt("בחירת הכול")],['Shift',tt("לחיצה או גרירה: בחירת כמה צורות")],['Delete',tt("מחיקת הצורה")],['← ↑ → ↓',tt("הזזה (עם Shift: צעד גדול)")],['+ / − / 0',tt("הגדלה, הקטנה, התאמה למסך")],['Esc',tt("סגירה")],['?',tt("המסך הזה")]].map(([k,t])=>`<tr><td><kbd dir="ltr">${k}</kbd></td><td>${t}</td></tr>`).join('')}</tbody></table>`);
}
function showSettings(){
  const seg=(attr,cur,opts)=>`<div class="tabs">${opts.map(([v,l])=>`<button data-${attr}="${v}" class="${cur===v?'on':''}" aria-pressed="${cur===v}">${l}</button>`).join('')}</div>`;
  modal(`<h2>${tt('הגדרות ותצוגה')}${xBtn()}</h2>
    <div class="setg"><b>${tt('מה להציג')}</b><div class="toggles">${FEATURES.map(([k,l])=>`<label class="tg"><input type="checkbox" data-show="${k}" ${shows(k)?'checked':''}>${l}</label>`).join('')}</div>
      <div class="hint">${tt('הבחירה נשמרת במכשיר הזה בלבד, אז בטלפון ובמחשב אפשר לראות דברים שונים. מה שמוסתר לא נמחק.')}</div></div>
    <div class="setg"><b>${tt('גודל המספרים בשרטוט')}</b>${seg('labels',prefs.labels,[['s',tt('קטן')],['m',tt('רגיל')],['l',tt('גדול')]])}</div>
    <div class="setg"><b>${tt('צבעים')}</b>${seg('theme',prefs.theme,[['auto',tt('לפי המכשיר')],['light',tt('בהיר')],['dark',tt('כהה')]])}</div>
    <div class="setg"><b>${tt('שפה')}</b><div class="tabs">
      <button data-lang="he" class="${LANG==='he'?'on':''}" lang="he">עברית</button><button data-lang="en" class="${LANG==='en'?'on':''}" lang="en">English</button><button data-lang="fr" class="${LANG==='fr'?'on':''}" lang="fr">Français</button></div></div>
    <div class="setg"><b>${tt('יחידות מידה')}</b><div class="tabs">
      <button data-units="m" class="${!IMP?'on':''}">${tt('מטרי')}<small>${tt('מ׳')} · ${tt('מ״ר')}</small></button>
      <button data-units="ft" class="${IMP?'on':''}">${tt('אמריקאי')}<small>ft · in · ft²</small></button></div>
      <div class="hint">${tt('המידות נשמרות תמיד במדויק, ושינוי היחידות משנה רק את התצוגה וההזנה. ביחידות אמריקאיות מקלידים למשל 12\' 6" או 12.5.')}</div></div>`);
  modalEl.querySelectorAll('[data-show]').forEach(b=>b.onchange=()=>{ prefs.hide=prefs.hide.filter(k=>k!==b.dataset.show); if(!b.checked) prefs.hide.push(b.dataset.show); savePrefs(); applyPrefs(); if(!shows('ai')&&!$('#ai').hidden) closeAI(); openPanel(); render(); });
  modalEl.querySelectorAll('.tabs [data-labels],.tabs [data-theme]').forEach(b=>b.onclick=()=>{ const k=b.dataset.labels?'labels':'theme'; prefs[k]=b.dataset[k]; savePrefs(); applyPrefs(); render(); b.parentNode.querySelectorAll('button').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b);}); });
  const apply=async(k,v)=>{ try{localStorage.setItem(k,v);}catch(e){} await flushSketch(); if(doc&&docSaveT) await saveDocNow(); location.reload(); };
  modalEl.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{ if(b.dataset.lang!==LANG) apply('sirtuti.lang',b.dataset.lang); });
  modalEl.querySelectorAll('[data-units]').forEach(b=>b.onclick=()=>{ if(b.dataset.units!==UNITS) apply('sirtuti.units',b.dataset.units); });
}
function showBiz(back){
  const F=[['name',tt("שם העסק")],['taxid',tt("ח.פ / ע.מ")],['phone',tt("טלפון")],['email',tt("אימייל")]];
  modal(`<h2>${tt("פרטי העסק ומחירון")}${xBtn()}</h2><div class="hint" style="margin-bottom:10px">${tt("מופיעים בראש הצעת המחיר. אם מחוברים ל-Google, הם מסתנכרנים בין המכשירים שלך.")}</div>
    <div class="form">${F.map(([k,l])=>`<label>${l}<input class="f" data-bz="${k}" value="${esc(biz[k])}"></label>`).join('')}
      <label>${tt("מטבע")}<select class="f" data-bz="cur">${Object.keys(CURRENCIES).map(c=>`<option value="${c}" ${c===biz.cur?'selected':''}>${CURRENCIES[c]} ${c}</option>`).join('')}</select></label>
      <label>${tt("מע״מ %")}<input class="f" data-bz="vat" dir="ltr" inputmode="decimal" value="${biz.vat}"></label>
      <label class="wide">${tt("טקסט קבוע בתחתית ההצעה")}<textarea class="f" data-bz="footer" rows="2">${esc(biz.footer)}</textarea></label></div>
    <div class="picksec">${tt("המחירון שלי")}</div>${biz.catalog.length?`<table><tbody>${biz.catalog.map(c=>`<tr><td>${esc(c.name)}</td><td>${BASIS[c.basis]()}</td><td class="n">${money(rateToDisplay(c.rate,c.basis,IMP),biz.cur)}</td><td class="n"><button class="ib" data-cdel="${esc(c.id)}" aria-label="${esc(tt("מחיקה"))}">${ic('trash')}</button></td></tr>`).join('')}</tbody></table>`:`<div class="hint">${tt("פריטים שמתמחרים בהצעת מחיר נשמרים כאן לבד, כדי שלא תצטרך להקליד אותם שוב.")}</div>`}
    <div class="btnrow"><button class="primary" id="bzOk">${back?tt("חזרה להצעה"):tt("סיום")}</button></div>`);
  modalEl.querySelectorAll('[data-bz]').forEach(f=>f.onchange=()=>{ const k=f.dataset.bz; biz[k]=k==='vat'?Math.min(100,Math.max(0,num(f.value)||0)):f.value; saveBiz(); });
  modalEl.querySelectorAll('[data-cdel]').forEach(b=>b.onclick=()=>{ biz.catalog=biz.catalog.filter(c=>c.id!==b.dataset.cdel); saveBiz(); showBiz(back); });
  $('#bzOk').onclick=()=>back?back():closeModal();
}
// Undo and redo sit in the header on a wide screen and float over the board on a phone, where the header is short.
const wideMq=matchMedia('(min-width:900px)');
function placeHist(){ const h=$('#hist'); if(wideMq.matches) $('.top .icons').prepend(h); else $('#histFloat').append(h); }
wideMq.addEventListener('change',placeHist); placeHist();

/* ---------- offline copy ---------- */
// All files of a version are cached together (sw.js). A newer version waits until the user agrees, so the page never mixes two versions.
async function swSetup(){
  if(!('serviceWorker' in navigator)||!location.protocol.startsWith('http')||IS_TAURI) return;
  const had=!!navigator.serviceWorker.controller; let going=false;
  try{
    const reg=await navigator.serviceWorker.register('sw.js');
    const offer=w=>toast(tt("יש גרסה חדשה"),{label:tt("רענון"),run:()=>{ flushNow(); going=true; w.postMessage('activate'); }});
    navigator.serviceWorker.addEventListener('controllerchange',()=>{ if(going) location.reload(); });
    if(reg.waiting&&had) offer(reg.waiting);
    reg.addEventListener('updatefound',()=>{ const w=reg.installing; if(w) w.addEventListener('statechange',()=>{ if(w.state==='installed'&&navigator.serviceWorker.controller) offer(w); }); });
  }catch(e){}
}

/* ---------- boot ---------- */
openSketch(sampleSketch());
$('#acctBtn').onclick=()=>{ if(owner.get()&&!cloud.user&&cloud.d) cloud.signIn(); else showAcct(); };
if(IS_TAURI) window.addEventListener('focus',async()=>{
  if(!folder.on()||saveT||saving) return;
  try{ await folder.pull(); const cur=local.all()[sk.id];
    if(cur&&(cur.updated||0)>(sk.updated||0)&&undoS.length===0) openSketch(clone(cur)); }catch(e){}
});
store.initClaude().then(async()=>{
  const all=await store.list(),list=all.filter(x=>!isProj(x));
  if(list.length&&sk.example&&undoS.length===0) openSketch(clone(list[0]));
  else if(!sk.example) setStatus(savedText());
  const v=getView(),pv=v&&all.find(x=>x.id===v&&isProj(x)); if(pv) openDoc(pv);
  cloud.init();
  Object.values(local.all()).filter(x=>isExpiredTrash(x)).forEach(x=>store.remove(x.id));
  if(!owner.get()) photos.tidy().catch(()=>{});   // with an account it runs after a sync, when documents of other devices are known
  maybeTour(); swSetup();
  setTimeout(checkUpdate,2500);
});
