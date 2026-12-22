'use strict';
const byId = id => document.getElementById(id);
const photos = [
  ['6.jpg','Casa con piscina y terraza cubierta'],
  ['interior.jpg','Living con cocina abierta y salida al patio'],
  ['5.jpg','Comedor con escalera de madera y ventanales'],
  ['jardin.jpg','Jardín de una casa de dos pisos']
];
const initial = {name:'Casa con piscina y terraza', zone:'Las Condes', price:12500, currency:'UF', op:'Venta', area:240, beds:4, baths:3, cover:0};
const channels = [
  {id:'lux', label:'Luxor Inmobiliaria', short:'LX'},
  {id:'pi', label:'Portal Inmobiliario', short:'PI'}
];
const shots = {
  resumen:['Resumen de administración con cuatro fichas ficticias','El equipo revisa las propiedades publicadas y las que están en pausa.'],
  ficha:['Formulario de edición con ambos canales seleccionados','Una sola ficha reúne la operación, el precio, la superficie y los canales de publicación.'],
  integraciones:['Pantalla de integraciones sin una cuenta conectada','El panel permite revisar la conexión y el estado de cada aviso por canal.']
};
const money = p => (p.currency==='UF'?'UF ':'$') + p.price.toLocaleString('es-CL',{maximumFractionDigits:2}) + (p.op==='Arriendo'?' / mes':'');
const fields = byId('fields');
const publish = byId('publish');
let property, photo, revision, sent, waiting, pending;
function showPhoto(n){
  photo = (n+photos.length)%photos.length;
  const [file,alt] = photos[photo];
  byId('cover').src = 'assets/'+file;
  byId('cover').alt = alt;
  byId('count').textContent = (photo+1)+' / '+photos.length;
}
function drawProperty(){
  const p = property;
  byId('price').textContent = money(p);
  byId('title').textContent = p.name;
  byId('zone').textContent = p.zone+', Santiago';
  byId('operation').textContent = p.op;
  byId('size').textContent = p.area.toLocaleString('es-CL')+' m²';
  byId('beds').textContent = p.beds+' dorm.';
  byId('baths').textContent = p.baths+(p.baths===1?' baño':' baños');
  showPhoto(p.cover);
}
function updateActions(){
  const hasTarget = channels.some(c=>byId(c.id).checked);
  const hasActive = channels.some(c=>sent[c.id]?.active);
  const changed = channels.some(c=>byId(c.id).checked!==!!sent[c.id]?.active ||
      byId(c.id).checked && sent[c.id]?.revision!==revision);
  const first = !Object.keys(sent).length;
  publish.disabled = waiting || !changed;
  publish.querySelector('span').textContent = waiting?'Simulando…':!hasTarget&&hasActive?'Pausar en todos los canales':
    first?'Simular publicación':changed?'Aplicar cambios':'Sin cambios pendientes';
  byId('note').textContent = !hasTarget&&!hasActive?'Selecciona al menos un canal para simular el envío.':
    !first&&changed?'Aplica los cambios para actualizar los canales seleccionados y pausar el resto.':
    'Datos ficticios. No se envían avisos ni se consumen cupos.';
  byId('edit').disabled = waiting;
  channels.forEach(c=>byId(c.id).disabled = waiting);
}
function element(tag,cls,text){
  const el=document.createElement(tag);
  el.className=cls;
  if(text)el.textContent=text;
  return el;
}
function renderResults(message){
  byId('feedback').textContent=message;
  const rows=byId('rows');
  rows.replaceChildren();
  for(const c of channels){
    const stored=sent[c.id];
    const active=!!stored?.active;
    const stale=active && revision!==stored.revision;
    const row=element('div','row');
    const label=element('div','rowTitle');
    label.append(element('b','',c.label),element('small','',stored?'Aviso de ejemplo · '+c.short+'-101':'Sin aviso'));
    const state=stale?'Por actualizar':active?'Publicado':stored?'En pausa':'Sin publicar';
    row.append(element('span','mark'+(c.id==='pi'?' portal':''),c.short),label,
      element('strong','',stored?money(stored.property):'—'),
      element('span','badge '+(stale?'wait':active?'active':''),state));
    if(stored){
      const button=element('button','ghost',active?'Pausar':'Reactivar');
      button.setAttribute('aria-label',button.textContent+' en '+c.label);
      button.onclick=()=>{
        stored.active=!active;
        byId(c.id).checked=stored.active;
        updateActions();
        renderResults('Aviso '+(active?'en pausa':'reactivado')+' en '+c.label+'. Se conserva el mismo identificador.');
        byId('resultHeading').focus({preventScroll:true});
      };
      row.append(button);
    }
    rows.append(row);
  }
}
function reset(){
  clearTimeout(pending);
  waiting=false;property={...initial};sent={};revision=1;
  channels.forEach(c=>byId(c.id).checked=true);
  byId('result').hidden=true;
  byId('rows').replaceChildren();
  drawProperty();updateActions();
}
byId('reset').onclick=()=>{
  reset();
  byId('announce').textContent='Demostración reiniciada.';
  window.scrollTo(0,0);
};
byId('prev').onclick=()=>showPhoto(photo-1);
byId('nextPhoto').onclick=()=>showPhoto(photo+1);
channels.forEach(c=>byId(c.id).onchange=updateActions);
publish.onclick=()=>{
  if(waiting)return;
  waiting=true;
  byId('result').hidden=true;
  updateActions();
  pending=setTimeout(()=>{
    let active=0;
    channels.forEach(c=>{
      if(byId(c.id).checked){
        sent[c.id]={property:{...property},revision,active:true};
        active++;
      }else if(sent[c.id])sent[c.id].active=false;
    });
    waiting=false;
    updateActions();
    renderResults(active?'La ficha se muestra en '+(active===2?'ambos canales.':'un canal.')+' Prueba a editar el precio o pausar un aviso.':'Los avisos están en pausa. Puedes reactivarlos cuando quieras.');
    byId('result').hidden=false;
    byId('resultHeading').focus({preventScroll:true});
    byId('result').scrollIntoView({block:'nearest'});
  },400);
};
function adjustPrice(){
  fields.elements.price.step=fields.elements.currency.value==='CLP'?'1':'0.01';
  fields.elements.price.min=fields.elements.price.step;
}
byId('edit').onclick=()=>{
  Object.entries(property).forEach(([key,value])=>fields.elements[key].value=value);
  adjustPrice();
  byId('editor').showModal();
};
fields.elements.currency.onchange=adjustPrice;
fields.onsubmit=e=>{
  e.preventDefault();
  const next=Object.fromEntries(new FormData(fields));
  for(const key of ['price','area','beds','baths','cover'])next[key]=Number(next[key]);
  next.name=next.name.trim();
  if(!next.name)return;
  if(Object.keys(next).some(k=>property[k]!==next[k]))revision++;
  property=next;
  drawProperty();updateActions();
  byId('editor').close();
  byId('announce').textContent='Ficha guardada en la demostración.';
  if(!byId('result').hidden)renderResults('Revisa los canales y aplica los cambios para actualizar los avisos.');
};
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
const stepButtons=document.querySelectorAll('[data-shot]');
function step(button){
  const key=button.dataset.shot;
  stepButtons.forEach(b=>b.setAttribute('aria-pressed',String(button===b)));
  byId('shot').src='assets/'+key+'.png';
  byId('shot').alt=shots[key][0];
  byId('caption').textContent=shots[key][1];
}
stepButtons.forEach(b=>b.onclick=()=>step(b));
byId('zoom').onclick=()=>{
  byId('large').src=byId('shot').src;
  byId('large').alt=byId('shot').alt;
  byId('viewer').showModal();
  byId('large').parentElement.scrollTo(0,0);
};
const navLinks=document.querySelectorAll('nav a');
function currentLink(){
  let index=0;
  navLinks.forEach((a,n)=>{
    if(document.querySelector(a.hash).getBoundingClientRect().top<innerHeight*.35)index=n;
    a.removeAttribute('aria-current');
  });
  if(scrollY>0 && innerHeight+scrollY>=document.documentElement.scrollHeight-2)index=2;
  navLinks[index].setAttribute('aria-current','location');
}
addEventListener('scroll',currentLink,{passive:true});
reset();currentLink();
