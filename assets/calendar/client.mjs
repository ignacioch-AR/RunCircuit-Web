import { filterCalendar, distanceBetween, validPoint } from './calendar.mjs';
import { card, detail } from './site.mjs?v=20261230-compact2';
import { API_URL, PUBLIC_KEY } from './config.mjs';
const initial = JSON.parse(document.getElementById('calendar-data').textContent);
let events = initial.events;
const generatedIds = new Set(events.map(e => e.id));
const requestedId = new URL(location.href).searchParams.get('id');
const detailId = initial.event?.id || (initial.dynamicDetail && /^[0-9a-f-]{36}$/.test(requestedId || '') ? requestedId : null);
const isDetail = !!initial.event || initial.dynamicDetail;
const REFRESH_INTERVAL = 60_000;
const RETURN_THROTTLE = 15_000;
let inFlight = null;
let lastAttempt = -Infinity;
let lastUpdated = initial.generatedAt;
let displayedDetail = initial.event;
let detailLoaded = !initial.dynamicDetail;
const filters = { category:'all', distance:'all', radius:null, origin:null, search:'' };
const normalizeSearch = text => String(text || '').normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('es-AR').trim();
const $ = id => document.getElementById(id);
// A missing image must not leave a broken-image icon or affect navigation.
document.addEventListener('error', event => {
  if (event.target instanceof HTMLImageElement && event.target.closest('.race-thumbnail')) event.target.hidden = true;
}, true);
let searchVersion=0;
let searchTimer;
function render() {
  const query = normalizeSearch(filters.search);
  const list = filterCalendar(events.filter(event => !query || normalizeSearch([event.name,event.city,event.province].join(' ')).includes(query)),filters);
  $('races').innerHTML=list.length?list.map(e=>card(e,filters,generatedIds)).join(''):'<div class="empty"><h2>No hay carreras con estos filtros.</h2><p>Probá otra búsqueda, distancia, categoría o ampliá el radio.</p><button type="button" data-reset>Limpiar filtros</button></div>';
  $('result-count').textContent=`${list.length} ${list.length===1?'carrera próxima':'carreras próximas'}`;
  const missing=events.filter(e=>distanceBetween(filters.origin,e)===null).length;
  $('missing-locations').textContent=filters.radius!==null&&missing?`${missing} carreras sin ubicación disponible quedan fuera del filtro de cercanía.`:'';
  document.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===filters.category)));
  $('distance').value=filters.distance;$('radius').value=filters.radius===null?'all':String(filters.radius);
  $('filter-summary').textContent = [filters.distance !== 'all' ? $('distance').selectedOptions[0].textContent : '', filters.radius !== null ? `Hasta ${filters.radius} km` : ''].filter(Boolean).join(' · ') || 'Sin filtros adicionales';
}
function reset() {filters.category='all';filters.distance='all';filters.radius=null;filters.search='';$('race-search').value='';render();}
if(!isDetail) {
  $('race-search').addEventListener('input', event => { filters.search = event.target.value; render(); });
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
    const response=await fetch(`${API_URL}/rest/v1/rpc/get_public_race_calendar_with_images`,{method:'POST',cache:'no-store',headers:{apikey:PUBLIC_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_event:detailId||null,p_limit:200,p_offset:offset}),signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw new Error('calendar');
    const batch=await response.json();result.push(...batch);if(batch.length<200)break;offset+=200;
  }
  return result;
}
function refreshCalendar({ force = false } = {}) {
  if (document.visibilityState === 'hidden' || !navigator.onLine) return Promise.resolve();
  if (inFlight) return inFlight;
  if (!force && Date.now() - lastAttempt < RETURN_THROTTLE) return Promise.resolve();
  lastAttempt = Date.now();
  inFlight = (async () => {
    try {
      const fresh = await fetchEvents();
      if (isDetail) {
        const event = fresh[0] || null;
        if (JSON.stringify(event) !== JSON.stringify(displayedDetail) || !detailLoaded) {
          $('event-content').innerHTML = event ? detail(event) : '<h1>Esta carrera ya no está publicada.</h1><p>Consultá el calendario para ver las próximas competencias.</p>';
          if (!event) document.querySelector('script[type="application/ld+json"]')?.remove();
        }
        displayedDetail = event;
        detailLoaded = true;
      } else if (JSON.stringify(fresh) !== JSON.stringify(events)) {
        events = fresh;
        render();
      }
      lastUpdated = new Date().toISOString();
      $('load-status').textContent = 'Calendario actualizado. Se actualiza automáticamente. Confirmá los detalles con el organizador.';
    } catch {
      if (initial.dynamicDetail && !displayedDetail) $('event-content').innerHTML = '<h1>No pudimos cargar esta carrera.</h1><p>Volveremos a intentar actualizar automáticamente.</p>';
      $('load-status').textContent = `No pudimos actualizar ahora. Conservamos la información consultada el ${new Date(lastUpdated).toLocaleString('es-AR')}. Volveremos a intentar automáticamente.`;
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void refreshCalendar(); });
window.addEventListener('focus', () => { void refreshCalendar(); });
window.addEventListener('pageshow', () => { void refreshCalendar(); });
window.addEventListener('online', () => { void refreshCalendar({ force: true }); });
setInterval(() => { void refreshCalendar(); }, REFRESH_INTERVAL);
void refreshCalendar({ force: true });
