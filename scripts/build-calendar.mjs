// Read-only generation of indexable pages from the same approved catalogue as the app.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { API_URL, PUBLIC_KEY } from '../assets/calendar/config.mjs';
import { page, escapeHtml } from '../assets/calendar/site.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const events=[];let offset=0;
while(true){
  const response=await fetch(`${API_URL}/rest/v1/rpc/get_public_race_calendar_with_images`,{method:'POST',headers:{apikey:PUBLIC_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_limit:200,p_offset:offset}),signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw new Error(`Calendar query failed: ${response.status}`);
  const batch=await response.json();events.push(...batch);if(batch.length<200)break;offset+=200;
}
const generatedAt=new Date().toISOString();
await fs.mkdir(path.join(root,'carreras'),{recursive:true});
await fs.writeFile(path.join(root,'carreras','index.html'),page({events,generatedAt}));
await fs.mkdir(path.join(root,'carreras','detalle'),{recursive:true});
await fs.writeFile(path.join(root,'carreras','detalle','index.html'),page({events:[],generatedAt,dynamicDetail:true}));
for(const event of events){
  if(!/^[0-9a-f-]{36}$/.test(event.id))throw new Error('Invalid public event ID');
  const directory=path.join(root,'carreras',event.id);await fs.mkdir(directory,{recursive:true});
  await fs.writeFile(path.join(directory,'index.html'),page({events:[],event,generatedAt}));
}
await fs.writeFile(path.join(root,'assets/calendar/catalog.json'),JSON.stringify({generatedAt,events},null,2)+'\n');
const urls=['/','/carreras/',...events.map(e=>`/carreras/${e.id}/`)];
await fs.writeFile(path.join(root,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(url=>`<url><loc>https://runcircuit.com.ar${escapeHtml(url)}</loc><lastmod>${generatedAt.slice(0,10)}</lastmod></url>`).join('')}</urlset>\n`);
console.log(`Generated calendar and ${events.length} public race pages. No database writes.`);
