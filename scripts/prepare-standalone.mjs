import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const standaloneDir = path.join(root, '.next', 'standalone');

if (!fs.existsSync(standaloneDir)) {
  throw new Error('.next/standalone directory not found. Run next build first.');
}

function copyIfExists(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(src, dest, { recursive: true, force: true });
  console.log(`[standalone] copied ${path.relative(root, src)} -> ${path.relative(root, dest)}`);
}

copyIfExists(path.join(root, '.next', 'static'), path.join(standaloneDir, '.next', 'static'));
copyIfExists(path.join(root, 'data', 'snapshot.json'), path.join(standaloneDir, 'data', 'snapshot.json'));
copyIfExists(path.join(root, 'public'), path.join(standaloneDir, 'public'));
