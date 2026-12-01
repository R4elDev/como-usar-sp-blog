import { spawnSync } from 'node:child_process';
import { mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const pages = { home: '/', 'dia-01': '/dia/01/', artigo: '/artigo/01-dia-1-problema-e-escolhas/', adr: '/adr/adr-005/' };
await mkdir('.preview', { recursive: true });
for (const width of [1280, 390]) {
  for (const [name, url] of Object.entries(pages)) {
    const file = path.resolve(`.preview/${name}-${width}.png`);
    const result = spawnSync(chrome, ['--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-background-networking', `--user-data-dir=${path.resolve('.preview/capture-profile')}`, `--screenshot=${file}`, `--window-size=${width},1600`, '--hide-scrollbars', '--timeout=10000', `http://127.0.0.1:4173${url}`], { timeout: 30000, windowsHide: true, encoding: 'utf8' });
    if (result.error || result.status !== 0) throw new Error(result.error?.message || result.stderr);
    const info = await stat(file);
    console.log(`${name}-${width}.png: ${info.size} bytes`);
  }
}
