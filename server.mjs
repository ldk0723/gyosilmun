import path from 'node:path';
import { pathToFileURL } from 'node:url';

const port = String(Number.parseInt(process.env.PORT || '8080', 10));
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

process.env.PORT = port;
process.env.HOSTNAME = host;

const standaloneDir = path.resolve(process.cwd(), '.next', 'standalone');
process.chdir(standaloneDir);

console.log(`Ready on http://localhost:${port}`);
await import(pathToFileURL(path.join(standaloneDir, 'server.js')).href);
