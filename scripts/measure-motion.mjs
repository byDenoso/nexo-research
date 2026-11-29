// Compare identical local production builds with fresh browser contexts.
import {chromium, devices} from '@playwright/test';

const baseURL = process.argv[2] ?? 'http://localhost:4191';
const browser = await chromium.launch({channel: process.env.PW_CHANNEL || 'chrome', headless: true});
const results = [];
try {
  for (const [profile, device] of [['desktop', devices['Desktop Chrome']], ['mobile', devices['Pixel 5']]]) {
    for (const path of ['/pt', '/pt/results', '/pt/resultado-vivo']) {
      for (let run = 0; run < 3; run++) {
        const context = await browser.newContext({...device, reducedMotion: 'no-preference'});
        const page = await context.newPage();
        await page.addInitScript(() => {
          window.motionMetrics = {lcp: 0, longTasks: 0, longTaskMs: 0};
          try {
            new PerformanceObserver(list => {
              for (const entry of list.getEntries()) window.motionMetrics.lcp = entry.startTime;
            }).observe({type: 'largest-contentful-paint', buffered: true});
            new PerformanceObserver(list => {
              for (const entry of list.getEntries()) {
                window.motionMetrics.longTasks++;
                window.motionMetrics.longTaskMs += entry.duration;
              }
            }).observe({type: 'longtask', buffered: true});
          } catch {}
        });
        await page.goto(baseURL + path, {waitUntil: 'load'});
        await page.locator('main h1').first().waitFor({state: 'visible'});
        const result = await page.evaluate(async () => {
          await new Promise(resolve => setTimeout(resolve, 1000));
          const nav = performance.getEntriesByType('navigation')[0];
          const resources = performance.getEntriesByType('resource');
          const initial = {...window.motionMetrics};
          const bytes = extension => resources.filter(r => new URL(r.name).pathname.endsWith(extension))
            .reduce((sum, r) => sum + r.encodedBodySize, 0);
          const frames = [];
          let last = performance.now(), start = last;
          await new Promise(resolve => {
            function step(now) {
              frames.push(now - last);
              last = now;
              window.scrollTo(0, Math.min(2000, (now - start) * 1.4));
              if (now - start < 1400) requestAnimationFrame(step);
              else resolve();
            }
            requestAnimationFrame(step);
          });
          frames.sort((a, b) => a - b);
          return {
            lcp: Math.round(initial.lcp), load: Math.round(nav.loadEventEnd),
            jsKiB: Math.round(bytes('.js') / 1024), cssKiB: Math.round(bytes('.css') / 1024),
            longTasks: initial.longTasks, longTaskMs: Math.round(initial.longTaskMs),
            scrollFrameP95: Math.round(frames[Math.floor((frames.length - 1) * .95)] * 10) / 10
          };
        });
        results.push({profile, path, run: run + 1, ...result});
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}
const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const summary = [...new Set(results.map(r => r.profile + ' ' + r.path))].map(key => {
  const rows = results.filter(r => r.profile + ' ' + r.path === key);
  const metrics = Object.keys(rows[0]).filter(key => !['profile', 'path', 'run'].includes(key));
  return {route: key, ...Object.fromEntries(metrics.map(metric => [metric, median(rows.map(row => row[metric]))]))};
});
console.log(JSON.stringify({baseURL, results, summary}, null, 2));
