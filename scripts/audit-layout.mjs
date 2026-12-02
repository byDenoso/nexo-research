// Responsive audit of every canonical public URL, in both themes. No remote writes.
// Run: node scripts/audit-layout.mjs https://nexoresearch.org <output.json>
import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

const base = process.argv[2] || 'https://nexoresearch.org';
const output = process.argv[3] || 'layout-audit.json';
const widths = (process.env.LAYOUT_WIDTHS || '295,375,768,1024,1440').split(',').map(Number);
const sitemap = await (await fetch(`${base}/sitemap.xml`)).text();
const paths = [...new Set(Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), match => new URL(match[1]).pathname))];
if (!paths.length) throw new Error('No canonical URLs in sitemap');
// Deliberately non-indexed public surfaces and representative direct-record pages.
const supplemental = ['pt', 'en'].flatMap(locale => {
  const paths = locale === 'pt'
    ? ['/observatorio', '/conhecimento', '/results/page/2']
    : ['/observatorio', '/knowledge', '/results/page/2'];
  return paths.map(path => '/' + locale + path);
});
const allPaths = [...new Set([...paths, ...supplemental])];
const selected = process.env.LAYOUT_PATHS ? allPaths.filter(path => new RegExp(process.env.LAYOUT_PATHS).test(path)) : allPaths;
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
const report = { base, widths, themes: ['light', 'dark'], canonicalUrls: paths.length, checkedUrls: selected.length, cases: 0, errors: [], issues: [], transientFlags: [] };
const page = await context.newPage();

try {
  for (const path of selected) {
    try {
      const response = await page.goto(`${base}${path}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      if (response?.status() !== 200) throw new Error(`HTTP ${response?.status()}`);
      await page.locator('main').waitFor({ state: 'attached' });
      await page.evaluate(async () => {
        await document.fonts.ready;
        // Materialize below-fold sections so their actual text, not placeholders, is measured.
        for (const element of document.querySelectorAll('main *')) {
          if (getComputedStyle(element).contentVisibility === 'auto') element.style.contentVisibility = 'visible';
        }
      });
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        // The first frame after a viewport resize can mix the old computed vw
        // tokens with the new document width. Measure a settled layout, not that frame.
        await page.evaluate(async () => {
          const start = performance.now();
          do {
            await new Promise(requestAnimationFrame);
            document.documentElement.getBoundingClientRect();
          } while (performance.now() - start < 55);
        });
        for (const theme of report.themes) {
          const measure = async currentTheme => {
            document.documentElement.dataset.theme = currentTheme;
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            const tolerance = 1.5;
            const rootWidth = document.documentElement.clientWidth;
            const issues = [];
            const rounded = value => Math.round(value * 10) / 10;
            const label = element => `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ''}${Array.from(element.classList).slice(0, 3).map(name => `.${name}`).join('')}`;
            const excluded = element => element.closest('svg, canvas, .sr-only, [hidden], .tex-scroll, .activity-table, .nx-values, .table-scroll, .table-wrap, .overflow-x-auto, .record-rerun') || getComputedStyle(element).visibility !== 'visible';
            const rectVisible = rect => rect.width > 0 && rect.height > 0;
            const overlap = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > tolerance && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > tolerance;
            if (document.documentElement.scrollWidth > rootWidth + tolerance) issues.push({ kind: 'document-overflow', amount: document.documentElement.scrollWidth - rootWidth });

            // Text ranges detect clipping even when a parent hides horizontal overflow.
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            const seen = new Set();
            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
              const element = node.parentElement;
              if (!element || !node.textContent?.trim() || element.closest('script, style, template') || excluded(element)) continue;
              const range = document.createRange();
              range.selectNodeContents(node);
              for (const rect of range.getClientRects()) {
                if (!rectVisible(rect)) continue;
                const amount = Math.max(-rect.left, rect.right - rootWidth);
                if (amount <= tolerance) continue;
                // A local scrollport is valid if its scrollable content is reachable.
                let scrollable = false;
                for (let parent = element; parent && parent !== document.body; parent = parent.parentElement) {
                  if (['auto', 'scroll'].includes(getComputedStyle(parent).overflowX)) { scrollable = true; break; }
                }
                if (scrollable) continue;
                const key = `${label(element)}|${node.textContent.trim().slice(0, 90)}`;
                if (!seen.has(key)) {
                  seen.add(key);
                  issues.push({ kind: 'text-overflow', element: label(element), text: node.textContent.trim().slice(0, 90), amount: rounded(amount) });
                }
              }
            }
            for (const panel of document.querySelectorAll('.catalogue-note, .publication-strip')) {
              if (rectVisible(panel.getBoundingClientRect())) {
                const style = getComputedStyle(panel);
                if (+parseFloat(style.paddingInlineStart) < 12 || +parseFloat(style.paddingInlineEnd) < 12) issues.push({ kind: 'panel-gutter', element: label(panel), start: style.paddingInlineStart, end: style.paddingInlineEnd });
              }
            }

            for (const parent of document.querySelectorAll('.site-header .header-inner, .catalogue-note .inst-facts > div, .nx-catalogue-head dl div')) {
              const children = Array.from(parent.children).filter(element => !excluded(element) && rectVisible(element.getBoundingClientRect()));
              for (let i = 0; i < children.length; i++) for (let j = i + 1; j < children.length; j++) {
                if (overlap(children[i].getBoundingClientRect(), children[j].getBoundingClientRect())) issues.push({ kind: 'sibling-overlap', parent: label(parent), first: label(children[i]), second: label(children[j]) });
              }
            }
            return issues;
          };
          let issues = await page.evaluate(measure, theme);
          // Retain both observations if a just-resized browser reports stale
          // geometry. Do not count a one-frame flag as a reproducible defect.
          if (issues.some(issue => issue.kind !== 'panel-gutter')) {
            await page.evaluate(() => new Promise(resolve => setTimeout(resolve, 100)));
            const repeated = await page.evaluate(measure, theme);
            if (JSON.stringify(issues) !== JSON.stringify(repeated)) report.transientFlags.push({path, width, theme, first: issues, repeated});
            issues = repeated;
          }
          report.cases++;
          if (issues.length) report.issues.push({ path, width, theme, issues });
        }
      }
      if (report.cases % 100 === 0) console.log(`${report.cases} cases; ${report.issues.length} with geometric flags`);
    } catch (error) {
      report.errors.push({ path, error: String(error) });
    }
  }
} finally {
  await browser.close();
  await writeFile(output, JSON.stringify(report, null, 2));
}
console.log(JSON.stringify({ cases: report.cases, canonicalUrls: report.canonicalUrls, checkedUrls: report.checkedUrls, flaggedCases: report.issues.length, transientFlags: report.transientFlags.length, errors: report.errors.length, output }));
