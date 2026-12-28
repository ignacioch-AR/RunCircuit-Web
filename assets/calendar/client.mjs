import { filterCalendar, distanceBetween, validPoint } from './calendar.mjs';
import { card, detail, escapeHtml } from './site.mjs';
import { API_URL, PUBLIC_KEY } from './config.mjs';
const initial = JSON.parse(document.getElementById('calendar-data').textContent);
let events = initial.events;
const generatedIds = new Set(events.map(e => e.id));
const requestedId = new URL(location.href).searchParams.get('id');
const detailId = initial.event?.id || (initial.dynamicDetail && /^[0-9a-f-]{36}$/.test(requestedId || '') ? requestedId : null);
const isDetail = !!initial.event || initial.dynamicDetail;
const filters = { category:'all', distance:'all', radius:null, origin:null };
const $ = id => document.getElementById(id);
let searchVersion=0;
let searchTimer;
function render() {
  const list = filterCalendar(events,filters);
  $('races').innerHTML=list.length?list.map(e=>card(e,filters,generatedIds)).join(''):'<div class="empty"><h2>No hay carreras con estos filtros.</h2><p>Probá otra distancia, categoría o ampliá el radio.</p><button type="button" data-reset>Limpiar filtros</button></div>';
  $('result-count').textContent=`${list.length} ${list.length===1?'carrera próxima':'carreras próximas'}`;
  const missing=events.filter(e=>distanceBetween(filters.origin,e)===null).length;
  $('missing-locations').textContent=filters.radius!==null&&missing?`${missing} carreras sin ubicación disponible quedan fuera del filtro de cercanía.`:'';
  document.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===filters.category)));
  $('distance').value=filters.distance;$('radius').value=filters.radius===null?'all':String(filters.radius);
}
function reset() {filters.category='all';filters.distance='all';filters.radius=null;render();}
if(!isDetail) {
  document.querySelectorAll('[data-category]').forEach(b=>b.addEventListener('click',()=>{filters.category=b.dataset.category;render();}));
  $('distance').addEventListener('change',e=>{filters.distance=e.target.value;render();});
  $('radius').addEventListener('change',e=>{filters.radius=e.target.value==='all'?null:Number(e.target.value);render();});
  $('clear-filters').addEventListener('click',reset);
  $('races').addEventListener('click',e=>{if(e.target.closest('[data-reset]'))reset();});
  $('city-search').addEventListener('input',()=>{
    clearTimeout(searchTimer);const version=++searchVersion;const query=$('city-search').value.trim();$('city-results').replaceChildren();
    if(query.length<3)return;
    searchTimer=setTimeout(async()=>{
      $('city-results').textContent='Buscando localidades…';
      try {
        const params=new URLSearchParams({nombre:query,max:'10'});
        const response=await fetch(`https://apis.datos.gob.ar/georef/api/localidades?${params}`,{signal:AbortSignal.timeout(8000)});
        if(!response.ok)throw new Error('georef');
        const cities=(await response.json()).localidades||[];
        if(version!==searchVersion)return;
        $('city-results').replaceChildren();
        for(const city of cities){
          const origin={latitude:city.centroide?.lat,longitude:city.centroide?.lon};if(!validPoint(origin))continue;
          const b=document.createElement('button');b.type='button';b.textContent=`${city.nombre}, ${city.provincia.nombre}`;
          b.addEventListener('click',()=>{filters.origin=origin;$('chosen-city').textContent=b.textContent;$('city-search').value='';$('city-results').replaceChildren();++searchVersion;[...$('radius').options].forEach(o=>o.disabled=false);render();});$('city-results').append(b);
        }
        if(!$('city-results').childElementCount)$('city-results').textContent='No encontramos localidades. Probá otro nombre.';
      }catch{if(version===searchVersion)$('city-results').textContent='No pudimos buscar localidades. Reintentá cambiando el texto.';}
    },350);
  });
  render();
}
async function fetchEvents() {
  if(isDetail && !detailId) throw new Error('Missing event ID');
  const result=[];let offset=0;
  while(true){
    const response=await fetch(`${API_URL}/rest/v1/rpc/get_public_race_calendar`,{method:'POST',headers:{apikey:PUBLIC_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_event:detailId||null,p_limit:200,p_offset:offset}),signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw new Error('calendar');
    const batch=await response.json();result.push(...batch);if(batch.length<200)break;offset+=200;
  }
  return result;
}
try {
  const fresh=await fetchEvents();
  if(isDetail){const event=fresh[0];$('event-content').innerHTML=event?detail(event):'<h1>Esta carrera ya no está publicada.</h1><p>Consultá el calendario para ver las próximas competencias.</p>';if(!event)document.querySelector('script[type="application/ld+json"]')?.remove();}
  else{events=fresh;render();}
  $('load-status').textContent='Calendario actualizado. Confirmá los detalles con el organizador.';
}catch{
  if(initial.dynamicDetail) $('event-content').innerHTML='<h1>No pudimos cargar esta carrera.</h1><p>Volvé al calendario o reintentá recargando la página.</p>';
  $('load-status').textContent=`No pudimos actualizar ahora. Mostramos la información consultada el ${new Date(initial.generatedAt).toLocaleDateString('es-AR')}. Reintentá recargando la página.`;
}
