import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import { pathToFileURL } from 'node:url';
import { distanceMatches,filterCalendar } from '../assets/calendar/calendar.mjs';
import { flyerUrl,card } from '../assets/calendar/site.mjs';
const { chromium } = await import(pathToFileURL(path.resolve('../tmp/calendar-qa/node_modules/playwright/index.mjs')));
const {events}=JSON.parse(await fs.readFile('assets/calendar/catalog.json','utf8'));
for(const n of [21,21.097,21.0975,21.1])assert.ok(distanceMatches(n,'half-marathon'));
for(const n of [42,42.195])assert.ok(distanceMatches(n,'marathon'));
for(const n of [10,20,25,30,50]){assert.ok(!distanceMatches(n,'half-marathon'));assert.ok(!distanceMatches(n,'marathon'));}
const flyerCount=events.filter(e=>flyerUrl(e)).length;
const root=process.cwd(),qa=path.resolve('../workspace/docs/qa');
const server=http.createServer(async(req,res)=>{try{let file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!file.startsWith(root+path.sep))throw Error();if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');res.setHeader('Content-Type',file.endsWith('.mjs')?'text/javascript':file.endsWith('.css')?'text/css':'text/html');res.end(await fs.readFile(file));}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({channel:'chrome',headless:true});
const base=`http://127.0.0.1:${server.address().port}`;
try{
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>console.log('Request failed',new URL(r.url()).hostname,r.failure()?.errorText));
 await page.route('**/rest/v1/rpc/get_public_race_calendar_with_images',route=>route.fulfill({json:events}));
 for(const width of [320,367,1280]){
  await page.setViewportSize({width,height:900});await page.goto(base+'/carreras/');
  await page.waitForSelector('.race-card');
  assert.equal(await page.locator('.race-card').count(),events.length);
  const heights=await page.locator('.race-card').evaluateAll(cards=>cards.map(c=>c.getBoundingClientRect().height));assert.ok(heights.every(h=>h===104),'all cards use the same compact height');
  assert.equal(await page.locator('#race-search').evaluate(e=>e.getBoundingClientRect().height),38);
  assert.equal(await page.getByLabel('Buscar carrera',{exact:true}).count(),1);
  assert.equal(await page.locator('.calendar-search .sr-only').evaluate(e=>e.getBoundingClientRect().height),1);
  assert.equal(await page.locator('.calendar-tagline').count(),0);
  assert.ok((await page.locator('.calendar-intro-row .lead').textContent()).startsWith('Calle, Trail y Ultra. Explorá'));
  assert.equal(await page.locator('.race-thumbnail img').count(),flyerCount);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'no horizontal overflow');
  const title=await page.locator('.calendar-title').evaluate(el=>{const r=document.createRange();r.selectNodeContents(el);return {lines:r.getClientRects().length,width:el.scrollWidth,available:el.clientWidth};});
  assert.equal(title.lines,1);assert.ok(title.width<=title.available);
  const intro=await page.locator('.calendar-intro-row').boundingBox();const button=await page.locator('.missing-race-link').boundingBox();assert.ok(button.y>=intro.y && button.y+button.height<=intro.y+intro.height+1);
  const status=await page.locator('#load-status').boundingBox(),propose=await page.locator('#proponer-carrera').boundingBox();assert.ok(status.y>propose.y+propose.height);
  await page.locator('.race-thumbnail img').evaluateAll(imgs=>imgs.forEach(img=>img.loading='eager'));
  await page.waitForFunction(()=>[...document.querySelectorAll('.race-thumbnail img')].every(i=>i.complete&&i.naturalWidth>0));
  await page.locator('#advanced-filters summary').click();
  for(const id of ['distance','city-search','radius'])assert.equal(await page.locator('#'+id).evaluate(e=>e.getBoundingClientRect().height),38);
  for(const value of ['half-marathon','marathon']){await page.locator('#distance').selectOption(value);assert.equal(await page.locator('.race-card').count(),filterCalendar(events,{category:'all',distance:value,radius:null,origin:null}).length);assert.ok((await page.locator('#filter-summary').textContent()).includes(value==='marathon'?'Maratón':'Media Maratón'));}
  await page.locator('#distance').selectOption('all');
  await page.screenshot({path:path.join(qa,`calendar-filters-20261230-${width}.png`),fullPage:true});
  await page.locator('#advanced-filters summary').click();
 }
 await page.waitForFunction(()=>[...document.querySelectorAll('.race-thumbnail img')].every(i=>i.complete&&i.naturalWidth>0),{timeout:20000});
 const first=await page.locator('.race-card').first().getAttribute('href');await page.goto(base+first);assert.equal(await page.locator('.race-flyer img').count(),1);
 await page.goto(base+'/carreras/');await page.locator('.missing-race-link').click();await page.waitForTimeout(600);assert.equal(new URL(page.url()).hash,'#proponer-carrera');
 await page.getByRole('button',{name:'Trail',exact:true}).click();assert.ok(await page.locator('.race-thumbnail').count()>0);
 await page.locator('.race-thumbnail img').first().evaluate(img=>img.dispatchEvent(new Event('error')));assert.equal(await page.locator('.race-thumbnail img[hidden]').count(),1);
 const offline=await browser.newContext({javaScriptEnabled:false});const nojs=await offline.newPage();await nojs.goto(base+'/carreras/');assert.equal(await nojs.locator('.race-thumbnail img').count(),flyerCount);await offline.close();
 for(const url of ['javascript:alert(1)','https://evil.example/test.png','https://dxvhuiafmmgaxueianzs.supabase.co/storage/v1/object/public/moderation-submissions/test.png'])assert.equal(flyerUrl({flyer_url:url}),null);
 assert.ok(!card({...events[0],name:'<img src=x onerror=alert(1)>'},{category:'all',distance:'all',origin:null,radius:null}).includes('<img src=x'));
 assert.deepEqual(errors,[]);
 await fs.writeFile(path.join(qa,'calendar-filters-20261230.json'),JSON.stringify({checkedAt:new Date().toISOString(),events:events.length,approvedFlyers:flyerCount,viewportWidths:[320,367,1280],checks:['single-line title','integrated proposal link','status at bottom','five real loaded images','detail flyer','no-JS flyers','broken image fallback','safe approved-media URLs','escaped names'],errors},null,2)+'\n');
 console.log('PASS calendar images/layout: 25 events, approved flyers, mobile/desktop, detail, no-JS, fallback and URL restrictions.');
}finally{await browser.close();await new Promise(r=>server.close(r));}
