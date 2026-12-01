import assert from 'node:assert/strict';
import { writeFile, readdir } from 'node:fs/promises';
import { withBrowser } from './mobile-browser.mjs';

const result = {};
await withBrowser(async ({ send, evaluate }) => {
  await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 844, deviceScaleFactor: 1, mobile: true });
  await send('Page.navigate', { url: 'http://127.0.0.1:4173/artigo/01-dia-1-problema-e-escolhas/' });
  await new Promise(r=>setTimeout(r,200));
  result.scripts = await evaluate('document.scripts.length');
  assert.equal(result.scripts, 0);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  result.skip = await evaluate(`({text:document.activeElement.textContent,top:document.activeElement.getBoundingClientRect().top,outline:getComputedStyle(document.activeElement).outlineStyle})`);
  assert(result.skip.text.includes('Pular') && result.skip.top >= 0 && result.skip.outline === 'solid');
  result.focusOrder = [];
  for (let i=0;i<5;i++) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    result.focusOrder.push(await evaluate('document.activeElement.getAttribute("href")'));
  }
  assert.deepEqual(result.focusOrder, ['/', 'https://github.com/R4elDev/como-usar-sp', '/', '/dia/01/', '/posts/01-dia-1-problema-e-escolhas/capa.png']);
  // The real content has no wide HTML table/code. Inject a stress fixture into
  // this disposable browser DOM, never into the articles or ADRs.
  result.wideBlocks = await evaluate(`(()=>{
    const p=document.querySelector('.prose');
    p.insertAdjacentHTML('beforeend','<pre tabindex="0"><code>'+('long_code_'.repeat(100))+'</code></pre><table tabindex="0"><tr>'+('<td>Coluna larga</td>'.repeat(12))+'</tr></table>');
    return {page:document.documentElement.scrollWidth,blocks:[...p.querySelectorAll('pre,table')].map(e=>{e.scrollLeft=100;return {width:e.clientWidth,content:e.scrollWidth,scrolled:e.scrollLeft>0}})};
  })()`);
  assert(result.wideBlocks.page <= 360 && result.wideBlocks.blocks.every(b=>b.scrolled));
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  result.reducedMotion = await evaluate(`(()=>{const e=document.createElement('div');e.style.animation='future-lettering 2s infinite';document.body.append(e);return {matches:matchMedia('(prefers-reduced-motion: reduce)').matches,animation:getComputedStyle(e).animationName}})()`);
  assert(result.reducedMotion.matches && result.reducedMotion.animation==='none');
  result.contrast = await evaluate(`(()=>{
    const rgb=hex=>hex.trim().match(/[a-f0-9]{2}/gi).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
    const luminance=hex=>rgb(hex).reduce((n,c,i)=>n+c*[.2126,.7152,.0722][i],0);
    const style=getComputedStyle(document.documentElement),paper=luminance(style.getPropertyValue('--color-paper'));
    return Object.fromEntries(['ink','blue'].map(c=>[c,(paper+.05)/(luminance(style.getPropertyValue('--color-'+c))+.05)]));
  })()`);
  assert(Object.values(result.contrast).every(v=>v>=4.5));
  // Inventory every real exported route at 390px, beyond the five page types
  // captured across the full viewport matrix.
  async function routes(directory = 'out') {
    const list = [];
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const file = `${directory}/${entry.name}`;
      if (entry.isDirectory() && !entry.name.startsWith('_')) list.push(...await routes(file));
      else if (entry.name === 'index.html') list.push(file.slice(3, -10));
    }
    return list;
  }
  result.pages = [];
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  for (const route of await routes()) {
    await send('Page.navigate', { url: 'http://127.0.0.1:4173' + route });
    await new Promise(r=>setTimeout(r,150));
    await evaluate('(async()=>{for(const i of document.images){i.scrollIntoView();await i.decode().catch(()=>{})}scrollTo(0,0)})()');
    const page = await evaluate(`({width:document.documentElement.scrollWidth,bodyFont:getComputedStyle(document.body).fontSize,scripts:document.scripts.length,images:[...document.images].every(i=>i.complete&&i.naturalWidth>0&&i.hasAttribute('alt')&&i.hasAttribute('width')&&i.hasAttribute('height')),bytes:performance.getEntriesByType('resource').reduce((n,r)=>n+r.encodedBodySize,0)+performance.getEntriesByType('navigation')[0].encodedBodySize})`);
    assert(page.width<=390 && page.images && page.scripts===0 && parseFloat(page.bodyFont)>=16,route);
    result.pages.push({ route, ...page });
  }
});
await writeFile('.preview/mobile/checks.json', JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));
