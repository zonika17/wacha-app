(() => {
const CFG=window.FZ_CONFIG||{};
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const S={docs:{},user:null,estado:'cargando',ia:false,fotos:false,urls:{},ideas:{},q:''};
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const okUrl=u=>/^https:\/\//i.test(String(u||''));
const rid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);
const hoy0=()=>{const t=new Date();t.setHours(0,0,0,0);return t};
const md=v=>{if(!v||!/^\d{2}-\d{2}$/.test(v))return null;const[m,d]=v.split('-').map(Number);return m>=1&&m<=12&&d>=1&&d<=31?{m,d}:null};
function diasPara(v){const p=md(v);if(!p)return null;const t=hoy0();let n=new Date(t.getFullYear(),p.m-1,p.d);if(n<t)n=new Date(t.getFullYear()+1,p.m-1,p.d);return Math.round((n-t)/864e5)}
const fechaTxt=v=>{const p=md(v);return p?`${p.d} de ${MESES[p.m-1]}`:''};
function diasDesde(iso){if(!iso)return null;const d=new Date(iso);if(isNaN(d))return null;d.setHours(0,0,0,0);return Math.round((hoy0()-d)/864e5)}
const lleno=v=>Array.isArray(v)?v.length>0:!!String(v??'').trim();
const nom=a=>a.apodo||String(a.nombre||'').split(' ')[0]||'tu amiga';
function colorDe(a){let h=0;for(const ch of String(a.nombre||'x'))h=(h*31+ch.charCodeAt(0))%360;return`hsl(${h} 45% 45%)`}
const avatar=(a,lg)=>`<span class="avatar${lg?' lg':''}" style="background:${colorDe(a)}" aria-hidden="true">${esc(nom(a).slice(0,2).toUpperCase())}</span>`;
const dinero=(n,m)=>{try{return new Intl.NumberFormat('es-ES',{style:'currency',currency:m||'EUR'}).format(+n||0)}catch{return(+n||0).toFixed(2)+' '+(m||'')}};
function toast(t){const el=$('#toast');el.textContent=t;el.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>el.hidden=true,2600)}
function estado(html){const el=$('#status');if(!html){el.hidden=true;el.innerHTML='';return}el.innerHTML=`<div class="notice">${html}</div>`;el.hidden=false}
const amigas=()=>Object.entries(S.docs).filter(([,d])=>d.tipo==='amiga').map(([id,d])=>({id,...d})).sort((a,b)=>nom(a).localeCompare(nom(b),'es'));
const regalos=()=>Object.entries(S.docs).filter(([,d])=>d.tipo==='regalo').map(([id,d])=>({id,...d})).sort((a,b)=>String(b.creado||'').localeCompare(String(a.creado||'')));

// ---------- Guardado (libreta privada de cada persona) ----------
async function guardar(id,data){
  S.docs[id]=data;render();
  try{await B.guardar(id,data);return true}catch(e){fallo(e);return false}
}
async function borrar(id){delete S.docs[id];render();try{await B.borrar(id)}catch(e){fallo(e)}}
function fallo(e){console.error(e);estado('No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.')}
const mod=(id,fn)=>{const d=structuredClone(S.docs[id]||{});fn(d);d.actualizada=new Date().toISOString();return guardar(id,d)};

// ---------- Crecimiento de cada planta ----------
const ETAPAS=['Semilla','Brote','Plantita','Con hojas','Con capullos','En flor'];
const CAMPOS=['cumple','ciudad','gustos','direccion','familia'];
function crecimiento(a){
  let p=Math.round(CAMPOS.filter(k=>lleno(a[k])).length/CAMPOS.length*45);
  const sin=diasDesde(a.ultimoContacto);
  p+=sin===null?0:sin<=14?18:sin<=30?11:sin<=60?5:1;
  p+=Math.min(a.contactos||0,6)*3;
  p+=Math.min((a.gusta||[]).length,4)*4;
  if(regalos().some(g=>g.amigaId===a.id&&g.estado!=='juntando'))p+=6;
  p=Math.min(100,p);
  return{p,nivel:p<8?0:p<20?1:p<38?2:p<56?3:p<75?4:5,sed:sin===null||sin>(a.frecuencia||30)};
}
function rnd(seed){let s=0;for(const ch of seed)s=(s*31+ch.charCodeAt(0))>>>0;return()=>{s=(s*1103515245+12345)>>>0;return(s%1000)/1000}}
// Jardín: margaritas, tulipanes y flores de cinco pétalos
function plantaSVG(a,nivel){
  const r=rnd(a.id||'x'),cx=59,base=140;
  const alto=[0,20,44,68,88,104][nivel],curva=(r()-.5)*18,top=base-alto,tx=cx+curva*.6;
  let s=`<ellipse cx="${cx}" cy="${base+2}" rx="30" ry="6" fill="var(--soil2)" opacity=".55"/>`;
  if(nivel===0)return s+`<path d="M${cx-14} ${base}q14-14 28 0z" fill="var(--soil2)"/><ellipse cx="${cx}" cy="${base-5}" rx="5" ry="3.5" fill="#7A5A3A"/><path d="M${cx} ${base-8}q2-6 6-7" stroke="var(--stem)" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  s+=`<g class="sway"><path d="M${cx} ${base} Q${cx+curva} ${base-alto*.55} ${tx} ${top}" stroke="var(--stem)" stroke-width="${2.5+nivel*.5}" fill="none" stroke-linecap="round"/>`;
  const hojas=nivel===1?1:nivel+1;
  for(let i=0;i<hojas;i++){const t=nivel===1?1:(i+1)/(hojas+.6);const y=base-alto*t,x=cx+curva*t*.9;const lado=i%2?1:-1;const tam=8+nivel*1.6+r()*3;const ang=lado*(35+r()*20);
    s+=`<ellipse cx="${x+lado*tam*.8}" cy="${y-2}" rx="${tam}" ry="${tam*.42}" transform="rotate(${ang} ${x+lado*tam*.8} ${y-2})" fill="var(--${i%2?'leaf1':'leaf2'})"/>`;
    if(nivel===1)s+=`<ellipse cx="${x-lado*tam*.8}" cy="${y-2}" rx="${tam}" ry="${tam*.42}" transform="rotate(${-ang} ${x-lado*tam*.8} ${y-2})" fill="var(--leaf1)"/>`}
  const FLORES=['#FA6061','#F48FB1','#FF8A65','#BA68C8','#F6B93B','#7EA7F7','#FF6F91'],col=FLORES[Math.floor(r()*FLORES.length)];
  if(nivel===4){for(const[dx,dy]of[[0,0],[-14,22],[13,34]]){if(alto<dy+10)continue;s+=`<ellipse cx="${tx+dx*.6}" cy="${top+dy}" rx="5" ry="7" fill="${col}"/>`}}
  if(nivel===5){const tipo=Math.floor(r()*3);const flor=(x,y,R)=>{let f='';if(tipo===0){for(let k=0;k<8;k++)f+=`<ellipse cx="${x}" cy="${y-R*.75}" rx="${R*.32}" ry="${R*.6}" fill="${col}" transform="rotate(${k*45} ${x} ${y})"/>`;f+=`<circle cx="${x}" cy="${y}" r="${R*.32}" fill="#F4C542"/>`}
      else if(tipo===1){f+=`<path d="M${x-R*.7} ${y-R*.2}q0 ${R*1.1} ${R*.7} ${R*1.1}q${R*.7} 0 ${R*.7}-${R*1.1}l-${R*.35} ${R*.35}l-${R*.35}-${R*.7}l-${R*.35} ${R*.7}z" fill="${col}"/>`}
      else{for(let k=0;k<5;k++)f+=`<circle cx="${x}" cy="${y-R*.55}" r="${R*.45}" fill="${col}" transform="rotate(${k*72} ${x} ${y})"/>`;f+=`<circle cx="${x}" cy="${y}" r="${R*.28}" fill="#FFF3C4"/>`}return f};
    if(alto>70){const bx=cx+curva*.5,by=base-alto*.5;s+=`<path d="M${bx} ${by} q16 -6 22 -18" stroke="var(--stem)" stroke-width="2.5" fill="none" stroke-linecap="round"/>`+flor(bx+22,by-20,10)}
    s+=flor(tx,top,17)}
  return s+'</g>';
}
const GOTA='<svg class="drop" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c3 4.2 6 7.6 6 11a6 6 0 0 1-12 0c0-3.4 3-6.8 6-11z" fill="#4A90D9"/></svg>';

// ---------- Vistas ----------
function vacio(){return`<div class="empty"><div class="hand">Tu jardín está listo para sembrar</div>
  <p class="muted" style="max-width:52ch;margin:8px auto 16px">Empieza importando tus contactos o los cumpleaños de tu calendario: así no tienes que escribir todo a mano.</p>
  <div class="row" style="justify-content:center"><button class="btn primary" data-act="importar">Importar amigas</button><button class="btn" data-act="nueva">+ Una amiga a mano</button></div></div>`}
function vistaJardin(){
  const am=amigas();
  if(!am.length)return`<div class="hero"><div><div class="eyebrow">Cuida a tu gente sin culpa</div><h1>Tu jardín de amistades</h1></div></div>${vacio()}`;
  const cs=am.map(a=>({a,c:crecimiento(a)})).sort((x,y)=>(y.c.sed-x.c.sed)||nom(x.a).localeCompare(nom(y.a),'es'));
  const sed=cs.filter(x=>x.c.sed).length,flor=cs.filter(x=>x.c.nivel===5).length;
  return`<div class="hero"><div><div class="eyebrow">Cuida a tu gente sin culpa</div><h1>Tu jardín de amistades</h1>
    <p class="muted" style="margin:4px 0 0">Cada planta crece con lo que sabes de ella y con cada charla. Las plantas nunca se marchitan: solo piden agua.</p></div>
    <div class="row"><span class="chip">${am.length} plantas</span>${sed?`<span class="chip sun">💧 ${sed} ${sed===1?'pide':'piden'} agua</span>`:''}${flor?`<span class="chip ok">💗 ${flor} en flor</span>`:''}</div></div>
  <div class="garden"><div class="beds">${cs.map(({a,c})=>`<a class="plant" href="#ficha-${esc(a.id)}" aria-label="${esc(nom(a))}: ${ETAPAS[c.nivel]}${c.sed?', pide agua':''}">
    ${c.sed?GOTA:''}<svg viewBox="0 0 118 150" aria-hidden="true">${plantaSVG(a,c.nivel)}</svg><span class="pl">${esc(nom(a))}</span><span class="st">${ETAPAS[c.nivel]}</span></a>`).join('')}</div></div>
  <div class="row" style="margin-top:14px"><a class="btn" href="#hoy">Qué hacer hoy</a><button class="btn ghost" data-act="importar">Importar más</button></div>`;
}
function sugerencias(){
  const out=[];
  for(const a of amigas()){
    const n=nom(a),dc=diasPara(a.cumple),sin=diasDesde(a.ultimoContacto);
    if(dc!==null&&dc<=30)out.push({p:dc<=7?100-dc:70-dc,ico:'🎂',tipo:'cumple',id:a.id,
      t:dc===0?`¡Hoy es el cumpleaños de ${n}!`:`El cumple de ${n} es ${dc===1?'mañana':'en '+dc+' días'}`,
      d:dc===0?'Llámala o mándale un audio: hoy cuenta más que nunca.':`Es el ${fechaTxt(a.cumple)}. ${(a.gusta||[]).length?'Ya sabes cosas que le gustan: buen momento para pensar el regalo.':'Pídele que te mande fotos de cosas que le gusten.'}`,
      acc:[['ideas','Ideas de regalo'],['grupo','Regalo en grupo']]});
    if(sin===null)out.push({p:25,ico:'🌱',tipo:'cuidar',id:a.id,t:`Aún no registras tu última charla con ${n}`,d:'Cuando hables con ella, márcalo y su planta crecerá.',acc:[['charla','Hablé con ella hoy']]});
    else if(sin>=(a.frecuencia||30))out.push({p:45+Math.min(sin,90)/6,ico:'💧',tipo:'cuidar',id:a.id,t:`Hace ${sin} días que no hablas con ${n}`,d:'Un mensaje corto basta para que sepa que piensas en ella.',acc:[['charla','Ya le escribí']]});
    const falta=['cumple','gustos','direccion'].filter(k=>!lleno(a[k]));
    if(falta.length&&!(dc!==null&&dc<=30))out.push({p:12,ico:'✍️',tipo:'saber',id:a.id,t:`Te faltan datos de ${n}`,d:'Mándale un mensaje con unas preguntas y pega aquí su respuesta: la app la ordena sola.',acc:[['pedir','Pedirle sus datos'],['pegar','Pegar su respuesta']]});
  }
  for(const g of regalos())if(g.estado==='juntando'){const a=S.docs[g.amigaId];const faltan=(g.participantes||[]).filter(x=>!x.pagado).length;
    if(faltan)out.push({p:65,ico:'🎁',tipo:'cumple',regalo:g.id,t:`Regalo para ${a?nom(a):'tu amiga'}: faltan ${faltan} por pagar`,d:'Recuérdales con el mensaje del grupo; ya lleva el enlace de pago.',acc:[['verregalo','Ver el regalo']]})}
  return out.sort((x,y)=>y.p-x.p);
}
function vistaHoy(){
  const am=amigas();const f=new Date().toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'});
  if(!am.length)return`<div class="hero"><div><div class="eyebrow">${esc(f)}</div><h1>Hoy</h1></div></div>${vacio()}`;
  const sg=sugerencias(),ver=S.todas?sg:sg.slice(0,5);
  const prox=am.map(a=>({a,d:diasPara(a.cumple)})).filter(x=>x.d!==null).sort((x,y)=>x.d-y.d).slice(0,6);
  const conCumple=am.filter(a=>md(a.cumple)).length;
  return`<div class="hero"><div><div class="eyebrow">${esc(f)}</div><h1>Lo que puedes hacer hoy</h1></div></div>
  <div class="grid2"><section class="panel"><h2>Para cuidar a tu gente</h2>
    ${ver.map(s=>`<div class="sug"><span class="ico ${s.tipo}" aria-hidden="true">${s.ico}</span><div style="flex:1;min-width:0"><h3>${esc(s.t)}</h3><p class="muted">${esc(s.d)}</p>
      <div class="row">${s.acc.map(([k,l])=>`<button class="btn sm${k==='charla'?' leaf':''}" data-act="s-${k}" data-id="${esc(s.id||'')}" data-regalo="${esc(s.regalo||'')}">${esc(l)}</button>`).join('')}${s.id?`<a class="btn sm ghost" href="#ficha-${esc(s.id)}">Ver ficha</a>`:''}</div></div></div>`).join('')||'<p class="muted">Todo al día. Disfruta a tus amigas.</p>'}
    ${sg.length>5?`<button class="btn sm ghost" data-act="todas">${S.todas?'Ver menos':`Ver ${sg.length-5} más`}</button>`:''}
  </section><div class="stack">
    <section class="panel"><h2>Próximos cumpleaños</h2>
      ${prox.map(({a,d})=>`<a class="bday" href="#ficha-${esc(a.id)}">${avatar(a)}<div><b>${esc(nom(a))}</b><div class="muted small">${esc(fechaTxt(a.cumple))}</div></div><div class="when"><div class="n">${d===0?'🎂':d}</div><div class="muted small">${d===0?'hoy':d===1?'día':'días'}</div></div></a>`).join('')||'<p class="muted">Añade cumpleaños en las fichas.</p>'}
    </section>
    <section class="panel"><h2>Que tu teléfono te avise</h2><p class="muted small" style="margin:4px 0 10px">Descarga tus ${conCumple} cumpleaños como calendario: tu teléfono te avisará tres días antes de cada uno, cada año.</p>
      <button class="btn leaf" data-act="ics" ${conCumple?'':'disabled'}>📅 Añadir a mi calendario</button></section>
  </div></div>`;
}
function vistaAmigas(){
  const q=S.q.toLowerCase(),todas=amigas(),am=todas.filter(a=>!q||[a.nombre,a.apodo,a.ciudad,a.pais].join(' ').toLowerCase().includes(q));
  return`<div class="hero"><div><div class="eyebrow">${todas.length} fichas</div><h1>Mis amigas</h1></div><div class="row"><button class="btn" data-act="importar">Importar</button><button class="btn primary" data-act="nueva">+ Nueva amiga</button></div></div>
  ${todas.length?`<input id="buscar" class="search" type="search" placeholder="Buscar por nombre, ciudad o país" value="${esc(S.q)}" aria-label="Buscar amiga">
  <div class="cards">${am.map(a=>{const d=diasPara(a.cumple),sin=diasDesde(a.ultimoContacto),c=crecimiento(a);return`<a class="card" href="#ficha-${esc(a.id)}">
    <div class="who">${avatar(a)}<div><b>${esc(nom(a))}</b><div class="muted small">${esc([a.ciudad,a.pais].filter(Boolean).join(', ')||a.nombre)}</div></div></div>
    <div class="row">${d!==null?`<span class="chip ${d<=30?'hot':''}">🎂 ${esc(fechaTxt(a.cumple))}</span>`:''}<span class="chip ${c.sed?'sun':'ok'}">${c.sed?'💧 pide agua':ETAPAS[c.nivel]}</span>${(a.gusta||[]).length?`<span class="chip">♥ ${(a.gusta||[]).length}</span>`:''}</div>
    <div class="muted small">${sin===null?'Sin charlas registradas':sin===0?'Hablaron hoy':`Última charla hace ${sin} días`}</div></a>`}).join('')||'<p class="muted">Nadie coincide con esa búsqueda.</p>'}</div>`:'<div style="margin-top:14px">'+vacio()+'</div>'}`;
}
const CAMPOS_FICHA=[['cumple','Cumpleaños'],['ciudad','Ciudad'],['pais','País'],['gustos','Lo que le encanta'],['familia','Su gente (pareja, hijos)'],['direccion','Dirección para mandarle algo'],['notas','Notas privadas']];
function valor(a,k){if(k==='cumple')return a.cumple?fechaTxt(a.cumple)+(+a.anio?' de '+a.anio:''):'';return a[k]||''}
function vistaFicha(id){
  const a=S.docs[id];if(!a||a.tipo!=='amiga')return S.estado==='cargando'?'<p class="muted">Cargando ficha…</p>':`<div class="empty"><div class="hand">No encuentro esta ficha</div><a class="btn" href="#amigas">Volver</a></div>`;
  const f={id,...a},c=crecimiento(f),sin=diasDesde(a.ultimoContacto),ideas=S.ideas[id];
  const gs=regalos().filter(g=>g.amigaId===id);
  return`<a class="btn sm ghost" href="#amigas" style="margin-bottom:10px">← Mis amigas</a>
  <div class="fhead">${avatar(f,1)}<div style="flex:1;min-width:200px"><div class="hand">${esc(nom(f))}</div><h1>${esc(a.nombre||'')}</h1>
    <div class="row" style="margin-top:6px"><span class="chip ${c.sed?'sun':'ok'}">${c.sed?'💧 Pide agua':'🌱 '+ETAPAS[c.nivel]}</span><span class="chip">${sin===null?'Sin charlas registradas':sin===0?'Hablaron hoy':`Última charla hace ${sin} días`}</span></div></div></div>
  <div class="row" style="margin-bottom:18px"><button class="btn leaf" data-act="s-charla" data-id="${esc(id)}">💬 Hablé con ella hoy</button><button class="btn" data-act="editar" data-id="${esc(id)}">Editar ficha</button>
    <button class="btn" data-act="s-pedir" data-id="${esc(id)}">Pedirle sus datos</button><button class="btn" data-act="s-pegar" data-id="${esc(id)}">Pegar su respuesta</button></div>
  <div class="grid2"><div class="stack">
    <section class="panel"><h2>Lo que sabes de ${esc(nom(f))}</h2><dl class="facts" style="margin:12px 0 0">${CAMPOS_FICHA.map(([k,l])=>{const v=valor(a,k);return`<dt>${esc(l)}${k==='notas'||k==='direccion'?' 🔒':''}</dt><dd class="${v?'':'none'}">${esc(v||'Sin apuntar')}</dd>`}).join('')}</dl></section>
    <section class="panel"><div class="row" style="justify-content:space-between"><h2>Lo que le gusta</h2><div class="row"><button class="btn sm" data-act="add-link" data-id="${esc(id)}">+ Enlace</button>${S.fotos?`<label class="btn sm" style="cursor:pointer">+ Foto<input type="file" accept="image/*" data-act="add-foto" data-id="${esc(id)}" hidden></label>`:''}</div></div>
      <p class="muted small" style="margin:4px 0 0">Guarda aquí las fotos o enlaces de cosas que te mande o que sabes que le gustan.${S.ia?' Claude les pone etiquetas.':''}</p>
      ${(a.gusta||[]).length?`<div class="likes">${a.gusta.map(g=>`<div class="like"><div class="ph">${g.foto?(S.urls[g.foto]?`<img src="${esc(S.urls[g.foto])}" alt="${esc(g.titulo||'Foto')}">`:'🖼️'):'🔗'}</div><div class="tx"><b>${esc(g.titulo||'Sin título')}</b>${g.nota?`<span class="muted">${esc(g.nota)}</span>`:''}${(g.tags||[]).length?`<span class="row">${g.tags.slice(0,4).map(t=>`<span class="chip">${esc(t)}</span>`).join('')}</span>`:''}
        <span class="row">${okUrl(g.url)?`<a class="btn sm" href="${esc(g.url)}" target="_blank" rel="noopener">Abrir</a>`:''}<button class="btn sm ghost" data-act="del-like" data-id="${esc(id)}" data-like="${esc(g.id)}" aria-label="Quitar">Quitar</button></span></div></div>`).join('')}</div>`:'<p class="muted" style="margin:10px 0 0">Todavía nada. Pídele que te mande fotos de cosas que le encantan.</p>'}
    </section></div>
    <div class="stack"><section class="panel"><h2>Ideas de regalo</h2><p class="muted small" style="margin:4px 0 10px">A partir de lo que le gusta y lo que sabes de ella.</p>
      ${S.ia?`<button class="btn primary" data-act="s-ideas" data-id="${esc(id)}" ${ideas==='cargando'?'disabled':''}>${ideas==='cargando'?'Pensando…':ideas?'Otras ideas':'✨ Darme ideas'}</button>`:'<p class="muted small">Las ideas con Claude se activan al conectar la app a Supabase.</p>'}
      ${Array.isArray(ideas)?`<div class="ideas">${ideas.map(i=>`<div class="idea"><b>${esc(i.idea)}</b>${i.precio?` <span class="chip">${esc(i.precio)}</span>`:''}<p class="muted small" style="margin:4px 0 8px">${esc(i.por_que||'')}</p>
        <div class="row">${i.busqueda?`<a class="btn sm" href="https://www.google.com/search?tbm=shop&q=${encodeURIComponent(i.busqueda)}" target="_blank" rel="noopener">Buscar en tiendas</a>`:''}<button class="btn sm leaf" data-act="s-grupo" data-id="${esc(id)}" data-titulo="${esc(i.idea)}">Regalo en grupo</button></div></div>`).join('')}</div>`:''}
      ${typeof ideas==='string'&&ideas!=='cargando'?`<p class="muted small">${esc(ideas)}</p>`:''}
    </section>
    <section class="panel"><div class="row" style="justify-content:space-between"><h2>Regalos en grupo</h2><button class="btn sm" data-act="s-grupo" data-id="${esc(id)}">+ Organizar</button></div>
      ${gs.length?gs.map(g=>`<a class="bday" href="#regalo-${esc(g.id)}"><span class="ico cumple">🎁</span><div><b>${esc(g.titulo||'Regalo')}</b><div class="muted small">${esc(ESTADOS[g.estado]||'')}</div></div><span class="when muted small">${dinero(g.total,g.moneda)}</span></a>`).join(''):'<p class="muted small" style="margin:8px 0 0">Ninguno todavía.</p>'}
    </section>
    <button class="btn ghost sm" data-act="borrar" data-id="${esc(id)}" style="align-self:flex-start">Borrar ficha</button></div></div>`;
}
const ESTADOS={juntando:'Juntando el dinero',comprado:'Comprado',entregado:'Entregado'};
function vistaRegalos(){
  const gs=regalos();
  return`<div class="hero"><div><div class="eyebrow">Entre varias, desde cualquier país</div><h1>Regalos en grupo</h1>
    <p class="muted" style="margin:4px 0 0;max-width:62ch">Organiza quién pone cuánto. Cada amiga paga su parte por PayPal, con un enlace que ya lleva la cantidad, o con el enlace de pago que tú pongas; la compra se hace en la tienda.</p></div>
    <button class="btn primary" data-act="s-grupo" data-id="">+ Nuevo regalo</button></div>
  ${gs.length?`<div class="cards">${gs.map(g=>{const a=S.docs[g.amigaId],ps=g.participantes||[],pag=ps.filter(x=>x.pagado).length;return`<a class="card" href="#regalo-${esc(g.id)}"><div class="who"><span class="ico cumple" aria-hidden="true">🎁</span><div><b>${esc(g.titulo||'Regalo')}</b><div class="muted small">Para ${esc(a?nom({...a}):'—')}</div></div></div>
    <div class="money" style="font-size:22px">${dinero(g.total,g.moneda)}</div><div class="progress" aria-label="${pag} de ${ps.length} pagaron"><span style="width:${ps.length?pag/ps.length*100:0}%"></span></div>
    <div class="row"><span class="chip ${g.estado==='juntando'?'sun':'ok'}">${esc(ESTADOS[g.estado])}</span><span class="muted small">${pag} de ${ps.length} pagaron</span></div></a>`}).join('')}</div>`
  :`<div class="empty"><div class="hand">Ningún regalo en marcha</div><p class="muted">Cuando se acerque un cumpleaños, organízalo aquí con las demás.</p></div>`}`;
}
function vistaRegalo(id){
  const g=S.docs[id];if(!g||g.tipo!=='regalo')return S.estado==='cargando'?'<p class="muted">Cargando…</p>':`<div class="empty"><div class="hand">No encuentro este regalo</div><a class="btn" href="#regalos">Volver</a></div>`;
  const a=S.docs[g.amigaId],ps=g.participantes||[],n=ps.length||1,parte=(+g.total||0)/n,pag=ps.filter(x=>x.pagado).length;
  const paso=g.estado==='juntando'?0:g.estado==='comprado'?1:2;
  return`<a class="btn sm ghost" href="#regalos" style="margin-bottom:10px">← Regalos</a>
  <div class="hero"><div><div class="eyebrow">Para ${esc(a?nom({...a}):'tu amiga')}</div><h1>${esc(g.titulo||'Regalo en grupo')}</h1></div><button class="btn" data-act="editar-regalo" data-regalo="${esc(id)}">Editar</button></div>
  <div class="steps"><div class="step ${paso>0?'done':'on'}"><b>1 · Juntar el dinero</b>${pag} de ${ps.length} pagaron</div><div class="step ${paso>1?'done':paso===1?'on':''}"><b>2 · Comprar en la tienda</b>${esc(g.tienda||'Elige la tienda')}</div><div class="step ${paso===2?'on':''}"><b>3 · Entregar</b>${g.recibo?'Recibo apuntado':'Y apuntar el recibo'}</div></div>
  <div class="grid2"><section class="panel"><div class="row" style="justify-content:space-between;align-items:baseline"><div class="money">${dinero(g.total,g.moneda)}</div><span class="muted small">${dinero(parte,g.moneda)} cada una</span></div>
    <div class="progress" style="margin:10px 0 14px"><span style="width:${ps.length?pag/ps.length*100:0}%"></span></div>
    <div>${ps.map((p,i)=>`<div class="member"><span class="avatar" style="width:34px;height:34px;font-size:13px;background:${colorDe({nombre:p.nombre})}" aria-hidden="true">${esc(String(p.nombre||'?').slice(0,2).toUpperCase())}</span><div class="nm"><b>${esc(p.nombre)}</b></div>
      <button class="btn sm ${p.pagado?'leaf':''}" data-act="pagado" data-regalo="${esc(id)}" data-i="${i}" aria-pressed="${!!p.pagado}">${p.pagado?'✓ Pagó':'Marcar pagado'}</button></div>`).join('')||'<p class="muted">Añade a las participantes en «Editar».</p>'}</div>
  </section><div class="stack"><section class="panel"><h2>Mensaje para el grupo</h2><p class="muted small" style="margin:4px 0 8px">Cópialo y pégalo en vuestro chat.</p>
    <div class="msg" id="msg-grupo">${esc(mensajeGrupo(g,a,parte))}</div><div class="row" style="margin-top:10px"><button class="btn sm" data-act="copiar" data-from="msg-grupo">Copiar</button>${g.paypal?`<a class="btn sm leaf" href="${esc(ppLink(g,parte))}" target="_blank" rel="noopener">Probar el enlace de PayPal</a>`:''}${okUrl(g.enlacePago)?`<a class="btn sm" href="${esc(g.enlacePago)}" target="_blank" rel="noopener">Abrir enlace de pago</a>`:''}</div>
    ${g.paypal?`<p class="muted small" style="margin:10px 0 0">El dinero llega directo a tu cuenta de PayPal (paypal.me/${esc(g.paypal)}). Cuando alguien pague, márcala como pagada aquí.</p>`:`<p class="muted small" style="margin:10px 0 0">Para que cada una pague con PayPal, añade tu usuario de PayPal.me en «Editar».</p>`}</section>
    <section class="panel"><h2>Siguiente paso</h2>
      ${paso===0?`<p class="muted small" style="margin:4px 0 10px">Cuando estén todos los pagos, compra en la tienda y marca el regalo como comprado.</p><button class="btn primary" data-act="comprado" data-regalo="${esc(id)}">Ya lo compré</button>`
      :paso===1?`<p class="muted small" style="margin:4px 0 10px">Comprado${g.tienda?' en '+esc(g.tienda):''}. ${g.recibo?'Recibo: '+esc(g.recibo):'Apunta el recibo para que las demás vean qué se compró.'}</p><button class="btn leaf" data-act="entregado" data-regalo="${esc(id)}">Ya se lo dimos 🎉</button>`
      :`<p style="margin:4px 0 0">¡Entregado! ${a?esc(nom({...a}))+' tiene su regalo.':''}</p>`}
    </section><button class="btn ghost sm" data-act="borrar-regalo" data-regalo="${esc(id)}" style="align-self:flex-start">Borrar regalo</button></div></div>`;
}
const ultimoPaypal=()=>(regalos().find(g=>g.paypal)||{}).paypal||'';
function ppLink(g,parte){if(!g.paypal)return'';const n=Math.round((+parte||0)*100)/100;return`https://www.paypal.me/${encodeURIComponent(g.paypal)}${n>0?'/'+(Number.isInteger(n)?n:n.toFixed(2))+(g.moneda||'EUR'):''}`}
function mensajeGrupo(g,a,parte){
  const pp=ppLink(g,parte);
  return`¡Hola! 🎁 Organizamos un regalo para ${a?nom({...a}):'nuestra amiga'}: ${g.titulo||'un detalle'}.\nTotal: ${dinero(g.total,g.moneda)} · somos ${(g.participantes||[]).length}, te tocan ${dinero(parte,g.moneda)}.${pp?`\nPaga tu parte con PayPal (ya lleva la cantidad): ${pp}`:''}${g.enlacePago?`\n${pp?'O aquí':'Puedes pagar aquí'}: ${g.enlacePago}`:''}${g.fecha?`\nLo damos el ${new Date(g.fecha+'T12:00:00').toLocaleDateString('es-ES',{day:'numeric',month:'long'})}.`:''}\n¡Gracias! 💛`;
}

// ---------- Formularios ----------
function abrir(html){$('#modal').innerHTML=html;$('#overlay').hidden=false;setTimeout(()=>$('#modal').querySelector('input,textarea,select,button')?.focus(),30)}
function cerrar(){$('#overlay').hidden=true;$('#modal').innerHTML=''}
function opcionesDia(sel){return'<option value="">Día</option>'+Array.from({length:31},(_,i)=>`<option ${+sel===i+1?'selected':''}>${i+1}</option>`).join('')}
function opcionesMes(sel){return'<option value="">Mes</option>'+MESES.map((m,i)=>`<option value="${i+1}" ${+sel===i+1?'selected':''}>${m}</option>`).join('')}
function formAmiga(id){
  const a=id?S.docs[id]:{},p=md(a.cumple)||{};
  abrir(`<h2>${id?'Editar ficha':'Nueva amiga'}</h2><form id="f-amiga" data-id="${esc(id||'')}"><div class="fgrid">
    <label class="f full"><span>Nombre completo *</span><input name="nombre" required value="${esc(a.nombre||'')}"></label>
    <label class="f"><span>Cómo la llamas</span><input name="apodo" value="${esc(a.apodo||'')}"></label>
    <label class="f"><span>Cumpleaños</span><span class="row" style="flex-wrap:nowrap"><select name="dia" aria-label="Día">${opcionesDia(p.d)}</select><select name="mes" aria-label="Mes">${opcionesMes(p.m)}</select><input name="anio" inputmode="numeric" placeholder="Año" aria-label="Año" value="${esc(a.anio||'')}" style="max-width:80px"></span></label>
    <label class="f"><span>Ciudad</span><input name="ciudad" value="${esc(a.ciudad||'')}"></label>
    <label class="f"><span>País</span><input name="pais" value="${esc(a.pais||'')}"></label>
    <label class="f full"><span>Lo que le encanta</span><textarea name="gustos">${esc(a.gustos||'')}</textarea></label>
    <label class="f full"><span>Su gente (pareja, hijos, mascotas)</span><textarea name="familia">${esc(a.familia||'')}</textarea></label>
    <label class="f full"><span>Dirección para mandarle algo 🔒</span><textarea name="direccion">${esc(a.direccion||'')}</textarea></label>
    <label class="f full"><span>Notas privadas 🔒 (no las ve nadie más)</span><textarea name="notas">${esc(a.notas||'')}</textarea></label>
    <label class="f"><span>Avisarme si no hablamos en</span><select name="frecuencia">${[7,14,30,60,90].map(n=>`<option value="${n}" ${(a.frecuencia||30)===n?'selected':''}>${n} días</option>`).join('')}</select></label>
  </div><div class="mfoot"><button type="button" class="btn ghost" data-act="cerrar">Cancelar</button><button class="btn primary">Guardar</button></div></form>`);
}
async function guardarAmiga(form){
  const fd=new FormData(form),id=form.dataset.id||'a-'+rid(),prev=S.docs[id]||{tipo:'amiga',creada:new Date().toISOString(),gusta:[],contactos:0};
  const d=fd.get('dia'),m=fd.get('mes');
  const data={...structuredClone(prev),tipo:'amiga',nombre:String(fd.get('nombre')).trim(),apodo:String(fd.get('apodo')).trim(),cumple:d&&m?String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0'):'',anio:String(fd.get('anio')||'').replace(/\D/g,'').slice(0,4),
    ciudad:String(fd.get('ciudad')).trim(),pais:String(fd.get('pais')).trim(),gustos:String(fd.get('gustos')).trim(),familia:String(fd.get('familia')).trim(),direccion:String(fd.get('direccion')).trim(),notas:String(fd.get('notas')).trim(),frecuencia:+fd.get('frecuencia')||30,actualizada:new Date().toISOString()};
  if(!data.nombre)return;cerrar();await guardar(id,data);location.hash='ficha-'+id;toast('Ficha guardada');
}
function formRegalo(amigaId,titulo,regaloId){
  const g=regaloId?S.docs[regaloId]:{titulo:titulo||'',moneda:'EUR',participantes:[]};const am=amigas();
  if(!am.length){toast('Primero añade a una amiga');return}
  abrir(`<h2>${regaloId?'Editar regalo':'Organizar regalo en grupo'}</h2><form id="f-regalo" data-regalo="${esc(regaloId||'')}"><div class="fgrid">
    <label class="f"><span>Para</span><select name="amigaId">${am.map(a=>`<option value="${esc(a.id)}" ${(g.amigaId||amigaId)===a.id?'selected':''}>${esc(nom(a))}</option>`).join('')}</select></label>
    <label class="f"><span>Fecha de entrega</span><input type="date" name="fecha" value="${esc(g.fecha||'')}"></label>
    <label class="f full"><span>Qué le regalamos</span><input name="titulo" required value="${esc(g.titulo||'')}" placeholder="Ej.: la bolsa de rafia que vio en Oaxaca"></label>
    <label class="f"><span>Total</span><input name="total" inputmode="decimal" value="${esc(g.total||'')}" placeholder="60"></label>
    <label class="f"><span>Moneda</span><select name="moneda">${['EUR','USD','MXN','GBP','CHF','SGD'].map(m=>`<option ${g.moneda===m?'selected':''}>${m}</option>`).join('')}</select></label>
    <label class="f full"><span>Quiénes participan (una por línea, tú incluida)</span><textarea name="participantes" placeholder="Sonia&#10;Mirni&#10;Vane">${esc((g.participantes||[]).map(p=>p.nombre).join('\n'))}</textarea></label>
    <label class="f full"><span>Tu usuario de PayPal.me (lo que va después de paypal.me/)</span><input name="paypal" value="${esc(g.paypal||ultimoPaypal())}" placeholder="soniaguzman" autocomplete="off"></label>
    <label class="f full"><span>U otro enlace de pago (Tikkie…), empieza por https://</span><input name="enlacePago" value="${esc(g.enlacePago||'')}" placeholder="https://tikkie.me/…"></label>
    <label class="f"><span>Tienda</span><input name="tienda" value="${esc(g.tienda||'')}"></label>
    <label class="f"><span>Recibo o nota de compra</span><input name="recibo" value="${esc(g.recibo||'')}"></label>
  </div><p class="muted small" style="margin:10px 0 0">La app no mueve dinero: cada una paga a tu PayPal (o al enlace que pongas), y la app genera el enlace con su parte ya calculada. ¿No tienes PayPal.me? Se crea gratis en paypal.me desde tu cuenta de PayPal.</p>
  <div class="mfoot"><button type="button" class="btn ghost" data-act="cerrar">Cancelar</button><button class="btn primary">Guardar</button></div></form>`);
}
async function guardarRegalo(form){
  const fd=new FormData(form),id=form.dataset.regalo||'g-'+rid(),prev=S.docs[id]||{tipo:'regalo',estado:'juntando',creado:new Date().toISOString()};
  const antes=Object.fromEntries((prev.participantes||[]).map(p=>[p.nombre,p.pagado]));
  const nombres=String(fd.get('participantes')||'').split('\n').map(x=>x.trim()).filter(Boolean).slice(0,40);
  const enlace=String(fd.get('enlacePago')||'').trim();
  const pp=String(fd.get('paypal')||'').trim().replace(/^https?:\/\/(www\.)?paypal\.me\//i,'').replace(/[\/?#].*$/,'');
  if(pp&&!/^[A-Za-z0-9]{1,20}$/.test(pp))toast('El usuario de PayPal.me solo lleva letras y números');
  const data={...structuredClone(prev),amigaId:String(fd.get('amigaId')),titulo:String(fd.get('titulo')).trim(),fecha:String(fd.get('fecha')||''),total:Math.max(0,parseFloat(String(fd.get('total')).replace(',','.'))||0),moneda:String(fd.get('moneda')),
    participantes:nombres.map(n=>({nombre:n,pagado:!!antes[n]})),enlacePago:okUrl(enlace)?enlace:'',paypal:/^[A-Za-z0-9]{1,20}$/.test(pp)?pp:'',tienda:String(fd.get('tienda')).trim(),recibo:String(fd.get('recibo')).trim(),actualizado:new Date().toISOString()};
  if(enlace&&!okUrl(enlace))toast('El enlace debe empezar por https://');
  cerrar();await guardar(id,data);location.hash='regalo-'+id;
}
function formLink(id){
  abrir(`<h2>Algo que le gusta a ${esc(nom(S.docs[id]))}</h2><form id="f-link" data-id="${esc(id)}"><div class="fgrid">
    <label class="f full"><span>Enlace (https://…)</span><input name="url" placeholder="https://"></label>
    <label class="f full"><span>Qué es</span><input name="titulo" required placeholder="Ej.: pendientes dorados de aro"></label>
    <label class="f full"><span>Nota (opcional)</span><input name="nota" placeholder="Ej.: me lo mandó en junio"></label></div>
    <div class="mfoot"><button type="button" class="btn ghost" data-act="cerrar">Cancelar</button><button class="btn primary">Guardar</button></div></form>`);
}

// ---------- Importar (contactos, calendario o lista) ----------
function unfold(t){return String(t).replace(/\r\n/g,'\n').replace(/\n[ \t]/g,'')}
function parseFecha(v){v=String(v||'').trim();let m;
  if((m=v.match(/^(\d{4})-?(\d{2})-?(\d{2})/)))return{cumple:m[2]+'-'+m[3],anio:+m[1]>1900&&+m[1]!==1604?m[1]:''};
  if((m=v.match(/^--(\d{2})-?(\d{2})/)))return{cumple:m[1]+'-'+m[2],anio:''};
  return null}
function parseVcf(t){const out=[];for(const card of unfold(t).split(/BEGIN:VCARD/i).slice(1)){const fn=(card.match(/^FN[^:\n]*:(.+)$/im)||[])[1],bd=(card.match(/^BDAY[^:\n]*:(.+)$/im)||[])[1];
  if(fn)out.push({nombre:fn.replace(/\\,/g,',').trim(),...(parseFecha(bd)||{})})}return out}
function parseIcs(t){const out=[];for(const ev of unfold(t).split(/BEGIN:VEVENT/i).slice(1)){const sum=((ev.match(/^SUMMARY[^:\n]*:(.+)$/im)||[])[1]||'').replace(/\\,/g,',').trim(),ds=(ev.match(/^DTSTART[^:\n]*:(\d{8})/im)||[])[1];
  const anual=/RRULE:[^\n]*FREQ=YEARLY/i.test(ev);if(!sum||!ds)continue;
  const esCumple=/cumple|birthday|verjaardag|anniversaire|geburtstag/i.test(sum);if(!esCumple&&!anual)continue;
  const nombre=sum.replace(/(feliz\s+)?cumplea[nñ]os\s+(de\s+)?|cumple\s+(de\s+)?|['’]s birthday|birthday|verjaardag( van)?|🎂|🎉/gi,'').replace(/[–—-]\s*$/,'').trim();
  if(nombre)out.push({nombre,cumple:ds.slice(4,6)+'-'+ds.slice(6,8),anio:''})}return out}
function parseLista(t){return String(t).split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const m=l.match(/^(.*?)[,;\s]+(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{2,4}))?\s*$/);
  if(m){const y=m[4]&&m[4].length===4?m[4]:'';return{nombre:m[1].trim(),cumple:m[3].padStart(2,'0')+'-'+m[2].padStart(2,'0'),anio:y}}return{nombre:l}}).filter(x=>x.nombre)}
function formImportar(){
  abrir(`<h2>Importar amigas</h2><p class="muted" style="margin:4px 0 14px">Elige una forma. Verás la lista antes de guardar nada.</p>
  <div class="stack"><label class="btn" style="cursor:pointer;justify-content:center">📇 Contactos del teléfono (.vcf)<input type="file" accept=".vcf,text/vcard" data-act="imp-vcf" hidden></label>
  <label class="btn" style="cursor:pointer;justify-content:center">📅 Cumpleaños del calendario (.ics)<input type="file" accept=".ics,text/calendar" data-act="imp-ics" hidden></label>
  <label class="f"><span>O pega una lista: un nombre por línea, con el cumpleaños si lo sabes (día/mes)</span><textarea id="imp-lista" placeholder="Ana López, 12/03&#10;Mirni 29/09/1984&#10;Vane"></textarea></label>
  <button class="btn" data-act="imp-lista">Revisar la lista</button>
  <p class="muted small" style="margin:0">En el iPhone: Contactos › tu lista › comparte los contactos y guárdalos como archivo. En Google: contacts.google.com › Exportar › vCard. Tu calendario de Google se exporta en Configuración › Importar y exportar.</p></div>
  <div class="mfoot"><button class="btn ghost" data-act="cerrar">Cerrar</button></div>`);
}
function revisarImport(lista){
  const ya=new Set(amigas().map(a=>String(a.nombre).toLowerCase()));
  const vistos=new Set();S.imp=lista.filter(x=>{const k=x.nombre.toLowerCase();if(ya.has(k)||vistos.has(k))return false;vistos.add(k);return true}).slice(0,300);
  if(!S.imp.length){abrir(`<h2>Nada nuevo que importar</h2><p class="muted">No encontré nombres nuevos${lista.length?' (ya estaban todos en tu libreta)':''}.</p><div class="mfoot"><button class="btn" data-act="importar">Volver</button></div>`);return}
  abrir(`<h2>Elige a quién sembrar</h2><p class="muted" style="margin:4px 0 10px">Encontré ${S.imp.length}. Marca solo a tus amistades; puedes añadir más después.</p>
  <div class="row" style="margin-bottom:8px"><button class="btn sm ghost" data-act="imp-todas">Marcar todas</button><button class="btn sm ghost" data-act="imp-ninguna">Ninguna</button></div>
  <div style="max-height:50vh;overflow:auto;border:1px solid var(--line);border-radius:12px;padding:4px 12px">${S.imp.map((x,i)=>`<label class="pick"><input type="checkbox" data-imp="${i}" ${x.cumple?'checked':''}><span style="flex:1;min-width:0">${esc(x.nombre)}</span><span class="muted small">${x.cumple?esc(fechaTxt(x.cumple)):''}</span></label>`).join('')}</div>
  <div class="mfoot"><button class="btn ghost" data-act="importar">Atrás</button><button class="btn primary" data-act="imp-guardar">Sembrar en mi jardín</button></div>`);
}
async function guardarImport(){
  const sel=[...document.querySelectorAll('[data-imp]')].filter(c=>c.checked).map(c=>S.imp[+c.dataset.imp]);cerrar();
  if(!sel.length)return;const ahora=new Date().toISOString();let ok=0;
  for(const x of sel){const id='a-'+rid();S.docs[id]={tipo:'amiga',nombre:x.nombre,cumple:x.cumple&&md(x.cumple)?x.cumple:'',anio:x.anio||'',gusta:[],contactos:0,frecuencia:30,creada:ahora};
    try{await B.guardar(id,S.docs[id]);ok++}catch(e){fallo(e);break}}
  render();toast(`${ok} plantas sembradas`);location.hash='jardin';
}

// ---------- Claude: pegar su respuesta, ideas y etiquetas ----------
function preguntas(a){
  const falta=[];if(!a.cumple)falta.push('¿Cuándo es tu cumpleaños?');if(!a.ciudad)falta.push('¿En qué ciudad vives ahora?');if(!a.gustos)falta.push('¿Qué cosas te encantan últimamente?');
  if(!a.direccion)falta.push('¿Me pasas tu dirección para mandarte algo de vez en cuando?');falta.push('Y mándame fotos o enlaces de cosas que te gustarían, ¡para tenerte siempre presente!');
  return`¡Hola ${nom(a)}! 💛 Estoy usando una app para no olvidarme de lo importante de mis amigas. ¿Me ayudas con unas preguntas?\n\n${falta.map((q,i)=>`${i+1}. ${q}`).join('\n')}`;
}
function formPedir(id){const a=S.docs[id];abrir(`<h2>Pedirle sus datos a ${esc(nom(a))}</h2><p class="muted" style="margin:4px 0 10px">Mándaselo por WhatsApp. Cuando conteste, copia su respuesta y pégala con «Pegar su respuesta».</p>
  <div class="msg" id="msg-pedir">${esc(preguntas(a))}</div><div class="mfoot"><button class="btn ghost" data-act="cerrar">Cerrar</button><button class="btn" data-act="copiar" data-from="msg-pedir">Copiar</button><a class="btn primary" href="https://wa.me/?text=${encodeURIComponent(preguntas(a))}" target="_blank" rel="noopener">Abrir WhatsApp</a></div>`)}
function formPegar(id){const a=S.docs[id];abrir(`<h2>Pegar la respuesta de ${esc(nom(a))}</h2><p class="muted" style="margin:4px 0 10px">Pega lo que te contestó. ${S.ia?'Claude lo ordena en su ficha y tú lo revisas antes de guardar.':'Se guardará en sus notas.'}</p>
  <label class="f"><span>Su respuesta</span><textarea id="pegado" style="min-height:140px"></textarea></label><div id="pegado-res"></div>
  <div class="mfoot"><button class="btn ghost" data-act="cerrar">Cancelar</button><button class="btn primary" data-act="ordenar" data-id="${esc(id)}">${S.ia?'Ordenar con Claude':'Guardar en notas'}</button></div>`)}
async function ordenar(id,btn){
  const txt=($('#pegado')?.value||'').trim();if(!txt)return;const a=S.docs[id];
  if(!S.ia){await mod(id,d=>{d.notas=[d.notas,txt].filter(Boolean).join('\n\n')});cerrar();toast('Guardado en sus notas');return}
  btn.disabled=true;btn.textContent='Ordenando…';
  try{
    const r=await B.ia({accion:'ordenar',nombre:nom(a),texto:txt.slice(0,4000)});const __x=(` de una app para cuidar amistades. Una amiga llamada ${nom(a)} respondió por mensaje a unas preguntas. Extrae SOLO lo que ella dice explícitamente; no inventes. Devuelve JSON con estas claves (usa null si no lo dice): {"cumple_dia":número|null,"cumple_mes":número|null,"anio":número|null,"ciudad":texto|null,"pais":texto|null,"gustos":texto breve|null,"familia":texto breve|null,"direccion":texto|null,"le_gusta":[{"titulo":texto,"url":texto|null}]}. Escribe en español. `);
    S.pend={id,r};
    const filas=[];if(r.cumple_dia&&r.cumple_mes)filas.push(['Cumpleaños',`${r.cumple_dia} de ${MESES[r.cumple_mes-1]||''}${r.anio?' de '+r.anio:''}`]);
    for(const[k,l]of[['ciudad','Ciudad'],['pais','País'],['gustos','Lo que le encanta'],['familia','Su gente'],['direccion','Dirección']])if(r[k])filas.push([l,r[k]]);
    for(const g of(r.le_gusta||[]))filas.push(['Le gusta',g.titulo+(g.url?' · '+g.url:'')]);
    $('#pegado-res').innerHTML=filas.length?`<h3 style="margin:14px 0 6px">Esto entendí</h3><dl class="facts">${filas.map(([l,v])=>`<dt>${esc(l)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`:'<p class="muted">No encontré datos claros; lo guardaré en sus notas.</p>';
    btn.disabled=false;btn.textContent='Guardar en su ficha';btn.dataset.act='aplicar';
  }catch(e){btn.disabled=false;btn.textContent='Ordenar con Claude';$('#pegado-res').innerHTML=`<p class="muted small">${e&&e.code==='limite'?'Llegaste al límite de hoy de Claude; prueba mañana.':'No se pudo ordenar ahora.'}</p>`}
}
async function aplicar(){
  const {id,r}=S.pend||{};if(!id)return;const txt=($('#pegado')?.value||'').trim();cerrar();
  await mod(id,d=>{
    if(r.cumple_dia&&r.cumple_mes&&r.cumple_mes<=12&&r.cumple_dia<=31&&!d.cumple)d.cumple=String(r.cumple_mes).padStart(2,'0')+'-'+String(r.cumple_dia).padStart(2,'0');
    if(r.anio&&!d.anio)d.anio=String(r.anio).replace(/\D/g,'').slice(0,4);
    for(const k of['ciudad','pais','gustos','familia','direccion'])if(r[k]&&typeof r[k]==='string')d[k]=d[k]&&k!=='ciudad'&&k!=='pais'?d[k]+'\n'+r[k]:r[k];
    d.gusta=[...(d.gusta||[]),...(r.le_gusta||[]).filter(g=>g&&g.titulo).slice(0,12).map(g=>({id:rid(),titulo:String(g.titulo).slice(0,120),url:okUrl(g.url)?g.url:'',nota:'Me lo dijo por mensaje',fecha:new Date().toISOString()}))];
    d.contactos=(d.contactos||0)+1;d.ultimoContacto=new Date().toISOString();
  });S.pend=null;toast('Ficha actualizada');
}
async function pedirIdeas(id){
  const a=S.docs[id];if(!S.ia||!a)return;S.ideas[id]='cargando';render();
  try{
    const gusta=(a.gusta||[]).map(g=>[g.titulo,(g.tags||[]).join(', '),g.nota].filter(Boolean).join(' — ')).join('\n');
    const r=await B.ia({accion:'ideas',amiga:{nombre:nom(a),ciudad:a.ciudad||'',pais:a.pais||'',gustos:a.gustos||'',gusta}});
    S.ideas[id]=(r&&r.ideas||[]).slice(0,3);
  }catch(e){S.ideas[id]=e&&e.code==='limite'?'Llegaste al límite de hoy de Claude; prueba mañana.':'No se pudieron generar ideas ahora.'}
  render();
}
async function reducir(file,max=1024){
  const img=await createImageBitmap(file);const k=Math.min(1,max/Math.max(img.width,img.height));
  const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return await new Promise(r=>c.toBlob(r,'image/jpeg',.85));
}
const aB64=blob=>new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=ko;r.readAsDataURL(blob)});
async function subirFoto(id,file){
  if(!file)return;if(!/^image\//.test(file.type)){toast('Elige una imagen');return}
  toast('Subiendo foto…');
  try{
    const blob=await reducir(file);const path=await B.subirFoto(blob);
    const item={id:rid(),foto:path,titulo:'Foto',nota:'',tags:[],fecha:new Date().toISOString()};
    await mod(id,d=>{d.gusta=[...(d.gusta||[]),item]});
    if(S.ia){try{const r=await B.ia({accion:'etiquetar',imagen:await aB64(blob),tipo:'image/jpeg'});
      await mod(id,d=>{const g=(d.gusta||[]).find(x=>x.id===item.id);if(g){g.titulo=String(r.titulo||'Foto').slice(0,80);g.tags=(r.tags||[]).map(String).slice(0,4)}})}catch{}}
    toast('Foto guardada');
  }catch(e){console.error(e);toast('No se pudo subir la foto')}
}
async function descargarIcs(){
  const am=amigas().filter(a=>md(a.cumple));if(!am.length)return;
  const t=hoy0(),stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Wacha//Cumples//ES','CALSCALE:GREGORIAN'];
  for(const a of am){const p=md(a.cumple);let y=t.getFullYear();if(new Date(y,p.m-1,p.d)<t)y++;const d=`${y}${String(p.m).padStart(2,'0')}${String(p.d).padStart(2,'0')}`;
    const n=String(nom(a)).replace(/[,;\\]/g,' ');
    lines.push('BEGIN:VEVENT',`UID:fz-${a.id}@wacha`,`DTSTAMP:${stamp}`,`DTSTART;VALUE=DATE:${d}`,'RRULE:FREQ=YEARLY',`SUMMARY:🎂 Cumple de ${n}`,'TRANSP:TRANSPARENT',
      'BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:En 3 días es el cumple de ${n}`,'TRIGGER:-P3D','END:VALARM','END:VEVENT')}
  lines.push('END:VCALENDAR');
  bajar('cumpleanos.ics',new Blob([lines.join('\r\n')],{type:'text/calendar'}));toast('Ábrelo para añadirlo a tu calendario');
}

// ---------- Router ----------
function render(){
  if(!S.user){$('#cabecera').hidden=true;$('#view').innerHTML=vistaEntrar();return}
  $('#cabecera').hidden=false;
  const h=(location.hash||'#jardin').slice(1);let tab='jardin',html;
  if(h==='hoy'){tab='hoy';html=vistaHoy()}
  else if(h==='amigas'){tab='amigas';html=vistaAmigas()}
  else if(h==='regalos'){tab='regalos';html=vistaRegalos()}
  else if(h==='cuenta'){tab='cuenta';html=vistaCuenta()}
  else if(h.startsWith('ficha-')){tab='amigas';html=vistaFicha(h.slice(6))}
  else if(h.startsWith('regalo-')){tab='regalos';html=vistaRegalo(h.slice(7))}
  else html=vistaJardin();
  document.querySelectorAll('nav.tabs a').forEach(a=>a.dataset.tab===tab?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  const foc=document.activeElement&&document.activeElement.id==='buscar';
  $('#view').innerHTML=html;
  if(foc){const b=$('#buscar');if(b){b.focus();b.setSelectionRange(b.value.length,b.value.length)}}
}
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)});
document.addEventListener('input',e=>{if(e.target.id==='buscar'){S.q=e.target.value;render()}});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target;if(f.id==='f-amiga')guardarAmiga(f);else if(f.id==='f-regalo')guardarRegalo(f);
  else if(f.id==='f-link'){const fd=new FormData(f),id=f.dataset.id,url=String(fd.get('url')||'').trim();cerrar();
    mod(id,d=>{d.gusta=[...(d.gusta||[]),{id:rid(),titulo:String(fd.get('titulo')).trim().slice(0,120),url:okUrl(url)?url:'',nota:String(fd.get('nota')||'').trim().slice(0,200),tags:[],fecha:new Date().toISOString()}]});
    if(url&&!okUrl(url))toast('Guardé la idea sin enlace: debe empezar por https://')}});
document.addEventListener('change',async e=>{const t=e.target,act=t.dataset&&t.dataset.act;if(!act)return;
  if(act==='add-foto'){subirFoto(t.dataset.id,t.files&&t.files[0]);t.value='';return}
  if(act==='imp-vcf'||act==='imp-ics'){const f=t.files&&t.files[0];if(!f)return;const txt=await f.text();revisarImport(act==='imp-vcf'?parseVcf(txt):parseIcs(txt))}});
$('#overlay').addEventListener('click',e=>{if(e.target.id==='overlay')cerrar()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#overlay').hidden)cerrar()});
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act]');if(!b||b.tagName==='INPUT')return;const act=b.dataset.act,id=b.dataset.id,rg=b.dataset.regalo;
  switch(act){
    case'cerrar':cerrar();break;
    case'nueva':formAmiga();break;
    case'editar':formAmiga(id);break;
    case'importar':formImportar();break;
    case'imp-lista':revisarImport(parseLista($('#imp-lista')?.value||''));break;
    case'imp-todas':document.querySelectorAll('[data-imp]').forEach(c=>c.checked=true);break;
    case'imp-ninguna':document.querySelectorAll('[data-imp]').forEach(c=>c.checked=false);break;
    case'imp-guardar':guardarImport();break;
    case'todas':S.todas=!S.todas;render();break;
    case's-charla':await mod(id,d=>{d.ultimoContacto=new Date().toISOString();d.contactos=(d.contactos||0)+1});toast('💧 Regada. ¡Bien hecho!');break;
    case's-pedir':formPedir(id);break;
    case's-pegar':formPegar(id);break;
    case'ordenar':ordenar(id,b);break;
    case'aplicar':aplicar();break;
    case's-ideas':if(!location.hash.endsWith(id))location.hash='ficha-'+id;pedirIdeas(id);break;
    case's-grupo':formRegalo(id,b.dataset.titulo);break;
    case's-verregalo':location.hash='regalo-'+rg;break;
    case'add-link':formLink(id);break;
    case'del-like':await mod(id,d=>{d.gusta=(d.gusta||[]).filter(g=>g.id!==b.dataset.like)});break;
    case'borrar':abrir(`<h2>¿Borrar la ficha de ${esc(nom(S.docs[id]))}?</h2><p class="muted">Se borra para siempre de tu libreta.</p><div class="mfoot"><button class="btn ghost" data-act="cerrar">Cancelar</button><button class="btn primary" data-act="borrar-si" data-id="${esc(id)}">Borrar</button></div>`);break;
    case'borrar-si':cerrar();await borrar(id);location.hash='amigas';break;
    case'editar-regalo':formRegalo(null,null,rg);break;
    case'pagado':await mod(rg,g=>{const p=(g.participantes||[])[+b.dataset.i];if(p)p.pagado=!p.pagado});break;
    case'comprado':await mod(rg,g=>{g.estado='comprado'});formRegalo(null,null,rg);toast('Apunta la tienda y el recibo');break;
    case'entregado':await mod(rg,g=>{g.estado='entregado'});toast('🎉 ¡Regalo entregado!');break;
    case'borrar-regalo':cerrar();await borrar(rg);location.hash='regalos';break;
    case'copiar':{const el=document.getElementById(b.dataset.from);try{await navigator.clipboard.writeText(el.textContent);toast('Copiado')}catch{const r=document.createRange();r.selectNodeContents(el);const s=getSelection();s.removeAllRanges();s.addRange(r);toast('Selecciónalo y cópialo')}break}
    case'ics':descargarIcs();break;
  }
});


// ---------- Conexión: Supabase o modo demo ----------
const DEMO=!(CFG.SUPABASE_URL&&CFG.SUPABASE_ANON_KEY&&window.supabase);
const sb=DEMO?null:window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const LS='fz-demo';
const leerDemo=()=>{try{return JSON.parse(localStorage.getItem(LS)||'{}')}catch{return{}}};
const escribirDemo=o=>{try{localStorage.setItem(LS,JSON.stringify(o))}catch{}};
const B={
  async cargar(){
    if(DEMO){S.docs=leerDemo().docs||{};return}
    const{data,error}=await sb.from('items').select('id,tipo,data');if(error)throw error;
    const o={};for(const r of data)o[r.id]={...r.data,tipo:r.tipo};S.docs=o;
    await B.firmarFotos();
  },
  async guardar(id,d){
    if(DEMO){const o=leerDemo();o.docs=o.docs||{};o.docs[id]=d;escribirDemo(o);return}
    const{error}=await sb.from('items').upsert({id,tipo:d.tipo,data:d});if(error)throw error;
  },
  async borrar(id){
    if(DEMO){const o=leerDemo();if(o.docs)delete o.docs[id];escribirDemo(o);return}
    const{error}=await sb.from('items').delete().eq('id',id);if(error)throw error;
  },
  async subirFoto(blob){
    if(DEMO)throw new Error('demo');
    const path=`${S.user.id}/${rid()}.jpg`;
    const{error}=await sb.storage.from('fotos').upload(path,blob,{contentType:'image/jpeg',upsert:false});if(error)throw error;
    const{data}=await sb.storage.from('fotos').createSignedUrl(path,3600);if(data)S.urls[path]=data.signedUrl;
    return path;
  },
  async firmarFotos(){
    const paths=[...new Set(Object.values(S.docs).flatMap(d=>(d.gusta||[]).map(g=>g.foto).filter(Boolean)))].filter(p=>!S.urls[p]);
    if(!paths.length||DEMO)return;
    const{data}=await sb.storage.from('fotos').createSignedUrls(paths,3600);
    for(const r of data||[])if(r.signedUrl)S.urls[r.path]=r.signedUrl;
  },
  async ia(cuerpo){
    if(DEMO)throw{code:'demo'};
    const{data,error}=await sb.functions.invoke('ia',{body:cuerpo});
    if(error){let code='error';try{const b=await error.context.json();code=b.error==='limite'?'limite':b.error||code}catch{}throw{code}}
    return data;
  },
  async enviarCodigo(email){
    if(DEMO){S.demoEmail=email;return}
    const{error}=await sb.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+location.pathname,shouldCreateUser:true}});if(error)throw error;
  },
  async verificar(email,token){
    if(DEMO){if(!/^\d{6}$/.test(token))throw new Error('código');const u={id:'demo',email};const o=leerDemo();o.user=u;escribirDemo(o);return u}
    const{data,error}=await sb.auth.verifyOtp({email,token,type:'email'});if(error)throw error;return data.user;
  },
  async salir(){if(DEMO){const o=leerDemo();delete o.user;escribirDemo(o);return}await sb.auth.signOut()},
  async borrarCuenta(){
    if(DEMO){localStorage.removeItem(LS);return}
    const{error}=await sb.functions.invoke('ia',{body:{accion:'borrar_cuenta'}});if(error)throw error;await sb.auth.signOut();
  }
};
function bajar(nombre,blob){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=nombre;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}

// ---------- Entrar con email ----------
function vistaEntrar(){
  const paso=S.envio?2:1;
  return`<div class="auth"><svg viewBox="0 0 100 100" width="64" height="64" aria-hidden="true"><path d="M50 96C38 82 12 66 12 42a38 38 0 1 1 76 0c0 24-26 40-38 54z" fill="#F9A3A3"/><circle cx="50" cy="42" r="31" fill="#FA6061"/><path d="M50 86C26 68 16 56 22 44c5-10 20-10 28 0 8-10 23-10 28 0 6 12-4 24-28 42z" fill="#fff"/><circle cx="41" cy="27" r="5.5" fill="none" stroke="#fff" stroke-width="3"/><circle cx="59" cy="27" r="5.5" fill="none" stroke="#fff" stroke-width="3"/></svg>
  <h1>${esc(CFG.NOMBRE_APP||'Friendzone')}</h1><p class="muted" style="margin:4px 0 0">${esc(CFG.LEMA||'')}</p>
  <div class="panel">${paso===1?`<form id="f-email"><h2>Entra con tu email</h2><p class="muted small" style="margin:4px 0 12px">Te mandamos un enlace para entrar. Sin contraseñas.</p>
    <label class="f"><span>Tu email</span><input type="email" name="email" required autocomplete="email" inputmode="email" placeholder="tu@email.com" value="${esc(S.emailTmp||'')}"></label>
    <button class="btn primary" style="width:100%;justify-content:center;margin-top:12px" ${S.ocupado?'disabled':''}>${S.ocupado?'Enviando…':'Mandarme el enlace'}</button></form>`
  :`<form id="f-codigo"><h2>Revisa tu correo</h2><p class="muted small" style="margin:4px 0 12px">Te mandamos un correo a <b>${esc(S.envio)}</b>. Ábrelo <b>en este mismo dispositivo</b> y pulsa el enlace para entrar. Si el correo trae un código de 6 cifras, escríbelo aquí.${DEMO?' (Modo demo: cualquier código de 6 cifras vale.)':''}</p>
    <input class="code" name="codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required aria-label="Código de 6 dígitos" placeholder="······">
    <button class="btn primary" style="width:100%;justify-content:center;margin-top:12px" ${S.ocupado?'disabled':''}>${S.ocupado?'Comprobando…':'Entrar'}</button>
    <button type="button" class="btn ghost sm" data-act="otro-email" style="margin-top:8px">Usar otro email</button></form>`}</div>
  <p class="muted small" style="margin-top:14px">Tus fichas son privadas: solo tú las ves. <a href="privacidad.html">Privacidad</a></p></div>`;
}
function vistaCuenta(){
  return`<div class="hero"><div><div class="eyebrow">Mi cuenta</div><h1>${esc(S.user.email||'')}</h1></div></div>
  <div class="stack" style="max-width:560px">
    <section class="panel"><h2>Tus datos</h2><p class="muted small" style="margin:4px 0 10px">Tus fichas y regalos son privados: nadie más puede verlos.${DEMO?'':' Se guardan en servidores de la Unión Europea.'}</p>
      <div class="row"><button class="btn" data-act="exportar">Descargar mis datos</button><a class="btn ghost" href="privacidad.html">Cómo cuidamos tus datos</a></div></section>
    <section class="panel"><h2>Sesión</h2><div class="row" style="margin-top:8px"><button class="btn" data-act="salir">Cerrar sesión</button></div></section>
    <section class="panel"><h2>Borrar mi cuenta</h2><p class="muted small" style="margin:4px 0 10px">Se borran para siempre tu cuenta, tus fichas, tus regalos y tus fotos.</p><button class="btn" data-act="borrar-cuenta">Borrar mi cuenta</button></section>
  </div>`;
}

document.addEventListener('submit',async e=>{const f=e.target;
  if(f.id==='f-email'){e.preventDefault();const email=String(new FormData(f).get('email')||'').trim().toLowerCase();S.emailTmp=email;S.ocupado=true;render();
    try{await B.enviarCodigo(email);S.envio=email}catch(err){console.error(err);toast('No se pudo enviar el correo. Revisa el email o espera unos minutos.')}S.ocupado=false;render();setTimeout(()=>document.querySelector('[name=codigo],[name=email]')?.focus(),30)}
  if(f.id==='f-codigo'){e.preventDefault();const t=String(new FormData(f).get('codigo')||'').replace(/\D/g,'');S.ocupado=true;render();
    try{const u=await B.verificar(S.envio,t);if(DEMO)await entrar(u)}catch(err){toast('Código incorrecto o caducado')}S.ocupado=false;if(!S.user)render()}
},true);
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act]');if(!b)return;const act=b.dataset.act;
  if(act==='otro-email'){S.envio=null;render()}
  if(act==='salir'){await B.salir();if(DEMO){S.user=null;S.docs={};render()}}
  if(act==='exportar'){bajar('mis-datos-wacha.json',new Blob([JSON.stringify({cuenta:S.user.email,exportado:new Date().toISOString(),datos:S.docs},null,2)],{type:'application/json'}))}
  if(act==='borrar-cuenta')abrir(`<h2>¿Borrar tu cuenta?</h2><p class="muted">Se borran para siempre tu cuenta, tus fichas, tus regalos y tus fotos. No se puede deshacer.</p><div class="mfoot"><button class="btn ghost" data-act="cerrar">Cancelar</button><button class="btn primary" data-act="borrar-cuenta-si">Sí, borrar todo</button></div>`);
  if(act==='borrar-cuenta-si'){cerrar();try{await B.borrarCuenta();S.user=null;S.docs={};location.hash='';render();toast('Cuenta borrada')}catch{toast('No se pudo borrar la cuenta. Inténtalo de nuevo.')}}
});
async function entrar(user){
  if(S.user&&S.user.id===user.id)return;
  S.user={id:user.id,email:user.email};S.envio=null;S.ia=!DEMO;S.fotos=!DEMO;
  S.estado='cargando';render();
  try{await B.cargar();S.estado='listo';estado('')}catch(e){console.error(e);S.estado='error';estado('No se pudieron cargar tus fichas. Revisa tu conexión.')}
  render();
}
document.title=CFG.NOMBRE_APP||'Friendzone';$('#nombre-app').textContent=CFG.NOMBRE_APP||'Friendzone';
if(DEMO){$('#demo').hidden=false;const u=leerDemo().user;if(u)entrar(u);else{S.estado='fuera';render()}}
else{
  sb.auth.onAuthStateChange((evt,session)=>{if(session&&session.user)entrar(session.user);else{S.user=null;S.docs={};S.urls={};render()}});
  sb.auth.getSession().then(({data})=>{if(!data.session){S.estado='fuera';render()}});
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S.user&&!DEMO)B.cargar().then(render).catch(()=>{})});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});

})();
