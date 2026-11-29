import {chromium, devices} from '@playwright/test';
import {writeFile} from 'node:fs/promises';

const [origin = 'https://nexoresearch.org', out] = process.argv.slice(2);
const browser = await chromium.launch({channel: process.env.PW_CHANNEL || 'chrome', headless: true});
const allPlans = [
  {route: '/pt', theme: 'light', repetitions: 3},
  {route: '/pt', theme: 'dark', repetitions: 3},
  {route: '/pt/results', theme: 'dark', repetitions: 2},
  {route: '/pt/resultado-vivo', theme: 'dark', repetitions: 2},
  {route: '/pt/observatorio', theme: 'dark', repetitions: 2},
  {route: '/pt/data', theme: 'light', repetitions: 2}
];
const selectedRoutes = process.env.AUDIT_ROUTES?.split(',');
const plans = allPlans.filter(plan=>(!selectedRoutes || selectedRoutes.includes(plan.route)) &&
  (!process.env.AUDIT_THEME || plan.theme === process.env.AUDIT_THEME))
  .map(plan=>({...plan, repetitions:Number(process.env.AUDIT_REPETITIONS || plan.repetitions)}));
const results = [];
try {
  for (const [profile, device, cpu] of [['desktop', devices['Desktop Chrome'], 1], ['mobile', devices['Pixel 5'], 4]]) {
    for (const plan of plans) for (let run = 0; run < plan.repetitions; run++) {
      const context = await browser.newContext({...device, reducedMotion: 'no-preference'});
      await context.addInitScript(({theme}) => {
        localStorage.setItem('nexo-theme', theme);
        window.audit = {lcp: 0, cls: 0, longTasks: 0, longMs: 0};
        for (const [type, callback] of [
          ['largest-contentful-paint', entry => {window.audit.lcp = entry.startTime;}],
          ['layout-shift', entry => {if (!entry.hadRecentInput) window.audit.cls += entry.value;}],
          ['longtask', entry => {window.audit.longTasks++; window.audit.longMs += entry.duration;}]
        ]) try {new PerformanceObserver(list => {for (const e of list.getEntries()) callback(e);}).observe({type, buffered: true});} catch {}
      }, {theme: plan.theme});
      const page = await context.newPage();
      const session = await context.newCDPSession(page);
      await session.send('Performance.enable');
      await session.send('Emulation.setCPUThrottlingRate', {rate: cpu});
      const errors = [];
      let rscRequests = 0;
      page.on('pageerror', error => errors.push(error.message));
      page.on('request', request=>{if(new URL(request.url()).searchParams.has('_rsc'))rscRequests++;});
      const response = await page.goto(origin + plan.route, {waitUntil: 'load', timeout: 60000});
      await page.locator('main h1').first().waitFor({state: 'visible'});
      await page.waitForTimeout(1100);
      const initial = await page.evaluate(() => {
        const nav = performance.getEntriesByType('navigation')[0];
        const entries = performance.getEntriesByType('resource');
        const bytes = ext => entries.filter(e => ext.test(new URL(e.name).pathname)).reduce((n,e)=>n+e.encodedBodySize,0);
        const largest = entries.map(e=>({path:new URL(e.name).pathname,size:e.encodedBodySize,duration:Math.round(e.duration)})).sort((a,b)=>b.size-a.size).slice(0,8);
        return { ...window.audit, ttfb: Math.round(nav.responseStart), load: Math.round(nav.loadEventEnd),
          transferKiB: Math.round((entries.reduce((n,e)=>n+e.transferSize,0)+nav.transferSize)/1024),
          jsKiB:Math.round(bytes(/\.js$/)/1024), cssKiB:Math.round(bytes(/\.css$/)/1024),
          binaryKiB:Math.round(bytes(/\.bin$/)/1024), largest };
      });
      const before = Object.fromEntries((await session.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
      const frame = await page.evaluate(async () => {
        const intervals = [];
        let last = performance.now(), start = last;
        const limit = Math.min(2600, Math.max(0, document.documentElement.scrollHeight-innerHeight));
        await new Promise(resolve => {function step(now) {
          intervals.push(now-last);last=now;
          window.scrollTo({top: Math.min(limit, limit*(now-start)/1800),behavior:'instant'});
          if(now-start<1800) requestAnimationFrame(step);else resolve();
        }requestAnimationFrame(step);});
        const sorted=intervals.slice().sort((a,b)=>a-b);
        return {p95:Math.round(sorted[Math.floor((sorted.length-1)*.95)]*10)/10,
          frames:intervals.length,over16:intervals.filter(n=>n>16.7).length,over33:intervals.filter(n=>n>33.3).length,
          cls:window.audit.cls,longTasks:window.audit.longTasks,longMs:window.audit.longMs,
          documentOverflow: Math.max(0,document.documentElement.scrollWidth-innerWidth)};
      });
      const after = Object.fromEntries((await session.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
      await page.waitForTimeout(750);
      const afterScrollKiB = await page.evaluate(() => Math.round(performance.getEntriesByType('resource').reduce((n,e)=>n+e.transferSize,0)/1024));
      const delta = key => Math.round((after[key]-before[key])*1000);
      results.push({profile, cpu, ...plan, run:run+1,status:response.status(), initial, frame,
        taskMs:delta('TaskDuration'),scriptMs:delta('ScriptDuration'),layoutMs:delta('LayoutDuration'),styleMs:delta('RecalcStyleDuration'),
        rscRequests,afterScrollKiB,errors});
      console.log(profile, plan.route, plan.theme, run+1, 'LCP',Math.round(initial.lcp),'ms; scroll p95',frame.p95,'ms; transfer',initial.transferKiB,'KiB');
      await context.close();
    }
  }
} finally {await browser.close();}
const median = items => {
  const sorted=items.sort((a,b)=>a-b), mid=Math.floor(sorted.length/2);
  return sorted.length%2 ? sorted[mid] : (sorted[mid-1]+sorted[mid])/2;
};
const groups = [...new Set(results.map(r=>[r.profile,r.route,r.theme].join(' ')))];
const summary = groups.map(group=>{
  const items=results.filter(r=>[r.profile,r.route,r.theme].join(' ')===group);
  const read = fn=>median(items.map(fn));
  return {group,n:items.length,lcp:Math.round(read(r=>r.initial.lcp)),load:read(r=>r.initial.load),
    transferKiB:read(r=>r.initial.transferKiB),jsKiB:read(r=>r.initial.jsKiB),cssKiB:read(r=>r.initial.cssKiB),binaryKiB:read(r=>r.initial.binaryKiB),
    scrollP95:read(r=>r.frame.p95),over33:read(r=>r.frame.over33),scrollTaskMs:read(r=>r.taskMs),scrollScriptMs:read(r=>r.scriptMs),
    scrollLayoutMs:read(r=>r.layoutMs),scrollStyleMs:read(r=>r.styleMs),cls:read(r=>r.frame.cls),
    rscRequests:read(r=>r.rscRequests),afterScrollKiB:read(r=>r.afterScrollKiB),
    errors:items.flatMap(r=>r.errors)};
});
const record={origin,results,summary};
if(out) await writeFile(out,JSON.stringify(record,null,2));
console.table(summary);
