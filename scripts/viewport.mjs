import { spawn } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

// Chrome on Windows clamps its native window width. CDP sets the CSS viewport
// explicitly so a 390px screenshot really tests 390px, rather than cropping 500px.
const browser = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-background-networking', '--hide-scrollbars', '--remote-debugging-port=9224', `--user-data-dir=${path.resolve('.preview/viewport-profile')}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
let socket;
try {
  let tabs;
  for (let attempt = 0; attempt < 50; attempt++) {
    try { tabs = await (await fetch('http://127.0.0.1:9224/json/list')).json(); break; } catch { await new Promise(resolve => setTimeout(resolve, 100)); }
  }
  if (!tabs) throw new Error('Chrome não iniciou.');
  socket = new WebSocket(tabs.find(tab => tab.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map();
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject, timer } = pending.get(message.id);
      clearTimeout(timer); pending.delete(message.id);
      if (message.error) reject(new Error(JSON.stringify(message.error))); else resolve(message.result);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const requestId = ++id;
    const timer = setTimeout(() => { pending.delete(requestId); reject(new Error('Timeout: ' + method)); }, 15000);
    pending.set(requestId, { resolve, reject, timer });
    socket.send(JSON.stringify({ id: requestId, method, params }));
  });
  await send('Page.enable');
  const pages = { home: '/', 'dia-01': '/dia/01/', artigo: '/artigo/01-dia-1-problema-e-escolhas/', adr: '/adr/adr-005/' };
  for (const width of [1280, 390]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 1600, deviceScaleFactor: 1, mobile: width === 390 });
    for (const [name, url] of Object.entries(pages)) {
      await send('Page.navigate', { url: `http://127.0.0.1:4173${url}` });
      await new Promise(resolve => setTimeout(resolve, 200));
      await send('Runtime.evaluate', { expression: 'Promise.all([...document.images].map(img => img.decode().catch(() => {})))', awaitPromise: true });
      const { result } = await send('Runtime.evaluate', { expression: 'JSON.stringify({viewport:innerWidth,content:document.documentElement.scrollWidth, images:[...document.images].every(i=>i.complete&&i.naturalWidth>0)})' });
      const metrics = JSON.parse(result.value);
      console.log(`${name} ${width}: ${JSON.stringify(metrics)}`);
      assert.equal(metrics.viewport, width, 'Viewport incorreto');
      assert(metrics.content <= width, 'Overflow horizontal');
      assert(metrics.images, 'Imagem quebrada');
      const screenshot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width, height: 1600, scale: 1 } });
      await writeFile(`.preview/${name}-${width}.png`, Buffer.from(screenshot.data, 'base64'));
    }
  }
  await send('Browser.close');
} finally { socket?.close(); browser.kill(); }
