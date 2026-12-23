import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const target = process.argv[2];
if (target !== 'public' && target !== 'admin') {
  console.error('Uso: node scripts/prepare-vercel.mjs public|admin');
  process.exit(1);
}

const config = JSON.parse(readFileSync('vercel.json', 'utf8'));
const html = readFileSync(join('dist', 'crediventas-app', 'browser', 'index.html'), 'utf8');
const hashes = [...html.matchAll(/<script(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script>/gi)]
  .map(match => "'sha256-" + createHash('sha256').update(match[1], 'utf8').digest('base64') + "'");
const headers = config.headers[0].headers;
const report = headers.find(header => header.key === 'Content-Security-Policy-Report-Only');
const enforced = headers.find(header => header.key === 'Content-Security-Policy');
if (!report || !enforced) throw new Error('Falta la configuración de CSP.');
enforced.value = report.value.replace("script-src 'self' 'unsafe-inline'", ["script-src 'self'", ...hashes].join(' ')) + "; frame-ancestors 'none'; object-src 'none'; base-uri 'self'";
config.headers[0].headers = headers.filter(header => header !== report);
if (target === 'admin') delete config.routes;
const destination = join('dist', 'crediventas-app', 'browser', 'vercel.json');
writeFileSync(destination, JSON.stringify(config, null, 2) + '\n');
console.log(`Configuración ${target} preparada en ${destination}`);
