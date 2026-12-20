/* ===== UTILIDADES ===== */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];

/* ===== INTERNACIONALIZACIÓN (10 IDIOMAS, CARGA DIFERIDA) ===== */
const LANGS=[
 ["es","ES","Español"],
 ["en","EN","English"],
 ["fr","FR","Français"],
 ["pt","PT","Português"],
 ["it","IT","Italiano"],
 ["de","DE","Deutsch"],
 ["ru","RU","Русский"],
 ["zh","ZH","中文"],
 ["ko","KO","한국어"],
 ["ja","JA","日本語"]
];
const LANG_CODES=new Set(LANGS.map(l=>l[0]));
const I18N_CACHE={};
let currentLang="es",I18N=null;
const tr=str=>(I18N&&I18N.s&&Object.prototype.hasOwnProperty.call(I18N.s,str))?I18N.s[str]:str;
const trFmt=(str,vars={})=>tr(str).replace(/\{(\w+)\}/g,(_,k)=>vars[k]??"");
const i18nHooks=[];
const onLang=fn=>{i18nHooks.push(fn)};

/* Snapshot y traducción del DOM estático (0 ms de sobrecarga en idioma por defecto 'es') */
let domSnap=null;
const SKIP_SEL="#hoy,#gestos,#cal,#cal-detail,#cal-milestones,#kd-list,#mapaGrid,#chips,[data-list],#mes,#affirm-date,#affirm-quote,#cal-prog-count,script,style,svg,noscript";
const TRANS_ATTRS=["placeholder","data-ok","data-title","data-prompt","aria-label","title"];
const captureStaticDOM=()=>{
 if(domSnap)return domSnap;
 const metaDesc=$('meta[name="description"]');
 const snap={
  title:document.title,
  desc:metaDesc?metaDesc.getAttribute("content"):"",
  texts:[],
  attrs:[],
  dow:$$(".cal-dow span").map(el=>({el,s:el.getAttribute("data-short")||"",m:el.getAttribute("data-med")||""}))
 };
 const roots=[$("#preloader"),$("main")].filter(Boolean);
 roots.forEach(root=>{
  const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null);
  let node;
  while((node=tw.nextNode())){
   const p=node.parentElement;
   if(!p||p.closest(SKIP_SEL))continue;
   const raw=node.nodeValue;
   const clean=raw.replace(/\s+/g," ").trim();
   if(!clean||!/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(clean))continue;
   const lead=raw.match(/^\s*/)[0],trail=raw.match(/\s*$/)[0];
   snap.texts.push({node,raw,clean,lead,trail});
  }
  root.querySelectorAll("*").forEach(el=>{
   if(el.closest(SKIP_SEL)||el.closest(".cal-dow"))return;
   TRANS_ATTRS.forEach(a=>{
    if(!el.hasAttribute(a))return;
    const v=el.getAttribute(a);
    if(v&&v.trim())snap.attrs.push({el,a,v:v.trim()});
   });
  });
 });
 domSnap=snap;
 return snap;
};
const translateStaticDOM=()=>{
 if(currentLang==="es"&&!domSnap)return;
 const snap=captureStaticDOM();
 const metaDesc=$('meta[name="description"]');
 if(currentLang==="es"){
  document.title=snap.title;
  if(metaDesc&&snap.desc)metaDesc.setAttribute("content",snap.desc);
  snap.texts.forEach(t=>{t.node.nodeValue=t.raw});
  snap.attrs.forEach(x=>{x.el.setAttribute(x.a,x.v)});
  snap.dow.forEach(d=>{d.el.setAttribute("data-short",d.s);d.el.setAttribute("data-med",d.m)});
  return;
 }
 document.title=tr(snap.title);
 if(metaDesc&&snap.desc)metaDesc.setAttribute("content",tr(snap.desc));
 snap.texts.forEach(t=>{
  const mapped=tr(t.clean);
  t.node.nodeValue=mapped!==t.clean?(t.lead+mapped+t.trail):t.raw;
 });
 snap.attrs.forEach(x=>{
  const mapped=tr(x.v);
  x.el.setAttribute(x.a,mapped);
 });
 if(I18N&&I18N.dow){
  snap.dow.forEach((d,i)=>{
   if(I18N.dow.short&&I18N.dow.short[i])d.el.setAttribute("data-short",I18N.dow.short[i]);
   if(I18N.dow.med&&I18N.dow.med[i])d.el.setAttribute("data-med",I18N.dow.med[i]);
  });
 }
};

/* ===== PRELOADER (solo al iniciar) ===== */
(()=>{
 const pl=$("#preloader");
 if(!pl)return;
 const root=document.documentElement;
 if(root.classList.contains("pl-skip")){pl.remove();return}
 const reduced=matchMedia("(prefers-reduced-motion:reduce)").matches;
 const MIN_MS=reduced?150:650,MAX_MS=1800,start=performance.now();
 const logo=$(".pl-logo",pl);
 let imgReady=!logo||logo.complete;
 let done=false;
 const finish=()=>{
  if(done)return;
  done=true;
  try{sessionStorage.setItem("ritualogy-intro","1")}catch{}
  pl.classList.add("is-leaving");
  root.classList.remove("pl-active");
  root.classList.add("pl-reveal");
  let removed=false;
  const cleanup=()=>{if(removed)return;removed=true;pl.remove()};
  pl.addEventListener("transitionend",e=>{if(e.target===pl&&e.propertyName==="opacity")cleanup()});
  setTimeout(cleanup,reduced?120:850);
  setTimeout(()=>root.classList.remove("pl-reveal"),1100);
 };
 const tryFinish=()=>{
  if(!imgReady)return;
  const wait=Math.max(0,MIN_MS-(performance.now()-start));
  setTimeout(finish,wait);
 };
 if(logo&&!imgReady){
  const onImg=()=>{imgReady=true;tryFinish()};
  logo.addEventListener("load",onImg,{once:true});
  logo.addEventListener("error",onImg,{once:true});
 }
 tryFinish();
 setTimeout(finish,MAX_MS);
})();

/* ===== DATOS EDITABLES ===== */
const WHATSAPP_NUM="573000000000"; // CAMBIAR por el número oficial de WhatsApp (código país + número, sin + ni espacios)
const WHATSAPP_MSG="Hola Ritualogy, quiero asesoría para mi ritual.";
const NAV=[["El universo ritualogy","index.html"],["Rituales de belleza","rituales.html"],["Nuestros universos","universos.html"],["Calendario lunar","calendario-lunar.html"],["La ciencia del ritual","ciencia-del-ritual.html"],["Nuestra esencia","esencia.html"],["Moon Club","moon-club.html"],["The Ritual Journal","journal.html"]];
const SUB={"moon-club.html":"Aliados y distribuidores","journal.html":"Diario de luna"};
const DATA={
 lineas:[ // CAMBIAR los valores de precio (COP) por los precios oficiales
  {n:"Elixir lunar",l:"Luna Nueva · Renovación",t:"Cada ciclo comienza de nuevo. Convierte el cuidado de tu cabello en un ritual de conexión.",p:.08,precio:89000},
  {n:"Honeymoon",l:"Luna de miel · Amor propio",t:"Una luna de miel contigo misma. Suavidad y un toque de lujo cotidiano.",p:.35,precio:95000},
  {n:"Oracle Moon",l:"Luna de Revelación · El brillo",t:"El brillo que siempre fue tuyo.",p:.5,precio:110000},
  {n:"Baño de luna",l:"Luna de medianoche · Ritual nocturno",t:"Mientras descansas, tu ritual continúa. Despierta con mejor cabello.",p:.9,precio:98000},
  {n:"BioFortify",l:"Luna Interior · Desde adentro",t:"Elixir diario de belleza integral. Ciencia y alma en armonía.",p:.62,precio:125000}],
 universos:[
  {n:"Beauty of Joseon",l:"Sabiduría ancestral coreana + innovación (Hanbang)",t:"Ingredientes tradicionales, formulaciones de hoy.",p:.25,precio:92000},
  {n:"UIQ",l:"Microbioma y barrera cutánea",t:"Cuida tu barrera cutánea con la ciencia del microbioma.",p:.75,precio:105000}],
 kits:[
  {n:"Oracle Moon Ritual",l:"Kit",t:"El brillo de Oracle Moon, reunido en un solo ritual.",p:.5,precio:195000},
  {n:"Moon Night Ritual",l:"Kit",t:"Tu ritual nocturno completo.",p:.9,precio:185000},
  {n:"Glow Ritual Kit",l:"Kit",t:"Cuida tu cabello desde la raíz.",p:.3,precio:175000},
  {n:"Inner Glow Experience",l:"Kit",t:"Belleza que se cultiva desde adentro.",p:.62,precio:210000}],
 guias:[
  {n:"Calendario del mes",l:"Calendario lunar capilar",t:"Planifica tus rituales de cabello al ritmo de la luna.",p:.1,href:"calendario-lunar.html#calendario"},
  {n:"Ritual de 21 días",l:"Guía de brillo interno",t:"Veintiún días de hábitos de belleza interior.",p:.4},
  {n:"Ritmo y alma",l:"Guía de ritmo circadiano",t:"Comprende tus ritmos biológicos y organiza tu día con intención.",p:.7},
  {n:"Agüitas lunares",l:"Recetario",t:"Infusiones inspiradas en las fases de la luna.",p:.55}],
 articulos:[
  ["Cómo hacer tu primer ritual capilar en casa","Cabello consciente",0.1,"Un primer ritual no necesita muchos pasos: un momento tranquilo, tu línea elegida y la intención de pausar."],
  ["Baño de Luna: cómo convertir la noche en tu ritual","Rituales de autocuidado",0.9,"La noche también puede ser un ritual: bajar el ritmo y dedicarte unos minutos."],
  ["Qué es un tratamiento capilar de inspiración K-Beauty","Belleza coreana",0.3,"Una mirada a los tratamientos capilares inspirados en la tradición coreana del cuidado profundo."],
  ["Skincare coreano: qué es Hanbang y qué es el microbioma","Belleza coreana",0.6,"Hanbang es la tradición coreana de ingredientes botánicos; el microbioma, los microorganismos de la piel."],
  ["Ritmo circadiano y belleza","Belleza desde adentro",0.45,"Tus ritmos biológicos organizan el día, y también tu forma de cuidarte."],
  ["Cinco agüitas lunares para acompañar tu ritual","Lunas y ciclos",0.75,"Infusiones inspiradas en las fases de la luna para acompañar tu momento de pausa."]]
};

/* ===== LUNA: FASE REAL + DIBUJO SVG ===== */
const fase=ms=>{const j=ms/864e5+2440587.5;return(((j-2451550.1)/29.530588853)%1+1)%1};
function luna(p,r=48){const k=Math.cos(p*2*Math.PI),w=p<.5,rx=Math.abs(k)*r,s=w?(k>0?0:1):(k<0?0:1);
 return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${r}" fill="#3f1717" opacity=".88"/><path d="M50 ${50-r}A${r} ${r} 0 0 ${w?1:0} 50 ${50+r}A${rx} ${r} 0 0 ${s} 50 ${50-r}Z" fill="#DDC899"/></svg>`}
const NOMBRES=["Luna nueva","Luna creciente","Cuarto creciente","Gibosa creciente","Luna llena","Gibosa menguante","Cuarto menguante","Luna menguante"];
const GESTOS=["Abrir","Abrir","Nutrir","Nutrir","Brillar","Sellar","Soltar","Soltar"];
const LINEA=[0,0,1,1,2,4,3,3];
const idx=p=>Math.round(p*8)%8;

/* ===== ENCABEZADO Y PIE COMUNES ===== */
const actual=location.pathname.split("/").pop()||"index.html";
const hd=$("#hd");
hd.className="hd";
hd.innerHTML=`<div class="hd-in">
 <a class="brand" href="index.html" aria-label="Ritualogy, inicio"><img src="assets/LOGOS Y MARCA/logomenu.webp" alt="Ritualogy · Conecta con tu alma" width="260" height="87" decoding="async"></a>
 <nav id="nav" aria-label="Principal">
  <div class="nav-head">
   <div class="nav-brand">
    <img src="assets/LOGOS Y MARCA/logomenu.webp" alt="Ritualogy" width="260" height="87" loading="lazy" decoding="async">
    <span id="nav-head-lbl">Menú principal</span>
   </div>
   <button class="nav-close" type="button" aria-label="Cerrar menú">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
   </button>
  </div>
  <ul id="nav-list"></ul>
  <div class="nav-foot">
   <button class="btn nav-cta" type="button" data-analisis id="nav-cta">Hacer mi análisis capilar</button>
   <div class="nav-meta"><span id="nav-meta-tag">Conecta con tu alma</span><a href="mailto:hola@ritualogy.com">hola@ritualogy.com</a></div>
  </div>
 </nav>
 <div class="hd-act">
  <div class="lang-wrap">
   <button class="ic-btn" id="btn-lang" type="button" aria-label="Cambiar idioma" title="Idioma" aria-haspopup="menu" aria-expanded="false" aria-controls="lang-menu">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>
   </button>
   <div class="lang-menu" id="lang-menu" role="menu" aria-label="Seleccionar idioma" hidden>
    ${LANGS.map(([c,abbr,lbl],i)=>`<button type="button" role="menuitemradio" data-lang="${c}" aria-checked="${i===0?"true":"false"}"><span>${abbr}</span>${lbl}</button>`).join("")}
   </div>
  </div>
  <button class="ic-btn" id="btn-theme" type="button" aria-label="Cambiar a modo oscuro" title="Modo oscuro / día">
   <svg class="ic-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>
   <svg class="ic-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>
  </button>
  <button class="ic-btn" id="btn-auth" type="button" aria-label="Acceder o registrarse" title="Acceder o registrarse">
   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>
  </button>
  <button class="ic-btn" id="btn-cart" type="button" aria-label="Carrito de compras" title="Carrito de compras">
   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>
   <span class="cart-badge" id="cart-count" hidden>0</span>
  </button>
  <button class="menu" type="button" aria-expanded="false" aria-controls="nav" aria-label="Abrir menú"><span></span><span></span><span></span></button>
 </div></div><div class="nav-backdrop" id="nav-backdrop" aria-hidden="true"></div>`;

const menuBtn=$(".menu",hd),navEl=$("#nav",hd),navClose=$(".nav-close",navEl),navBackdrop=$("#nav-backdrop",hd);
const renderHeader=()=>{
 const navUl=$("#nav-list",hd);
 navUl.innerHTML=NAV.map(([t,h],i)=>{
  const label=tr(t),sub=SUB[h]?tr(SUB[h]):"";
  return `<li><a href="${h}"${h===actual?' aria-current="page"':""}${sub?` data-sub="${sub}" title="${sub}"`:""}><span class="nav-num" aria-hidden="true">${String(i+1).padStart(2,"0")}</span><span class="nav-lbl"><span class="nav-title">${label}</span>${sub?`<small class="nav-sub">${sub}</small>`:""}</span><svg class="nav-arr" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></a></li>`;
 }).join("");
 $(".brand",hd).setAttribute("aria-label",tr("Ritualogy, inicio"));
 navEl.setAttribute("aria-label",tr("Principal"));
 $("#nav-head-lbl",hd).textContent=tr("Menú principal");
 navClose.setAttribute("aria-label",tr("Cerrar menú"));
 $("#nav-cta",hd).textContent=tr("Hacer mi análisis capilar");
 $("#nav-meta-tag",hd).textContent=tr("Conecta con tu alma");
 const langInfo=LANGS.find(l=>l[0]===currentLang)||LANGS[0];
 $("#btn-lang",hd).setAttribute("aria-label",tr("Cambiar idioma"));
 $("#btn-lang",hd).title=`${tr("Idioma")}: ${langInfo[2]}`;
 $("#lang-menu",hd).setAttribute("aria-label",tr("Seleccionar idioma"));
 const isDark=document.documentElement.dataset.theme==="dark";
 $("#btn-theme",hd).setAttribute("aria-label",tr(isDark?"Cambiar a modo día":"Cambiar a modo oscuro"));
 $("#btn-theme",hd).title=tr("Modo oscuro / día");
 $("#btn-auth",hd).setAttribute("aria-label",tr("Acceder o registrarse"));
 $("#btn-auth",hd).title=tr("Acceder o registrarse");
 $("#btn-cart",hd).setAttribute("aria-label",tr("Carrito de compras"));
 $("#btn-cart",hd).title=tr("Carrito de compras");
 menuBtn.setAttribute("aria-label",tr(navEl.classList.contains("open")?"Cerrar menú":"Abrir menú"));
};
renderHeader();
onLang(renderHeader);

const setMenu=open=>{
 if(open)setLangMenu(false);
 navEl.classList.toggle("open",open);
 hd.classList.toggle("menu-open",open);
 document.documentElement.classList.toggle("nav-locked",open);
 menuBtn.setAttribute("aria-expanded",String(open));
 menuBtn.setAttribute("aria-label",tr(open?"Cerrar menú":"Abrir menú"));
};
menuBtn.onclick=()=>setMenu(!navEl.classList.contains("open"));
if(navClose)navClose.onclick=()=>setMenu(false);
if(navBackdrop)navBackdrop.onclick=()=>setMenu(false);
navEl.addEventListener("click",e=>{if(e.target.closest("a,[data-analisis]"))setMenu(false)});
matchMedia("(min-width:1201px)").addEventListener("change",e=>{if(e.matches)setMenu(false)});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&navEl.classList.contains("open"))setMenu(false)});
let scrollRaf=0;
const syncScroll=()=>{
 scrollRaf=0;
 if(document.documentElement.classList.contains("modal-open"))return;
 const y=window.scrollY;
 hd.classList.toggle("scrolled",y>24);
 if(window._topBtn)window._topBtn.classList.toggle("show",y>240);
};
const queueScroll=()=>{if(!scrollRaf)scrollRaf=requestAnimationFrame(syncScroll)};
queueScroll();
window.addEventListener("scroll",queueScroll,{passive:true});

/* ===== MODO OSCURO / DÍA ===== */
const themeBtn=$("#btn-theme",hd);
const applyTheme=dark=>{document.documentElement.dataset.theme=dark?"dark":"light";themeBtn.setAttribute("aria-label",tr(dark?"Cambiar a modo día":"Cambiar a modo oscuro"));themeBtn.setAttribute("aria-pressed",String(dark));try{localStorage.setItem("ritualogy-theme",dark?"dark":"light")}catch{}};
{let saved="";try{saved=localStorage.getItem("ritualogy-theme")||""}catch{}applyTheme(saved==="dark")}
themeBtn.onclick=()=>applyTheme(document.documentElement.dataset.theme!=="dark");

/* ===== IDIOMA ===== */
const langWrap=$(".lang-wrap",hd),langBtn=$("#btn-lang",hd),langMenu=$("#lang-menu",hd);
const setLangMenu=open=>{langMenu.hidden=!open;langBtn.setAttribute("aria-expanded",String(open))};
let langReqId=0;
const applyLang=async code=>{
 const lang=LANG_CODES.has(code)?code:"es";
 const reqId=++langReqId;
 let dict=null;
 if(lang!=="es"){
  if(I18N_CACHE[lang]){
   dict=I18N_CACHE[lang];
  }else{
   try{
    const res=await fetch(`js/i18n/${lang}.json?v=3`);
    if(!res.ok)throw new Error(res.status);
    dict=await res.json();
    I18N_CACHE[lang]=dict;
   }catch{
    return;
   }
  }
 }
 if(reqId!==langReqId)return;
 currentLang=lang;
 I18N=dict;
 document.documentElement.lang=lang;
 $$("[data-lang]",langMenu).forEach(b=>b.setAttribute("aria-checked",String(b.dataset.lang===lang)));
 try{localStorage.setItem("ritualogy-lang",lang)}catch{}
 translateStaticDOM();
 i18nHooks.forEach(fn=>{try{fn()}catch{}});
};
langBtn.onclick=e=>{e.stopPropagation();setLangMenu(langMenu.hidden)};
langMenu.onclick=e=>{const b=e.target.closest("[data-lang]");if(!b)return;setLangMenu(false);applyLang(b.dataset.lang)};
document.addEventListener("click",e=>{if(!langMenu.hidden&&!langWrap.contains(e.target))setLangMenu(false)});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!langMenu.hidden)setLangMenu(false)});

const ftEl=$("#ft");
ftEl.className="ft";
const renderFooter=()=>{
 ftEl.innerHTML=`<div class="wrap"><div class="cols">
  <div><h3>${tr("Conecta con tu alma. Vuelve a ti.")}</h3><p>${tr("Un universo de belleza consciente inspirado en la luna y en la tradición K-beauty.")}</p></div>
  <div><h3>${tr("Explora")}</h3><ul><li><a href="rituales.html">${tr("Rituales de Belleza")}</a></li><li><a href="universos.html">${tr("Nuestros Universos")}</a></li><li><a href="calendario-lunar.html">${tr("Calendario Lunar")}</a></li><li><a href="moon-club.html">${tr("Moon Club")}</a></li></ul></div>
  <div><h3>${tr("Carta de Luna")}</h3><p>${tr("Recibe la luna del mes, rituales y novedades.")}</p><form data-ok="${tr("Gracias. Tu primera Carta de Luna va en camino.")}"><input type="email" required placeholder="${tr("Tu correo")}" aria-label="${tr("Correo")}"><button class="btn oro">${tr("Unirme a la Carta de Luna")}</button></form></div></div>
  <p class="mini"><a href="index.html#lovers">Ritualogy Lovers</a> · <a href="mailto:hola@ritualogy.com">${tr("Contacto")}</a> · <a href="#">${tr("Redes")}</a><br>© ${new Date().getFullYear()} Ritualogy. ${tr("Orientación cosmética personalizada; no es un diagnóstico médico.")}</p></div>`;
};
renderFooter();
onLang(renderFooter);

/* ===== TARJETAS DESDE DATOS ===== */
const renderLists=()=>{
 $$("[data-list]").forEach(el=>{
  const k=el.dataset.list;
  if(el._btn===undefined)el._btn=el.dataset.btn||"";
  if(el._cart===undefined)el._cart=el.dataset.cart||"";
  const btn=el._btn?tr(el._btn):"",cartBtn=el._cart?tr(el._cart):"";
  if(k==="articulos"){
   el.innerHTML=DATA.articulos.map(([t,c,p,i])=>`<article class="art" data-cat="${c}">${luna(p)}<div><small>${tr(c)}</small><h3>${tr(t)}</h3><details><summary>${tr("Leer adelanto")}</summary><p>${tr(i)}</p></details></div></article>`).join("");
   return;
  }
  const items=k.split(",").flatMap(key=>DATA[key.trim()]||[]);
  el.innerHTML=items.map(o=>{
   const acts=(btn||cartBtn)?`<div class="card-act">${btn?`<a class="btn" href="${o.href||"#"}">${btn}</a>`:""}${cartBtn?`<button class="btn oro" type="button" data-add-cart="${o.n}">${cartBtn}</button>`:""}</div>`:"";
   return `<article class="card"><div class="orb">${luna(o.p)}</div><h3>${tr(o.n)}</h3><span class="l">${tr(o.l)}</span><p>${tr(o.t)}</p>${acts}</article>`;
  }).join("");
 });
};
renderLists();
onLang(renderLists);

/* ===== LUNA DE HOY (bloque) ===== */
const hoy=fase(Date.now()),ih=idx(hoy);
const renderHoy=()=>{
 if($("#hoy"))$("#hoy").innerHTML=`${luna(hoy)}<div><h3>${tr(NOMBRES[ih])}</h3><p>${tr("Gesto de hoy:")} <strong>${tr(GESTOS[ih])}</strong>. ${tr("Ritual sugerido:")} ${tr(DATA.lineas[LINEA[ih]].n)}.</p><a class="btn" href="calendario-lunar.html">${tr("Ver el calendario del mes")}</a></div>`;
};
renderHoy();
onLang(renderHoy);

/* ===== CALENDARIO MENSUAL (DISEÑO EDITORIAL + INTERACTIVIDAD) ===== */
if($("#cal")){
 const CAL_ICO={
  leaf:`<svg class="day-ico" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 23V12"/><path d="M14 17c-5 0-8-4-8-9 5 0 8 3 8 9Z"/><path d="M14 14c5 0 8-4 8-9-5 0-8 3-8 9Z"/></svg>`,
  spark:`<svg class="day-ico" viewBox="0 0 28 28" fill="currentColor" aria-hidden="true"><path d="M13 4l1.7 6.3L21 12l-6.3 1.7L13 20l-1.7-6.3L5 12l6.3-1.7L13 4Z"/><path d="M21 16l.8 2.7 2.7.8-2.7.8-.8 2.7-.8-2.7-2.7-.8 2.7-.8.8-2.7Z" opacity=".8"/><circle cx="7.5" cy="19.5" r="1.2" opacity=".7"/></svg>`,
  comb:`<svg class="day-ico" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" aria-hidden="true"><path d="M4 13c5-3 15-3 20 0"/><path d="M6 13v6M9 12.2v6.8M12 11.8v7.2M15 11.8v7.2M18 12.2v6.8M21 13v6"/></svg>`,
  drop:`<svg class="day-ico" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4c4.5 6 7 9.6 7 13a7 7 0 1 1-14 0c0-3.4 2.5-7 7-13Z"/><path d="M11 17.5a3.2 3.2 0 0 0 3 2.5" opacity=".7"/></svg>`,
  scissors:`<svg class="day-ico" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9.5" cy="20" r="3"/><circle cx="18.5" cy="20" r="3"/><path d="M11.5 17.8 18 6M16.5 17.8 10 6"/></svg>`,
  care:`<svg class="day-ico" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 22c-6-4.2-9-7.4-9-11.2A4.8 4.8 0 0 1 14 8a4.8 4.8 0 0 1 9 2.8C23 14.6 20 17.8 14 22Z"/><path d="M14 11v5M11.5 13.5h5" opacity=".75"/></svg>`,
  crescent:`<svg class="day-ico" viewBox="0 0 28 28" fill="currentColor" aria-hidden="true"><path d="M16.5 5.5a8.5 8.5 0 1 0 0 17 6.8 6.8 0 0 1 0-17Z"/></svg>`,
  newMoon:`<svg class="day-ico" viewBox="0 0 36 28" aria-hidden="true"><circle cx="18" cy="14" r="9" fill="#170f0a" stroke="#d8a855" stroke-width="1.2"/><circle cx="18" cy="14" r="10.8" fill="none" stroke="rgba(241,200,116,.35)" stroke-width="1"/><path d="M5 7l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Zm26 11l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6.6-1.6Z" fill="#f1c874"/></svg>`,
  fullMoon:`<svg class="day-ico" viewBox="0 0 36 28" aria-hidden="true"><defs><radialGradient id="fmG" cx="38%" cy="34%" r="65%"><stop offset="0" stop-color="#fff8dc"/><stop offset=".5" stop-color="#f2c46d"/><stop offset="1" stop-color="#b87324"/></radialGradient></defs><circle cx="18" cy="14" r="9.5" fill="url(#fmG)"/><path d="M5 8l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Zm26 0l.6 1.8 1.8.6-1.8.6-.6 1.8-.6-1.8-1.8-.6 1.8-.6.6-1.8Z" fill="#f7d68d"/></svg>`
 };
 const RITUAL_DIAS=[
  ["leaf","Hidratación profunda","Ideal para nutrir y suavizar tu cabello."],
  ["spark","Brillo y vitalidad","Potencia el brillo natural."],
  ["comb","Peinado consciente","Dale forma y movimiento natural."],
  ["drop","Hidratación intensiva","Recupera la humedad y la elasticidad."],
  ["spark","Brillo natural","Tu cabello luce más radiante."],
  ["leaf","Fuerza capilar","Refuerza la fibra desde la raíz."],
  ["drop","Nutrición profunda","Aporta vitaminas y minerales."],
  ["leaf","Cuidado del cuero cabelludo","Equilibra y revitaliza."],
  ["spark","Brillo renovado","Cabello más suave y luminoso."],
  ["scissors","Corte y mantenimiento","Define tu estilo y elimina puntas abiertas."],
  ["drop","Limpieza profunda","Elimina impurezas y residuos."],
  ["leaf","Tratamiento reparador","Fortalece el cabello dañado."],
  ["spark","Brillo y suavidad","Recupera la vitalidad del cabello."],
  ["drop","Nutrición consciente","Aporta energía y resistencia."],
  ["leaf","Fortaleza y crecimiento","Estimula el crecimiento saludable."],
  ["drop","Hidratación prolongada","Mantén la humedad por más tiempo."],
  ["spark","Vitalidad y energía","Tu cabello se siente más fuerte."],
  ["care","Cuidado integral","Nutrición, brillo y protección."],
  ["comb","Tratamiento restaurador","Repara y sella la fibra capilar."],
  ["spark","Brillo de larga duración","Luce un cabello más sano y radiante."],
  ["drop","Hidratación profunda","Devuelve la suavidad y el equilibrio."],
  ["leaf","Fortalecimiento de la raíz","Refuerza y previene la caída."],
  ["spark","Brillo natural","Resalta la luminosidad de tu cabello."],
  ["scissors","Corte en luna menguante","Ideal para sanear y depurar."],
  ["leaf","Tratamiento intensivo","Aporta nutrición profunda y elasticidad."],
  ["leaf","Renovación capilar","Cierra el mes con fuerza y vitalidad."],
  ["spark","Brillo y bienestar","Tu cabello luce más sano y equilibrado."]
 ];
 const PHASE_CARDS=[
  {cls:"phase-dark",ico:"newMoon",t:"Luna Nueva",s:"Renovación total",d:"Momento ideal para limpiar, reiniciar y empezar un nuevo ciclo capilar.",key:"renacer"},
  {cls:"phase-gold",ico:"crescent",t:"Luna Creciente",s:"Crecimiento y fortaleza",d:"Corte y tratamientos estimulantes.",key:"activar"},
  {cls:"phase-dark",ico:"fullMoon",t:"Luna Llena",s:"Nutrición y brillo máximo",d:"Potencia la reparación, la hidratación y el esplendor natural.",key:"revelar"},
  {cls:"phase-gold",ico:"crescent",t:"Luna Menguante",s:"Depuración y equilibrio",d:"Ideal para sanear, depurar y equilibrar el cuero cabelludo.",key:"soltar"}
 ];
 const PHASE_INFO={
  renacer:{
   label:"Renacer",
   badge:"Fase de siembra",
   text:"La luna nueva marca el punto más bajo de luz visible: el mejor momento para poner una intención clara sobre tu cabello y tu bienestar, y para empezar un ciclo nuevo de BioFortify o de tu ritual de 21 días.",
   tip:"Ventana circadiana: prioriza el <b>descanso (10 p.m.–2 a.m.)</b>; evita procesos químicos o calor fuerte estos días y deja que la noche haga el trabajo de reparación."
  },
  activar:{
   label:"Activar",
   badge:"Fase de estímulo",
   text:"La luz crece día a día, y con ella la energía para estimular el crecimiento: masajes capilares, exfoliación de cuero cabelludo y cortes pensados para fortalecer encuentran su mejor momento aquí.",
   tip:"Ventana circadiana: aprovecha la <b>mañana (6–9 a.m.)</b>, cuando la circulación del cuero cabelludo está en su punto más alto tras despertar."
  },
  revelar:{
   label:"Revelar",
   badge:"Fase de plenitud",
   text:"Con la luna llena llega el punto de mayor vitalidad del mes: el momento de mostrar resultados, aplicar la mascarilla más intensiva de tu ritual y capturar el brillo logrado.",
   tip:"Ventana circadiana: aplica el tratamiento en la <b>tarde-noche (7–9 p.m.)</b> para nutrir en profundidad y equilibrar la sobreestimulación típica de la luna llena."
  },
  soltar:{
   label:"Soltar",
   badge:"Fase de liberación",
   text:"La luz decrece y con ella la invitación a soltar: puntas dañadas, rutinas que no nutren y tensión acumulada en el cuero cabelludo. Es un buen momento para recortes suaves y simplificar tu ritual.",
   tip:"Ventana circadiana: aplica tratamientos en la <b>noche</b>, cuando el cortisol baja y el cabello entra en modo receptivo al descanso."
  }
 };
 const AFFIRMATIONS=[
  "Hoy elijo creer que lo mejor de mi historia todavía está por escribirse.",
  "No llegué hasta aquí para dejar de creer en mis sueños.",
  "Merezco una vida que se sienta tan bonita como la que imagino.",
  "Cada pequeño paso también me acerca a grandes sueños.",
  "Tengo permiso de empezar de nuevo, las veces que mi corazón lo necesite.",
  "No necesito tenerlo todo resuelto para atreverme a comenzar.",
  "Estoy aprendiendo a confiar incluso cuando todavía no veo el camino.",
  "Mi luz no necesita competir con la de nadie para brillar.",
  "Hoy me elijo, incluso cuando elegirte no sea lo más fácil.",
  "Los sueños también florecen cuando nos atrevemos a dar el primer paso.",
  "No voy tarde, estoy construyendo mi propio camino.",
  "Que nunca me falte el valor para perseguir lo que hace vibrar mi alma.",
  "Soy más capaz de lo que mis miedos quieren hacerme creer.",
  "Me permito recibir todo lo bonito que antes creía imposible.",
  "Hay una versión de mí que está orgullosa de no haberse rendido.",
  "Mi pasado no limita la belleza de todo lo que puedo construir.",
  "Hoy suelto la necesidad de tener certezas y abrazo la posibilidad.",
  "Mi paz también es un sueño que merece ser protegido.",
  "No tengo que hacerme pequeña para caber en ningún lugar.",
  "Cada vez que confío en mí, doy un paso hacia mi libertad.",
  "Estoy lista para dejar de posponer la vida que deseo vivir.",
  "Lo que hoy parece imposible puede comenzar con un pequeño acto de fe.",
  "Merezco un amor que nunca me pida dejar de ser yo.",
  "Que la vida me encuentre valiente, abierta y dispuesta a florecer.",
  "Mi corazón todavía tiene sueños hermosos por cumplir.",
  "Agradezco a la mujer que fui y abrazo a la que estoy construyendo.",
  "No necesito ser perfecta para merecer cosas extraordinarias.",
  "Hoy me doy permiso de brillar sin pedir disculpas.",
  "Confío en los nuevos comienzos y en todo lo que aún puede sorprenderme.",
  "Estoy orgullosa de cada vez que elegí seguir, incluso con miedo.",
  "Entro a un nuevo capítulo creyendo en mí, en mis sueños y en todo lo bonito que está por venir."
 ];
 const RITUALOGY_SEAL="Respira. Cree. Florece.";
 const FEST_DIC={
  7:{icon:"🕯️",name:"Día de las Velitas",text:"Noche de luz justo antes de la Luna Nueva, cuando el cielo casi no tiene luz. Enciende una vela por lo que sueltas, otra por lo que agradeces y otra por lo que deseas. Más abajo puedes hacerlo aquí mismo.",hair:"Esta noche descansa tu cabello: Baño de Luna antes de dormir."},
  16:{icon:"✨",name:"Comienza la Novena de Aguinaldos",text:"Nueve noches de encuentro. Regálate un momento solo tuyo dentro de la novena para respirar y recordar qué quieres sembrar.",hair:"Mañana arranca Activar: deja listo tu Elixir Lunar de Frutas."},
  21:{icon:"☀️",name:"Solsticio de diciembre · 3:50 p.m.",text:"Símbolo del regreso de la luz. Un buen día para decidir qué luz quieres encender en 2027.",hair:"Hidratación profunda con Honey Moon, tres días antes de Nochebuena."},
  24:{icon:"🎄",name:"Nochebuena",text:"La noche de reunir a los tuyos. Antes de salir, tómate un minuto frente al espejo y agradécete.",hair:"Tu ritual ya lo hiciste con la luna. Hoy solo peina con calma y brilla."},
  25:{icon:"🎁",name:"Navidad",text:"Un día para recibir con el corazón abierto, sin prisa.",hair:"Día de descanso: cabello suelto, sin calor ni procesos."},
  31:{icon:"🥂",name:"Año Viejo",text:"Cierras el año soltando y abres el siguiente creyendo. Doce uvas, doce intenciones: escribe las tuyas en Mi Mapa 2027.",hair:"Mañana empieza 2027, y con él tu ciclo de 21 días con BioFortify."}
 };
 const KEYDAYS_DIC_2026=[
  {day:1,date:"Martes 1",phase:"Cuarto Menguante · Soltar",title:"Despunte de cierre.",text:"Recorta las puntas hoy y llega a las fiestas con el cabello sano y asentado: un corte que “suelta” sin buscar crecimiento.",time:"Ventana circadiana: aplica el ritual en la noche, cuando el cortisol desciende y el cabello está más receptivo al descanso."},
  {day:8,date:"Martes 8 · 7:52 p.m.",phase:"Luna Nueva · Renacer",title:"Descanso y siembra de intención.",text:"La noche después de las Velitas es el punto de menor luz del mes: evita calor y procesos químicos, y dedica la noche a Baño de Luna y a escribir lo que quieres sembrar.",time:"Ventana circadiana: 10 p.m.–2 a.m., coincidiendo con la reparación celular del sueño profundo."},
  {day:17,date:"Jueves 17",phase:"Cuarto Creciente · Activar",title:"Activa tu ritual.",text:"Con la luz en aumento, un masaje de cuero cabelludo y Elixir Lunar de Frutas antes del lavado marcan el inicio de tu cuenta regresiva hacia Nochebuena.",time:"Ventana circadiana: 6–9 a.m., cuando la circulación del cuero cabelludo está en su punto más alto."},
  {day:23,date:"Miércoles 23 · 8:28 p.m.",phase:"Luna Llena · Revelar",title:"Noche de revelación.",text:"La Luna Fría es la luna llena más cercana a la Tierra de todo 2026 (una superluna) y cae la víspera de Nochebuena: el momento ideal para tu ritual con Oracle Moon.",time:"Ventana circadiana: 7–9 p.m., para calmar la sobreestimulación de la luna llena mientras nutres en profundidad."},
  {day:30,date:"Miércoles 30",phase:"Cuarto Menguante · Soltar",title:"Último despunte del año.",text:"Cierra 2026 soltando: recorta puntas, simplifica tu rutina y escribe lo que dejas atrás. Mañana empieza tu Mapa 2027.",time:"Ventana circadiana: en la noche, para que el descanso haga el trabajo de cierre."}
 ];
 const calEl=$("#cal"),detEl=$("#cal-detail"),progCount=$("#cal-prog-count"),progFill=$("#cal-prog-fill"),progTrack=$("#cal-prog-track"),milesEl=$("#cal-milestones"),kdListEl=$("#kd-list");
 const affirmDate=$("#affirm-date"),affirmQuote=$("#affirm-quote"),affirmSave=$("#affirm-save"),affirmShare=$("#affirm-share"),affirmStatus=$("#affirm-status"),affirmCard=$("#cal-affirm-card");
 let f=new Date();f=new Date(f.getFullYear(),f.getMonth(),1);
 let monthData=[],selectedDay=1;

 const progKey=(y,m)=>`ritualogy-ritual-${y}-${String(m+1).padStart(2,"0")}`;
 const getProgress=(y,m)=>{try{return JSON.parse(localStorage.getItem(progKey(y,m)))||{}}catch{return{}}};
 const setProgress=(y,m,p)=>{try{localStorage.setItem(progKey(y,m),JSON.stringify(p))}catch{}};
 const phaseKeyFrom=(p,pi)=>{
  if(pi!==undefined)return PHASE_CARDS[pi].key;
  if(p<.25)return"renacer";
  if(p<.5)return"activar";
  if(p<.75)return"revelar";
  return"soltar";
 };
 const getAffirm=i=>(I18N&&I18N.affirmations&&I18N.affirmations[i])||AFFIRMATIONS[i];
 const getRitualDia=i=>{
  const [ico,t,d]=RITUAL_DIAS[i];
  const loc=I18N&&I18N.ritualDias&&I18N.ritualDias[i];
  return [ico,loc?loc[0]:t,loc?loc[1]:d];
 };
 const getMonths=()=>((I18N&&I18N.months&&I18N.months.length===12)?I18N.months:["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"]);

 const renderProgress=(y,m,n)=>{
  const p=getProgress(y,m);
  let count=0;
  for(let i=1;i<=n;i++)if(p[i])count++;
  const pct=Math.round((count/n)*100);
  if(progCount)progCount.textContent=`${count} / ${n} ${tr("rituales completados")}`;
  if(progFill)progFill.style.width=`${pct}%`;
  if(progTrack)progTrack.setAttribute("aria-valuenow",String(pct));
  if(milesEl){
   const milestones=[
    {days:7,label:tr("Semilla Lunar"),icon:"🌱"},
    {days:14,label:tr("Mujer en Expansión"),icon:"✨"},
    {days:21,label:tr("Ritual Consolidado"),icon:"🌙"},
    {days:n,label:tr("Revelación Ritualogy"),icon:"🌕"}
   ];
   milesEl.innerHTML=milestones.map(ms=>`<div class="cal-mile${count>=ms.days?" reached":""}"><span class="cal-mile-ico" aria-hidden="true">${ms.icon}</span><span class="cal-mile-days">${ms.days} ${tr("días")}</span><span class="cal-mile-lbl">${ms.label}</span></div>`).join("");
  }
 };

 const updateAffirmCard=(dayNum,scroll)=>{
  const item=monthData[dayNum-1];
  if(!item)return;
  if(affirmDate)affirmDate.textContent=`${item.monthName.toUpperCase()} · ${item.d}`;
  if(affirmQuote)affirmQuote.textContent=`“${item.affirmation}”`;
  if(affirmStatus)affirmStatus.textContent="";
  if(scroll&&affirmCard)affirmCard.scrollIntoView({behavior:"smooth",block:"center"});
 };

 const renderDetail=(dayNum,scroll)=>{
  const item=monthData[dayNum-1];
  if(!item||!detEl)return;
  const info=PHASE_INFO[item.phaseKey];
  const isDone=!!getProgress(item.y,item.m)[item.d];
  const dateFmt=new Date(item.y,item.m,item.d).toLocaleDateString(currentLang,{day:"numeric",month:"long",year:"numeric"});
  detEl.hidden=false;
  detEl.innerHTML=`
   <div class="cal-det-top">
    <div class="cal-det-moon">${luna(item.p)}</div>
    <div class="cal-det-meta">
     <div class="cal-det-date">${dateFmt}</div>
     <div class="cal-det-phase">${item.phaseName} · ${item.illum}% ${tr("de luz")}</div>
    </div>
    <span class="cal-det-badge">${tr(info.badge)} — ${tr(info.label)}${item.keyTitle?` · ${item.keyTitle}`:""}</span>
   </div>
   <p class="cal-det-text">${tr(info.text)}</p>
   <div class="cal-det-ritual"><strong>${tr("Ritual sugerido hoy:")} ${item.ritualTitle}.</strong> ${item.ritualDesc}</div>
   <div class="cal-det-tip"><span aria-hidden="true">🌙</span><span>${tr(info.tip)}</span></div>
   ${item.fest?`<div class="cal-det-fest"><div class="cal-det-fest-title">${item.fest.icon} ${tr(item.fest.name)}</div><p>${tr(item.fest.text)}</p><p><strong>${tr("Para tu cabello:")}</strong> ${tr(item.fest.hair)}</p></div>`:""}
   <div class="cal-det-affirm">
    <span class="cal-det-eyebrow">${tr("Hoy me recuerdo")}</span>
    <p class="cal-det-quote">“${item.affirmation}”</p>
    <span class="cal-det-seal">${tr(RITUALOGY_SEAL)}</span>
   </div>
   <div class="cal-det-actions">
    <button class="cal-done-btn${isDone?" is-done":""}" type="button" data-toggle-ritual="${item.d}" aria-pressed="${isDone}">
     ${tr(isDone?"✨ Ritual completado":"✓ Hice mi ritual")}
    </button>
    <button class="cal-act-btn ghost" type="button" data-ver-tarjeta="${item.d}">${tr("Ver mi tarjeta ↓")}</button>
   </div>`;
  if(scroll)detEl.scrollIntoView({behavior:"smooth",block:"nearest"});
 };

 const selectDay=(dayNum,scroll=false)=>{
  if(!monthData[dayNum-1])return;
  selectedDay=dayNum;
  $$(".day:not(.empty)",calEl).forEach(el=>{
   const active=Number(el.dataset.day)===dayNum;
   el.classList.toggle("active",active);
   el.setAttribute("aria-pressed",String(active));
  });
  renderDetail(dayNum,scroll);
  updateAffirmCard(dayNum,false);
 };

 const toggleRitual=dayNum=>{
  const item=monthData[dayNum-1];
  if(!item)return;
  const p=getProgress(item.y,item.m);
  p[dayNum]=!p[dayNum];
  setProgress(item.y,item.m,p);
  const cell=$(`.day[data-day="${dayNum}"]`,calEl);
  if(cell)cell.classList.toggle("done",!!p[dayNum]);
  renderProgress(item.y,item.m,monthData.length);
  renderDetail(dayNum,false);
 };

 const wrapCanvasLines=(ctx,text,maxW,maxLines)=>{
  const words=text.split(/\s+/),lines=[];let cur="";
  for(const w of words){
   const t=cur?`${cur} ${w}`:w;
   if(ctx.measureText(t).width>maxW&&cur){lines.push(cur);cur=w}else cur=t;
  }
  if(cur)lines.push(cur);
  if(lines.length>maxLines){
   lines.length=maxLines;
   let last=lines[maxLines-1];
   while(ctx.measureText(`${last}…`).width>maxW&&last.length>1)last=last.slice(0,-1);
   lines[maxLines-1]=`${last}…`;
  }
  return lines;
 };

 const buildAffirmationCanvas=async item=>{
  const W=1080,H=1350,c=document.createElement("canvas");
  c.width=W;c.height=H;
  const x=c.getContext("2d");
  try{await document.fonts.load('italic 54px "Cormorant Garamond"');await document.fonts.load('400 24px Poppins')}catch{}
  const bg=x.createLinearGradient(0,0,0,H);
  bg.addColorStop(0,"#7a3535");bg.addColorStop(.52,"#632626");bg.addColorStop(1,"#2a0f0f");
  x.fillStyle=bg;x.fillRect(0,0,W,H);
  const glow=x.createRadialGradient(W/2,H*.42,20,W/2,H*.42,540);
  glow.addColorStop(0,"rgba(221,200,153,.28)");glow.addColorStop(1,"rgba(221,200,153,0)");
  x.fillStyle=glow;x.fillRect(0,0,W,H);
  x.strokeStyle="rgba(221,200,153,.45)";x.lineWidth=2;x.strokeRect(46,46,W-92,H-92);
  let s=item.d*97+item.m*31+7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<95;i++){x.fillStyle=`rgba(255,244,220,${.2+rnd()*.55})`;x.beginPath();x.arc(60+rnd()*(W-120),60+rnd()*(H-120),rnd()*1.9+.5,0,6.283);x.fill()}
  x.textAlign="center";
  x.fillStyle="#DDC899";x.font='500 32px "Cormorant Garamond",serif';
  x.fillText("RITUALOGY",W/2,152);
  x.fillStyle="rgba(241,235,223,.78)";x.font='400 22px Poppins,sans-serif';
  x.fillText(`${item.monthName.toUpperCase()} · ${item.d}`,W/2,205);
  x.strokeStyle="rgba(221,200,153,.45)";x.lineWidth=1.5;x.beginPath();x.moveTo(410,255);x.lineTo(670,255);x.stroke();
  x.fillStyle="#DDC899";x.font='400 24px Poppins,sans-serif';
  x.fillText(tr("HOY ME RECUERDO"),W/2,440);
  x.fillStyle="#F1EBDF";x.font='italic 56px "Cormorant Garamond",serif';
  const lines=wrapCanvasLines(x,`“${item.affirmation}”`,820,5);
  const startY=560-((lines.length-1)*34);
  lines.forEach((ln,i)=>x.fillText(ln,W/2,startY+i*76));
  x.fillStyle="#DDC899";x.font='italic 40px "Cormorant Garamond",serif';
  x.fillText(tr(RITUALOGY_SEAL),W/2,970);
  x.strokeStyle="rgba(221,200,153,.4)";x.beginPath();x.moveTo(390,1085);x.lineTo(690,1085);x.stroke();
  x.fillStyle="#DDC899";x.font='400 44px "Cormorant Garamond",serif';
  x.fillText("☾",W/2,1165);
  x.fillStyle="rgba(241,235,223,.78)";x.font='400 20px Poppins,sans-serif';
  x.fillText(tr("CONECTA CON TU ALMA · RITUALOGY"),W/2,1220);
  return c;
 };

 const setAffirmStatus=msg=>{if(affirmStatus)affirmStatus.textContent=msg};

 if(affirmSave){
  affirmSave.addEventListener("click",async()=>{
   const item=monthData[selectedDay-1];
   if(!item)return;
   try{
    const c=await buildAffirmationCanvas(item);
    const a=document.createElement("a");
    a.href=c.toDataURL("image/png");
    a.download=`afirmacion-ritualogy-${item.y}-${String(item.m+1).padStart(2,"0")}-${String(item.d).padStart(2,"0")}.png`;
    a.click();
    setAffirmStatus(tr("Tarjeta descargada ✓"));
   }catch{setAffirmStatus(tr("No se pudo generar la tarjeta en este navegador."))}
  });
 }

 if(affirmShare){
  affirmShare.addEventListener("click",async()=>{
   const item=monthData[selectedDay-1];
   if(!item)return;
   const shareText=`${item.monthName.toUpperCase()} · ${item.d}\n“${item.affirmation}”\n${tr(RITUALOGY_SEAL)} · Ritualogy`;
   try{
    const c=await buildAffirmationCanvas(item);
    const blob=await new Promise(res=>c.toBlob(res,"image/png"));
    if(blob&&navigator.canShare){
     const file=new File([blob],`afirmacion-ritualogy-${item.d}.png`,{type:"image/png"});
     if(navigator.canShare({files:[file]})){
      await navigator.share({files:[file],title:tr("Afirmación Lunar · Ritualogy"),text:shareText});
      setAffirmStatus(tr("Tarjeta compartida ✓"));
      return;
     }
    }
    if(navigator.share){
     await navigator.share({title:tr("Afirmación Lunar · Ritualogy"),text:shareText});
     setAffirmStatus(tr("Afirmación compartida ✓"));
     return;
    }
    if(navigator.clipboard&&navigator.clipboard.writeText){
     await navigator.clipboard.writeText(shareText);
     setAffirmStatus(tr("Afirmación copiada para compartir ✓"));
     return;
    }
    const a=document.createElement("a");
    a.href=c.toDataURL("image/png");
    a.download=`afirmacion-ritualogy-${item.d}.png`;
    a.click();
    setAffirmStatus(tr("Tarjeta descargada para compartir ✓"));
   }catch(err){
    if(err&&err.name==="AbortError")return;
    setAffirmStatus(tr("Afirmación lista para compartir."));
   }
  });
 }

 calEl.addEventListener("click",e=>{
  const cell=e.target.closest(".day:not(.empty)");
  if(cell)selectDay(Number(cell.dataset.day),true);
 });
 calEl.addEventListener("keydown",e=>{
  if(e.key!=="Enter"&&e.key!==" ")return;
  const cell=e.target.closest(".day:not(.empty)");
  if(!cell)return;
  e.preventDefault();
  selectDay(Number(cell.dataset.day),true);
 });
 if(detEl){
  detEl.addEventListener("click",e=>{
   const tog=e.target.closest("[data-toggle-ritual]");
   if(tog){toggleRitual(Number(tog.dataset.toggleRitual));return}
   const cardBtn=e.target.closest("[data-ver-tarjeta]");
   if(cardBtn)updateAffirmCard(Number(cardBtn.dataset.verTarjeta),true);
  });
 }

 const renderKeyDays=(y,m)=>{
  if(!kdListEl)return;
  let items=[];
  if(y===2026&&m===11){
   items=KEYDAYS_DIC_2026.map(k=>({day:k.day,date:tr(k.date),phase:tr(k.phase),title:tr(k.title),text:tr(k.text),time:tr(k.time)}));
  }else{
   items=monthData.filter(it=>it.keyTitle).map(it=>{
    const info=PHASE_INFO[it.phaseKey];
    const wd=new Date(it.y,it.m,it.d).toLocaleDateString(currentLang,{weekday:"long"});
    const wCap=wd.charAt(0).toUpperCase()+wd.slice(1);
    return{
     day:it.d,
     date:`${wCap} ${it.d}`,
     phase:`${it.phaseName} · ${tr(info.label)}`,
     title:`${it.keyTitle}.`,
     text:it.ritualDesc,
     time:tr(info.tip).replace(/<[^>]+>/g,"")
    };
   });
  }
  kdListEl.innerHTML=items.map(k=>`<button class="kd-item" type="button" data-kd-day="${k.day}"><div class="kd-top"><span class="kd-date">${k.date}</span><span class="kd-phase">${k.phase}</span></div><p><strong>${k.title}</strong> ${k.text}</p><div class="kd-time">${k.time}</div></button>`).join("");
 };

 if(kdListEl){
  kdListEl.addEventListener("click",e=>{
   const btn=e.target.closest("[data-kd-day]");
   if(btn)selectDay(Number(btn.dataset.kdDay),true);
  });
 }

 /* Velas interactivas (Día de las Velitas) + botón Mapa 2027 */
 const candlePrompt=$("#candlePrompt");
 const renderCandles=()=>{
  const lit=$$(".candle.lit");
  if(candlePrompt){
   candlePrompt.innerHTML=lit.length
    ?lit.map(l=>`<strong>${l.dataset.title}:</strong> ${l.dataset.prompt}`).join("<br>")
    :tr("Toca una vela para encenderla.");
  }
 };
 $$(".candle").forEach(b=>b.addEventListener("click",()=>{
  const litNow=b.classList.toggle("lit");
  b.setAttribute("aria-pressed",String(litNow));
  renderCandles();
 }));
 onLang(renderCandles);
 const goMapaBtn=$("#go-mapa-btn"),mapaSec=$("#cal-mapa");
 if(goMapaBtn&&mapaSec)goMapaBtn.onclick=()=>mapaSec.scrollIntoView({behavior:"smooth",block:"start"});

 /* Mi Mapa 2027 (localStorage + generador de tarjeta PNG) */
 const mapaGrid=$("#mapaGrid"),mapaLetter=$("#mapaLetter"),mapaSaveBtn=$("#mapaSaveBtn"),mapaCardBtn=$("#mapaCardBtn"),mapaStatusEl=$("#mapaStatus"),mapaPreview=$("#mapaPreview");
 if(mapaGrid&&mapaLetter){
  const MAPA_KEY="ritualogy-mapa-2027";
  const loadMapa=()=>{try{return JSON.parse(localStorage.getItem(MAPA_KEY))||{}}catch{return{}}};
  const mapaValues=()=>$$("input",mapaGrid).map(i=>i.value.trim());
  const setMapaStatus=t=>{if(mapaStatusEl)mapaStatusEl.textContent=t};
  const saveMapa=()=>{
   try{
    localStorage.setItem(MAPA_KEY,JSON.stringify({m:mapaValues(),letter:mapaLetter.value}));
    setMapaStatus(tr("Guardado en este dispositivo ✓"));
   }catch{setMapaStatus(tr("No se pudo guardar en este navegador."))}
  };
  const saved=loadMapa(),vals=saved.m||[];
  let timer;
  const buildMapaGrid=()=>{
   const prevVals=mapaGrid.children.length?mapaValues():vals;
   mapaGrid.innerHTML="";
   getMonths().forEach((mes,i)=>{
    const lbl=document.createElement("label");
    lbl.className="mapa-item";
    lbl.innerHTML=`<span>${mes}</span><input type="text" maxlength="60" placeholder="${tr("Mi intención...")}" aria-label="${mes}">`;
    const inp=$("input",lbl);
    inp.value=prevVals[i]||"";
    inp.addEventListener("input",()=>{clearTimeout(timer);timer=setTimeout(saveMapa,600)});
    mapaGrid.appendChild(lbl);
   });
  };
  buildMapaGrid();
  onLang(buildMapaGrid);
  mapaLetter.value=saved.letter||"";
  mapaLetter.addEventListener("input",()=>{clearTimeout(timer);timer=setTimeout(saveMapa,600)});
  if(mapaSaveBtn)mapaSaveBtn.addEventListener("click",saveMapa);
  if(mapaCardBtn){
   mapaCardBtn.addEventListener("click",async()=>{
    saveMapa();
    const W=1080,H=1350,c=document.createElement("canvas");
    c.width=W;c.height=H;
    const x=c.getContext("2d");
    try{await document.fonts.load('italic 40px "Cormorant Garamond"');await document.fonts.load('400 22px Poppins')}catch{}
    const bg=x.createLinearGradient(0,0,0,H);
    bg.addColorStop(0,"#7a3535");bg.addColorStop(.5,"#632626");bg.addColorStop(1,"#2a0f0f");
    x.fillStyle=bg;x.fillRect(0,0,W,H);
    const glow=x.createRadialGradient(W/2,160,10,W/2,160,540);
    glow.addColorStop(0,"rgba(221,200,153,.34)");glow.addColorStop(1,"rgba(221,200,153,0)");
    x.fillStyle=glow;x.fillRect(0,0,W,H);
    x.strokeStyle="rgba(221,200,153,.4)";x.lineWidth=2;x.strokeRect(42,42,W-84,H-84);
    let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
    for(let i=0;i<130;i++){x.fillStyle=`rgba(255,244,220,${.22+rnd()*.58})`;x.beginPath();x.arc(54+rnd()*(W-108),54+rnd()*(H-108),rnd()*1.8+.4,0,6.283);x.fill()}
    x.textAlign="center";
    x.fillStyle="#DDC899";x.font='400 44px "Cormorant Garamond",serif';
    x.fillText("☾",W/2,132);
    x.font='500 32px "Cormorant Garamond",serif';
    x.fillText("RITUALOGY",W/2,188);
    x.font='400 34px Poppins,sans-serif';
    x.fillText(tr("MI MAPA 2027"),W/2,272);
    x.font='italic 36px "Cormorant Garamond",serif';x.fillStyle="#F2C9CF";
    x.fillText(tr("12 intenciones para florecer"),W/2,324);
    const curVals=mapaValues();
    getMonths().forEach((mes,i)=>{
     const col=i<6?0:1,row=i%6;
     const cx=col?570:90,cy=415+row*126;
     x.textAlign="left";
     x.fillStyle="#DDC899";x.font='500 20px Poppins,sans-serif';x.fillText(mes.toUpperCase(),cx,cy);
     x.font='italic 32px "Cormorant Garamond",serif';
     if(curVals[i]){
      x.fillStyle="#F1EBDF";
      wrapCanvasLines(x,curVals[i],405,2).forEach((ln,k)=>x.fillText(ln,cx,cy+40+k*36));
     }else{
      x.fillStyle="rgba(241,235,223,.35)";x.fillText("—",cx,cy+40);
     }
    });
    x.strokeStyle="rgba(221,200,153,.4)";x.lineWidth=1.5;x.beginPath();x.moveTo(380,1195);x.lineTo(700,1195);x.stroke();
    x.textAlign="center";x.fillStyle="#DDC899";x.font='italic 40px "Cormorant Garamond",serif';
    x.fillText(tr(RITUALOGY_SEAL),W/2,1248);
    x.fillStyle="rgba(241,235,223,.75)";x.font='400 19px Poppins,sans-serif';
    x.fillText(tr("RITUALOGY · CONECTA CON TU ALMA"),W/2,1296);

    if(mapaPreview){
     mapaPreview.innerHTML="";
     let url=null;
     try{url=c.toDataURL("image/png")}catch{}
     if(url){
      const img=new Image();img.src=url;img.alt=tr("Mi Mapa 2027");
      mapaPreview.appendChild(img);
      const act=document.createElement("div");act.className="mapa-actions";
      act.innerHTML=`<a class="cal-done-btn" download="mi-mapa-2027.png" href="${url}">${tr("Descargar")}</a><button class="cal-act-btn ghost" type="button" id="mapaShareBtn">${tr("Compartir ↗")}</button>`;
      mapaPreview.appendChild(act);
      $("#mapaShareBtn",act).addEventListener("click",()=>{
       c.toBlob(async blob=>{
        try{
         if(blob&&navigator.canShare){
          const file=new File([blob],"mi-mapa-2027.png",{type:"image/png"});
          if(navigator.canShare({files:[file]})){
           await navigator.share({files:[file],title:tr("Mi Mapa 2027"),text:`${tr(RITUALOGY_SEAL)} · Ritualogy`});
           return;
          }
         }
         const a=document.createElement("a");a.href=url;a.download="mi-mapa-2027.png";a.click();
        }catch{}
       });
      });
     }else{
      mapaPreview.appendChild(c);
      setMapaStatus(tr("Para descargar la tarjeta, abre la página en un servidor local o publicada."));
     }
     mapaPreview.scrollIntoView({behavior:"smooth",block:"nearest"});
    }
   });
  }
 }

 const pintar=(keepSelected=false)=>{
  const y=f.getFullYear(),m=f.getMonth(),n=new Date(y,m+1,0).getDate(),off=(f.getDay()+6)%7,hh=new Date();
  const monthName=f.toLocaleDateString(currentLang,{month:"long"});
  $("#mes").textContent=`${monthName} ${y}`;
  const ps=Array.from({length:n},(_,i)=>fase(new Date(y,m,i+1,12).getTime()));
  const keyMap=new Map();
  [0,.25,.5,.75].forEach((target,pi)=>{
   let best=-1,bestD=1;
   ps.forEach((p,i)=>{const d=Math.min(Math.abs(p-target),1-Math.abs(p-target));if(d<bestD){bestD=d;best=i+1}});
   if(best>0&&bestD<.03&&!keyMap.has(best))keyMap.set(best,pi);
  });
  const prog=getProgress(y,m);
  monthData=[];
  let h=`<div class="day empty" aria-hidden="true"></div>`.repeat(off);
  let rIdx=0,firstKeyDay=0;
  for(let i=1;i<=n;i++){
   const es=hh.getFullYear()==y&&hh.getMonth()==m&&hh.getDate()==i;
   const pi=keyMap.get(i);
   const p=ps[i-1];
   const illum=Math.round(((1-Math.cos(p*2*Math.PI))/2)*100);
   const doneCls=prog[i]?" done":"";
   const fest=(m===11)?(FEST_DIC[i]||null):null;
   const festCls=fest?" fest":"";
   const phaseKey=phaseKeyFrom(p,pi);
   const affirmation=getAffirm((i-1)%AFFIRMATIONS.length);
   if(pi!==undefined){
    if(!firstKeyDay)firstKeyDay=i;
    const c=PHASE_CARDS[pi];
    const ct=tr(c.t),cs=tr(c.s),cd=tr(c.d);
    monthData.push({d:i,m,y,monthName,p,illum,phaseKey,phaseName:ct,keyTitle:cs,ritualTitle:cs,ritualDesc:cd,affirmation,fest});
    h+=`<div class="day ${c.cls}${es?" hoy-d":""}${doneCls}${festCls}" data-day="${i}" role="button" tabindex="0" aria-pressed="false" aria-label="${i} ${monthName}: ${ct} · ${cs}"><span class="day-num">${i}</span>${CAL_ICO[c.ico]}<strong class="day-t">${ct}</strong><span class="day-sub">${cs}</span><p class="day-d">${cd}</p></div>`;
   }else{
    const [ico,t,d]=getRitualDia(rIdx%RITUAL_DIAS.length);rIdx++;
    const pName=tr(NOMBRES[idx(p)]);
    monthData.push({d:i,m,y,monthName,p,illum,phaseKey,phaseName:pName,keyTitle:"",ritualTitle:t,ritualDesc:d,affirmation,fest});
    h+=`<div class="day${es?" hoy-d":""}${doneCls}${festCls}" data-day="${i}" role="button" tabindex="0" aria-pressed="false" title="${pName}" aria-label="${i} ${monthName}: ${pName} · ${t}"><span class="day-num">${i}</span>${CAL_ICO[ico]}<strong class="day-t">${t}</strong><p class="day-d">${d}</p></div>`;
   }
  }
  const rem=(7-((off+n)%7))%7;
  h+=`<div class="day empty" aria-hidden="true"></div>`.repeat(rem);
  calEl.innerHTML=h;
  renderProgress(y,m,n);
  renderKeyDays(y,m);
  const defaultDay=(keepSelected&&selectedDay>=1&&selectedDay<=n)?selectedDay:((hh.getFullYear()===y&&hh.getMonth()===m)?hh.getDate():(firstKeyDay||1));
  selectDay(defaultDay,false);
 };
 $("#ant").onclick=()=>{f.setMonth(f.getMonth()-1);pintar(false)};
 $("#sig").onclick=()=>{f.setMonth(f.getMonth()+1);pintar(false)};
 pintar(false);
 onLang(()=>pintar(true));
}

/* ===== FILTRO DEL JOURNAL ===== */
if($("#chips")){
 const cats=["Todas",...new Set(DATA.articulos.map(a=>a[1]))];
 let activeCat="Todas";
 const renderChips=()=>{
  $("#chips").innerHTML=cats.map(c=>`<button data-cat="${c}" aria-pressed="${c===activeCat}">${tr(c)}</button>`).join("");
  $$(".art").forEach(a=>a.hidden=activeCat!=="Todas"&&a.dataset.cat!==activeCat);
 };
 $("#chips").onclick=e=>{
  const b=e.target.closest("button");if(!b)return;
  activeCat=b.dataset.cat;
  renderChips();
 };
 renderChips();
 onLang(renderChips);
}

/* ===== FORMULARIOS (solo frontend: confirmación local) ===== */
document.addEventListener("submit",e=>{
 const form=e.target.closest("form[data-ok]");
 if(!form)return;
 e.preventDefault();
 const o=document.createElement("p");
 o.className="ok";o.setAttribute("role","status");
 o.textContent=tr(form.dataset.ok);
 form.replaceWith(o);
});

/* ===== ANÁLISIS CAPILAR (orientación cosmética, no diagnóstico) ===== */
const dlg=document.createElement("dialog");dlg.setAttribute("aria-labelledby","at");
const renderAnalysis=()=>{
 dlg.innerHTML=`<h2 id="at">${tr("Tu cabello te está hablando")}</h2><form id="aq" style="max-width:none">
  <fieldset><legend>${tr("Hoy tu cabello se siente…")}</legend>${[["Seco u opaco",1],["Sin fuerza",4],["Sin brillo",2],["Cansado, pide renovarse",0]].map(([t,v],i)=>`<label><input type="radio" name="a" value="${v}"${i?"":" required"}>${tr(t)}</label>`).join("")}</fieldset>
  <fieldset><legend>${tr("¿Cuándo prefieres tu ritual?")}</legend>${[["De noche, antes de dormir","Baño de luna"],["Durante el día","Glow Ritual"],["Quiero cuidarme desde adentro","BioFortify"]].map(([t,v],i)=>`<label><input type="radio" name="b" value="${v}"${i?"":" required"}>${tr(t)}</label>`).join("")}</fieldset>
  <button class="btn">${tr("Ver mi ritual")}</button> <button type="button" class="btn oro" data-x>${tr("Cerrar")}</button></form><div id="ar" hidden></div>
  <p class="note">${tr("Orientación cosmética personalizada; no es un diagnóstico médico.")}</p>`;
 $("[data-x]",dlg).onclick=()=>dlg.close();
 $("#aq",dlg).onsubmit=e=>{
  e.preventDefault();
  const d=new FormData(e.target),l=DATA.lineas[d.get("a")];
  $("#aq",dlg).hidden=true;$("#ar",dlg).hidden=false;
  $("#ar",dlg).innerHTML=`<h3>${tr(l.n)}</h3><p>${tr(l.t)}</p><p>${tr("Para acompañarlo:")} <strong>${tr(d.get("b"))}</strong>.</p><a class="btn" href="rituales.html">${tr("Entrar al ritual")}</a>`;
 };
};
renderAnalysis();
document.body.append(dlg);
onLang(renderAnalysis);

let lockedScrollY=0,scrollLocked=false;
const syncModalLock=()=>{
 const anyOpen=$$("dialog[open]").length>0;
 if(anyOpen&&!scrollLocked){
  lockedScrollY=window.scrollY;
  scrollLocked=true;
  document.documentElement.classList.add("modal-open");
  document.body.style.position="fixed";
  document.body.style.top=`-${lockedScrollY}px`;
  document.body.style.left="0";
  document.body.style.right="0";
  document.body.style.width="100%";
 }else if(!anyOpen&&scrollLocked){
  scrollLocked=false;
  const html=document.documentElement,prevBehavior=html.style.scrollBehavior;
  html.style.scrollBehavior="auto";
  html.classList.remove("modal-open");
  document.body.style.position="";
  document.body.style.top="";
  document.body.style.left="";
  document.body.style.right="";
  document.body.style.width="";
  window.scrollTo(0,lockedScrollY);
  html.style.scrollBehavior=prevBehavior;
 }
};
const openModal=d=>{if(!d.open)d.showModal();syncModalLock()};
document.addEventListener("click",e=>{if(e.target.closest("[data-analisis]"))openModal(dlg)});
dlg.addEventListener("close",syncModalLock);

/* ===== CINCO GESTOS (Home) ===== */
const renderGestos=()=>{
 if($("#gestos"))$("#gestos").innerHTML=[["Abrir",.08],["Nutrir",.3],["Soltar",.9],["Sellar",.62],["Brillar",.5]].map(([t,p])=>`<div>${luna(p)}${tr(t)}</div>`).join("");
};
renderGestos();
onLang(renderGestos);

/* ===== PESTAÑAS (Rituales de belleza) ===== */
$$("[role=tablist]").forEach(tl=>tl.addEventListener("click",e=>{const b=e.target.closest("[role=tab]");if(!b)return;
 $$("[role=tab]",tl).forEach(t=>t.setAttribute("aria-selected",t===b));$$("[role=tabpanel]").forEach(p=>p.hidden=p.id!==b.getAttribute("aria-controls"))}));

/* ===== MODALES DE USUARIO Y CARRITO ===== */
const authDlg=document.createElement("dialog");authDlg.className="mini-dlg";authDlg.setAttribute("aria-labelledby","auth-t");
let authMode="login";
const renderAuthUI=()=>{
 authDlg.innerHTML=`<div class="dlg-top"><h2 id="auth-t" class="dlg-brand"><img class="dlg-logo" src="assets/LOGOS Y MARCA/logomenu.webp" alt="Ritualogy · Conecta con tu alma" width="260" height="87" loading="lazy" decoding="async"></h2><button type="button" class="dlg-x" aria-label="${tr("Cerrar")}">✕</button></div>
  <form id="auth-form" style="max-width:none">
   <label class="auth-reg" hidden>${tr("Nombre")}<input type="text" name="name" autocomplete="name" placeholder="${tr("Tu nombre")}"></label>
   <label>${tr("Correo electrónico")}<input type="email" name="email" required autocomplete="email" placeholder="hola@ejemplo.com"></label>
   <label class="auth-pass">${tr("Contraseña")}<input type="password" name="pass" required autocomplete="current-password" placeholder="••••••••"></label>
   <label class="auth-reg" hidden>${tr("Repetir contraseña")}<input type="password" name="pass2" autocomplete="new-password" placeholder="••••••••"></label>
   <button class="btn" type="submit" id="auth-submit">${tr("Iniciar sesión")}</button>
   <div class="auth-links" id="auth-links"></div>
  </form><p class="ok" id="auth-ok" hidden role="status"></p>`;
 const passIn=$('input[name="pass"]',authDlg),pass2In=$('input[name="pass2"]',authDlg);
 [passIn,pass2In].forEach(i=>i.addEventListener("input",()=>pass2In.setCustomValidity("")));
 $(".dlg-x",authDlg).onclick=()=>authDlg.close();
 $("#auth-form",authDlg).onsubmit=e=>{
  e.preventDefault();
  if(authMode==="register"&&passIn.value!==pass2In.value){
   pass2In.setCustomValidity(tr("Las contraseñas no coinciden."));
   pass2In.reportValidity();
   return;
  }
  $("#auth-form",authDlg).hidden=true;
  const ok=$("#auth-ok",authDlg);
  ok.textContent=tr(authMode==="register"
   ?"Bienvenida a Ritualogy. Tu cuenta ha sido registrada."
   :authMode==="recover"
    ?"Te hemos enviado un enlace a tu correo para recuperar tu contraseña."
    :"Sesión iniciada. Bienvenida de nuevo a tu ritual.");
  ok.hidden=false;
 };
 setAuthMode(authMode);
};
const setAuthMode=mode=>{
 authMode=mode;
 const isReg=mode==="register",isRec=mode==="recover";
 const passIn=$('input[name="pass"]',authDlg),pass2In=$('input[name="pass2"]',authDlg);
 $$(".auth-reg",authDlg).forEach(el=>el.hidden=!isReg);
 $(".auth-pass",authDlg).hidden=isRec;
 passIn.required=!isRec;
 passIn.autocomplete=isReg?"new-password":"current-password";
 pass2In.required=isReg;
 pass2In.setCustomValidity("");
 $("#auth-submit",authDlg).textContent=tr(isReg?"Crear mi cuenta":isRec?"Recuperar contraseña":"Iniciar sesión");
 $("#auth-links",authDlg).innerHTML=isReg
  ?`<p>${tr("¿Ya tienes cuenta?")} <button type="button" class="auth-link" data-mode="login">${tr("Iniciar sesión")}</button></p>`
  :isRec
   ?`<p><button type="button" class="auth-link" data-mode="login">${tr("Volver a iniciar sesión")}</button></p>`
   :`<p><button type="button" class="auth-link" data-mode="recover">${tr("Recuperar contraseña")}</button></p><p>${tr("¿No tienes cuenta?")} <button type="button" class="auth-link" data-mode="register">${tr("Registrarse")}</button></p>`;
 $("#auth-ok",authDlg).hidden=true;$("#auth-form",authDlg).hidden=false;
};
renderAuthUI();
document.body.append(authDlg);
onLang(renderAuthUI);
$("#btn-auth").onclick=()=>{setAuthMode("login");openModal(authDlg)};
authDlg.addEventListener("close",syncModalLock);
authDlg.addEventListener("click",e=>{
 if(e.target===authDlg){authDlg.close();return}
 const link=e.target.closest("[data-mode]");
 if(link)setAuthMode(link.dataset.mode);
});

const cartDlg=document.createElement("dialog");cartDlg.className="mini-dlg cart-dlg";cartDlg.setAttribute("aria-labelledby","cart-t");
cartDlg.innerHTML=`<div class="dlg-top"><h2 id="cart-t">Tu carrito</h2><button type="button" class="dlg-x" aria-label="Cerrar">✕</button></div>
 <p class="cart-empty" id="cart-empty">Aún no has añadido rituales a tu carrito.</p>
 <ul class="cart-list" id="cart-list" hidden></ul>
 <div class="cart-total" id="cart-total"><span id="cart-total-lbl">Total a pagar</span><strong id="cart-total-val">$0</strong></div>
 <div class="cart-foot"><button class="btn" type="button" id="btn-checkout">Ir a pagar</button></div>`;
document.body.append(cartDlg);
const WA_ICO=`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.82 11.82 0 0 0 12.06 0C5.49 0 .14 5.35.14 11.92c0 2.1.55 4.15 1.59 5.96L0 24l6.29-1.65a11.88 11.88 0 0 0 5.77 1.47h.01c6.57 0 11.92-5.35 11.92-11.92a11.85 11.85 0 0 0-3.47-8.42ZM12.06 21.8h-.01a9.88 9.88 0 0 1-5.04-1.38l-.36-.21-3.73.98 1-3.64-.24-.37a9.87 9.87 0 0 1-1.52-5.26c0-5.46 4.44-9.9 9.9-9.9 2.64 0 5.13 1.03 7 2.9a9.84 9.84 0 0 1 2.9 7c0 5.46-4.44 9.88-9.9 9.88Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z"/></svg>`;
const PAY_METHODS=["Bre-B","Nequi","Bancolombia","Banco de Bogotá","PSE","Transferencia","PayPal","Otros bancos"];
const checkoutDlg=document.createElement("dialog");checkoutDlg.className="mini-dlg checkout-dlg";checkoutDlg.setAttribute("aria-labelledby","pay-t");
let payForm,payOk,paySum,payAddrWrap,payAddrIn,payMethodSel,payClearBtn;
const renderCheckoutShell=()=>{
 checkoutDlg.innerHTML=`<div class="dlg-top pay-head"><div><span class="pay-eyebrow">${tr("Finalizar pedido")}</span><h2 id="pay-t">${tr("Tu ritual está listo")}</h2></div><button type="button" class="dlg-x" aria-label="${tr("Cerrar")}">✕</button></div>
  <div class="pay-summary" id="pay-summary"></div>
  <form id="pay-form" class="pay-form" style="max-width:none">
   <div class="pay-sec">
    <span class="pay-step">${tr("1. Tus datos")}</span>
    <div class="pay-row">
     <label>${tr("Nombres y apellidos")}<input type="text" name="name" required autocomplete="name" placeholder="${tr("Tu nombre completo")}"></label>
     <label>${tr("Teléfono / WhatsApp")}<input type="tel" name="phone" autocomplete="tel" placeholder="300 000 0000"></label>
    </div>
   </div>
   <div class="pay-sec">
    <span class="pay-step">${tr("2. Entrega")}</span>
    <fieldset class="pay-fs">
     <legend class="sr-only">${tr("¿Enviar por domicilio?")}</legend>
     <div class="pay-opts">
      <label class="pay-opt"><input type="radio" name="delivery" value="si" checked><span><strong>${tr("Envío a domicilio")}</strong><small>${tr("Recíbelo en tu puerta")}</small></span></label>
      <label class="pay-opt"><input type="radio" name="delivery" value="no"><span><strong>${tr("Sin domicilio")}</strong><small>${tr("Coordinar entrega")}</small></span></label>
     </div>
    </fieldset>
    <label id="pay-addr-wrap">${tr("Dirección de envío")}<input type="text" name="address" required autocomplete="street-address" placeholder="${tr("Calle, número, barrio y ciudad")}"></label>
   </div>
   <div class="pay-sec">
    <div class="pay-step-row"><span class="pay-step">${tr("3. Método de pago")}</span><button type="button" class="pay-clear" id="pay-clear-method" hidden>${tr("Deseleccionar")}</button></div>
    <label class="pay-select-wrap">
     <select name="payment" id="pay-method" required>
      <option value="">${tr("Sin seleccionar (opcional si pagas por WhatsApp)")}</option>
      ${PAY_METHODS.map(m=>`<option value="${m}">${tr(m)}</option>`).join("")}
     </select>
    </label>
   </div>
   <div class="pay-actions">
    <button class="btn" type="submit">${tr("Confirmar pedido")}</button>
    <button class="btn btn-wa" type="button" id="btn-pay-wa">${WA_ICO}<span>${tr("Comprar por WhatsApp")}</span></button>
   </div>
   <p class="pay-trust">${tr("🔒 Tus datos se utilizan únicamente para coordinar y entregar tu ritual.")}</p>
  </form>
  <div class="ok pay-ok" id="pay-ok" hidden role="status"></div>`;
 payForm=$("#pay-form",checkoutDlg);payOk=$("#pay-ok",checkoutDlg);paySum=$("#pay-summary",checkoutDlg);payAddrWrap=$("#pay-addr-wrap",checkoutDlg);payAddrIn=$('input[name="address"]',checkoutDlg);payMethodSel=$("#pay-method",checkoutDlg);payClearBtn=$("#pay-clear-method",checkoutDlg);
 const syncPayClear=()=>{if(payClearBtn)payClearBtn.hidden=!payMethodSel.value};
 payMethodSel.addEventListener("change",syncPayClear);
 payClearBtn.onclick=()=>{payMethodSel.value="";syncPayClear()};
 const syncDelivery=()=>{
  const isHome=$('input[name="delivery"]:checked',checkoutDlg).value==="si";
  payAddrWrap.hidden=!isHome;
  payAddrIn.required=isHome;
  if(!isHome)payAddrIn.value="";
 };
 $$('input[name="delivery"]',checkoutDlg).forEach(r=>r.addEventListener("change",syncDelivery));
 $(".dlg-x",checkoutDlg).onclick=()=>checkoutDlg.close();
 $("#btn-pay-wa",checkoutDlg).onclick=()=>{
  const d=new FormData(payForm);
  const name=(d.get("name")||"").trim(),phone=(d.get("phone")||"").trim(),isHome=d.get("delivery")==="si",addr=(d.get("address")||"").trim(),pay=d.get("payment")||"";
  const lines=[
   tr("Hola Ritualogy, quiero comprar mi ritual:"),
   ...cartItems.map(it=>`• ${tr(it.n)} ×${it.qty} (${fmtCOP(getPrice(it.n)*it.qty)})`),
   `${tr("Total:")} ${fmtCOP(cartSubtotal())}`
  ];
  if(name)lines.push(`${tr("Nombre:")} ${name}`);
  if(phone)lines.push(`${tr("Teléfono:")} ${phone}`);
  lines.push(isHome?`${tr("Entrega: Envío a domicilio")}${addr?` — ${addr}`:""}`:tr("Entrega: Sin domicilio"));
  if(pay)lines.push(`${tr("Método de pago:")} ${tr(pay)}`);
  window.open(`https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(lines.join("\n"))}`,"_blank","noopener,noreferrer");
 };
 payForm.onsubmit=e=>{
  e.preventDefault();
  const d=new FormData(payForm);
  const name=d.get("name"),isHome=d.get("delivery")==="si",addr=d.get("address"),pay=tr(d.get("payment"));
  payForm.hidden=true;
  paySum.hidden=true;
  const msg=isHome
   ?trFmt("Coordinaremos tu pago por <b>{pay}</b> ({total}) con envío a domicilio en <b>{addr}</b>. Pronto te contactaremos para confirmar tu ritual.",{pay,total:fmtCOP(cartSubtotal()),addr})
   :trFmt("Coordinaremos tu pago por <b>{pay}</b> ({total}) sin envío a domicilio. Pronto te contactaremos para confirmar tu ritual.",{pay,total:fmtCOP(cartSubtotal())});
  payOk.innerHTML=`<strong>${trFmt("¡Pedido recibido, {name}!",{name})}</strong><p>${msg}</p>`;
  payOk.hidden=false;
  cartItems=[];
  saveCart(cartItems);
  renderCart();
 };
 checkoutDlg._syncDelivery=syncDelivery;
 checkoutDlg._syncPayClear=syncPayClear;
};
renderCheckoutShell();
document.body.append(checkoutDlg);
onLang(renderCheckoutShell);

const CART_KEY="ritualogy-cart";
const loadCart=()=>{try{return JSON.parse(localStorage.getItem(CART_KEY))||[]}catch{return[]}};
const saveCart=items=>{try{localStorage.setItem(CART_KEY,JSON.stringify(items))}catch{}};
const fmtCOP=n=>new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0}).format(n);
const CATALOG=[...DATA.lineas,...DATA.universos,...DATA.kits];
const getPrice=name=>{const m=CATALOG.find(x=>x.n===name);return m&&m.precio?m.precio:0};
let cartItems=loadCart();
const cartSubtotal=()=>cartItems.reduce((s,it)=>s+getPrice(it.n)*it.qty,0);
const renderCart=()=>{
 $("#cart-t",cartDlg).textContent=tr("Tu carrito");
 $(".dlg-x",cartDlg).setAttribute("aria-label",tr("Cerrar"));
 $("#cart-empty",cartDlg).textContent=tr("Aún no has añadido rituales a tu carrito.");
 $("#cart-total-lbl",cartDlg).textContent=tr("Total a pagar");
 $("#btn-checkout",cartDlg).textContent=tr("Ir a pagar");
 const total=cartItems.reduce((s,it)=>s+it.qty,0);
 const sum=cartSubtotal();
 const badge=$("#cart-count");
 if(badge){badge.textContent=String(total);badge.hidden=total===0}
 const emptyEl=$("#cart-empty",cartDlg),listEl=$("#cart-list",cartDlg),checkoutBtn=$("#btn-checkout",cartDlg),totalVal=$("#cart-total-val",cartDlg);
 if(checkoutBtn)checkoutBtn.disabled=!cartItems.length;
 if(totalVal)totalVal.textContent=fmtCOP(sum);
 if(!cartItems.length){emptyEl.hidden=false;listEl.hidden=true;listEl.innerHTML="";return}
 emptyEl.hidden=true;listEl.hidden=false;
 listEl.innerHTML=cartItems.map((it,i)=>{const sub=getPrice(it.n)*it.qty;return `<li class="cart-item"><div class="cart-info"><strong>${tr(it.n)}</strong>${sub?`<small>${fmtCOP(sub)}</small>`:""}</div><div class="cart-qty"><button type="button" data-cart-dec="${i}" aria-label="${tr("Quitar uno")}">−</button><span>${it.qty}</span><button type="button" data-cart-inc="${i}" aria-label="${tr("Agregar uno")}">+</button><button type="button" class="cart-rm" data-cart-rm="${i}" aria-label="${tr("Eliminar")} ${tr(it.n)}" title="${tr("Eliminar")}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg></button></div></li>`}).join("");
};
const addToCart=name=>{
 const found=cartItems.find(it=>it.n===name);
 if(found)found.qty++;else cartItems.push({n:name,qty:1});
 saveCart(cartItems);renderCart();
};
renderCart();
onLang(renderCart);

document.addEventListener("click",e=>{
 const b=e.target.closest("[data-add-cart]");
 if(!b)return;
 addToCart(b.dataset.addCart);
 const orig=b.dataset.origLabel||b.textContent;
 b.dataset.origLabel=orig;
 b.textContent=tr("Agregado ✓");
 clearTimeout(b._t);
 b._t=setTimeout(()=>{b.textContent=orig},1400);
});
cartDlg.addEventListener("click",e=>{
 const inc=e.target.closest("[data-cart-inc]"),dec=e.target.closest("[data-cart-dec]"),rm=e.target.closest("[data-cart-rm]");
 if(inc){cartItems[Number(inc.dataset.cartInc)].qty++;saveCart(cartItems);renderCart();return}
 if(dec){const i=Number(dec.dataset.cartDec);cartItems[i].qty--;if(cartItems[i].qty<=0)cartItems.splice(i,1);saveCart(cartItems);renderCart();return}
 if(rm){cartItems.splice(Number(rm.dataset.cartRm),1);saveCart(cartItems);renderCart();return}
});
const closeCart=()=>{
 if(!cartDlg.open||cartDlg.classList.contains("closing"))return;
 if(matchMedia("(prefers-reduced-motion:reduce)").matches){cartDlg.close();return}
 cartDlg.classList.add("closing");
 const onEnd=e=>{if(e.target!==cartDlg||e.pseudoElement)return;cartDlg.removeEventListener("animationend",onEnd);cartDlg.classList.remove("closing");cartDlg.close()};
 cartDlg.addEventListener("animationend",onEnd);
};
$("#btn-cart").onclick=()=>{cartDlg.classList.remove("closing");openModal(cartDlg)};
cartDlg.addEventListener("close",syncModalLock);
$(".dlg-x",cartDlg).onclick=closeCart;
cartDlg.addEventListener("cancel",e=>{e.preventDefault();closeCart()});
cartDlg.addEventListener("click",e=>{
 if(e.target!==cartDlg)return;
 const r=cartDlg.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeCart();
});
$("#btn-checkout",cartDlg).onclick=()=>{
 if(!cartItems.length)return;
 cartDlg.classList.remove("closing");
 cartDlg.close();
 payForm.reset();
 checkoutDlg._syncDelivery();
 checkoutDlg._syncPayClear();
 payForm.hidden=false;
 payOk.hidden=true;
 paySum.hidden=false;
 paySum.innerHTML=`<ul class="pay-sum-list">${cartItems.map(it=>`<li><span>${tr(it.n)} <em>×${it.qty}</em></span><strong>${fmtCOP(getPrice(it.n)*it.qty)}</strong></li>`).join("")}</ul><div class="pay-sum-tot"><span>${tr("Total a pagar")}</span><strong>${fmtCOP(cartSubtotal())}</strong></div>`;
 openModal(checkoutDlg);
};
checkoutDlg.addEventListener("close",syncModalLock);
checkoutDlg.addEventListener("click",e=>{if(e.target===checkoutDlg)checkoutDlg.close()});

/* ===== WIDGETS FLOTANTES (BACK TO TOP + WHATSAPP) ===== */
const fabStack=document.createElement("div");
fabStack.className="fab-stack";
fabStack.innerHTML=`
 <button class="fab-btn fab-top" id="btn-top" type="button" aria-label="Volver arriba" title="Volver arriba">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg>
 </button>
 <a class="fab-btn fab-wa" id="btn-wa" href="https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(WHATSAPP_MSG)}" target="_blank" rel="noopener noreferrer" aria-label="Escríbenos por WhatsApp" title="Escríbenos por WhatsApp">
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.82 11.82 0 0 0 12.06 0C5.49 0 .14 5.35.14 11.92c0 2.1.55 4.15 1.59 5.96L0 24l6.29-1.65a11.88 11.88 0 0 0 5.77 1.47h.01c6.57 0 11.92-5.35 11.92-11.92a11.85 11.85 0 0 0-3.47-8.42ZM12.06 21.8h-.01a9.88 9.88 0 0 1-5.04-1.38l-.36-.21-3.73.98 1-3.64-.24-.37a9.87 9.87 0 0 1-1.52-5.26c0-5.46 4.44-9.9 9.9-9.9 2.64 0 5.13 1.03 7 2.9a9.84 9.84 0 0 1 2.9 7c0 5.46-4.44 9.88-9.9 9.88Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35Z"/></svg>
 </a>`;
document.body.append(fabStack);
const topBtn=$("#btn-top",fabStack),waBtn=$("#btn-wa",fabStack);
const renderFabs=()=>{
 topBtn.setAttribute("aria-label",tr("Volver arriba"));topBtn.title=tr("Volver arriba");
 waBtn.setAttribute("aria-label",tr("Escríbenos por WhatsApp"));waBtn.title=tr("Escríbenos por WhatsApp");
 waBtn.href=`https://wa.me/${WHATSAPP_NUM}?text=${encodeURIComponent(tr(WHATSAPP_MSG))}`;
};
onLang(renderFabs);
window._topBtn=topBtn;
queueScroll();
topBtn.onclick=()=>window.scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});

/* ===== APLICAR IDIOMA GUARDADO AL INICIAR ===== */
{let savedLang="es";try{savedLang=localStorage.getItem("ritualogy-lang")||"es"}catch{}if(savedLang!=="es"&&LANG_CODES.has(savedLang))applyLang(savedLang)}
