import { createServer } from 'node:http';
import next from 'next';

const port = Number.parseInt(process.env.PORT || '8080', 10);
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
const dev = process.env.NODE_ENV === 'development';

const app = next({ dev, hostname: host, port });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    const server = createServer((req, res) => {
      handle(req, res).catch((err) => {
        console.error('Request error:', err instanceof Error ? err.message : 'unknown');
        if (!res.headersSent) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('Internal Server Error');
        }
      });
    });

    server.listen(port, host, () => {
      console.log(`Ready on http://localhost:${port}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err instanceof Error ? err.message : 'unknown');
    process.exit(1);
  });
