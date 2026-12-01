import { writeFile } from 'node:fs/promises';
import { withBrowser } from './mobile-browser.mjs';

const phase = process.argv[2] || 'depois';
if (!['antes', 'depois'].includes(phase)) throw new Error('Use antes ou depois');
const pages = { home: '/', 'dia-01': '/dia/01/', 'dia-02': '/dia/02/', artigo: '/artigo/01-dia-1-problema-e-escolhas/', adr: '/adr/adr-005/' };
const results = [];
await withBrowser(async ({ send, evaluate }) => {
  for (const width of [360, 375, 390, 412, 430, 844]) {
    const height = width === 844 ? 390 : 844;
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: true });
    for (const [name, url] of Object.entries(pages)) {
      await send('Page.navigate', { url: `http://127.0.0.1:4173${url}` });
      await new Promise(r => setTimeout(r, 200));
      await evaluate('document.fonts.ready');
      // Scroll all lazy images into view so the total measures the whole page.
      await evaluate(`(async()=>{ for(const img of document.images){img.scrollIntoView();await img.decode().catch(()=>{});}scrollTo(0,0)})()`);
      const metrics = await evaluate(`(()=>{
        const links=[...document.querySelectorAll('a')].filter(a=>!a.classList.contains('skip'));
        const small=links.filter(a=>{const r=a.getBoundingClientRect();return r.width<44||r.height<44}).map(a=>({text:a.textContent.trim().slice(0,70),width:a.offsetWidth,height:a.offsetHeight}));
        return {viewport:innerWidth,content:document.documentElement.scrollWidth,bodyFont:getComputedStyle(document.body).fontSize,smallTargets:small,
          images:[...document.images].map(i=>({src:i.currentSrc,width:i.naturalWidth,ok:i.complete&&i.naturalWidth>0,dimensions:i.hasAttribute('width')&&i.hasAttribute('height'),alt:i.hasAttribute('alt')})),
          bytes:performance.getEntriesByType('resource').reduce((n,r)=>n+r.encodedBodySize,0)+performance.getEntriesByType('navigation')[0].encodedBodySize,
          resources:performance.getEntriesByType('resource').map(r=>({url:r.name,bytes:r.encodedBodySize,type:r.initiatorType})),
          headings:[...document.querySelectorAll('h1,h2,h3,h4')].map(h=>h.tagName),
          external:performance.getEntriesByType('resource').filter(r=>!r.name.startsWith(location.origin)).map(r=>r.name)
        }
      })()`);
      results.push({ name, width, ...metrics });
      console.log(`${phase} ${name} ${width}: ${metrics.content}px, ${metrics.bytes} B, ${metrics.smallTargets.length} alvos pequenos`);
      if ([360,430].includes(width)) {
        const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: Math.min(await evaluate('document.documentElement.scrollHeight'), 18000), scale: 1 } });
        await writeFile(`.preview/mobile/${phase}-${name}-${width}.png`, Buffer.from(shot.data, 'base64'));
      }
    }
  }
  // DPR 2 verifies the selected image candidate on a typical phone.
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: 'http://127.0.0.1:4173' + pages.artigo });
  await new Promise(r=>setTimeout(r,200));
  await evaluate('Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))');
  await writeFile(`.preview/mobile/${phase}-dpr2.json`, JSON.stringify(await evaluate('[...document.images].map(i=>({src:i.currentSrc,width:i.naturalWidth}))'), null, 2));
});
await writeFile(`.preview/mobile/${phase}.json`, JSON.stringify(results, null, 2));
if (phase === 'depois' && results.some(r => r.content > r.width || r.smallTargets.length || r.images.some(i=>!i.ok||!i.dimensions||!i.alt) || r.external.length || parseFloat(r.bodyFont)<16)) throw new Error('Verifique falhas nas métricas mobile.');
