import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '../.pgdata');
const port = Number(process.env.PGLITE_PORT || 5433);
const host = '127.0.0.1';

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

console.log(`Starting local PostgreSQL (PGlite) with dataDir=${dataDir} ...`);
const db = new PGlite(dataDir);
await db.waitReady;

const server = new PGLiteSocketServer({
  db,
  port,
  host,
  maxConnections: 20,
});

await server.start();
console.log(`Local PostgreSQL (PGlite) listening at postgresql://postgres:postgres@${host}:${port}/postgres?sslmode=disable`);

const shutdown = async () => {
  console.log('\nShutting down local PostgreSQL (PGlite)...');
  await server.stop();
  await db.close();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
