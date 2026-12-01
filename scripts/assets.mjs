import { readdir, mkdir, copyFile } from 'node:fs/promises';
import path from 'node:path';
// Only local, committed content is used by dev/build.
for (const entry of await readdir('content/posts', { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const destination = path.join('public/posts', entry.name);
  await mkdir(destination, { recursive: true });
  for (const file of await readdir(path.join('content/posts', entry.name))) {
    if (/\.(png|jpe?g|webp)$/i.test(file)) await copyFile(path.join('content/posts', entry.name, file), path.join(destination, file));
  }
}
