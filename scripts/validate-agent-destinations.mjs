#!/usr/bin/env node
// Checks agent/destinations.v1.json, the navigation map of every place the
// Agent can open (iOS generates its Swift from it; the web and the backend
// read it; Android routes the places listed for it): unique ids, a title in
// every locale, keywords in en and de, a known parent without cycles, known
// params (a web path names exactly its required ones), known platforms (ios,
// android, web; every place is an iOS one), known controls, and aliases that
// name a destination.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const doc = JSON.parse(readFileSync(join(root, 'agent', 'destinations.v1.json'), 'utf8'));
const errors = [];
const byId = new Map();

for (const d of doc.destinations) {
  if (!/^[a-z][A-Za-z]*(\.[a-z][A-Za-z]*)*$/.test(d.id)) errors.push(`${d.id}: id must be dotted camelCase`);
  if (byId.has(d.id)) errors.push(`${d.id}: duplicate id`);
  byId.set(d.id, d);
}

for (const d of doc.destinations) {
  for (const locale of doc.locales) {
    if (!d.title?.[locale]?.trim()) errors.push(`${d.id}: title has no ${locale}`);
  }
  for (const locale of ['en', 'de']) {
    if (!d.keywords?.[locale]?.length) errors.push(`${d.id}: keywords has no ${locale}`);
  }
  if (d.parent !== undefined && !byId.has(d.parent)) errors.push(`${d.id}: unknown parent ${d.parent}`);
  const required = [];
  for (const p of d.params) {
    if (!doc.params[p.name]) errors.push(`${d.id}: unknown param ${p.name}`);
    if (p.required) required.push(p.name);
  }
  if (required.length && !d.parent) errors.push(`${d.id}: has required params but no parent to fall back to`);
  if (!d.platforms.includes('ios')) errors.push(`${d.id}: every destination is an iOS place`);
  for (const platform of d.platforms) {
    if (!['ios', 'android', 'web'].includes(platform)) errors.push(`${d.id}: unknown platform ${platform}`);
  }
  if (new Set(d.platforms).size !== d.platforms.length) errors.push(`${d.id}: a platform is listed twice`);
  if (d.platforms.includes('web') !== Boolean(d.web)) errors.push(`${d.id}: web platform and web path must go together`);
  if (d.web) {
    const named = [...d.web.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    if (named.join() !== [...required].sort().join()) errors.push(`${d.id}: web path names ${named} but requires ${required}`);
  }
  for (const control of d.controls ?? []) {
    if (!doc.controls[control]) errors.push(`${d.id}: unknown control ${control}`);
  }
  if (d.focus && !(d.controls ?? []).includes(d.focus)) errors.push(`${d.id}: focus ${d.focus} is not one of its controls`);
  // The parent chain ends.
  const seen = new Set([d.id]);
  for (let at = d.parent; at; at = byId.get(at)?.parent) {
    if (seen.has(at)) { errors.push(`${d.id}: parent cycle through ${at}`); break; }
    seen.add(at);
  }
}
for (const [alias, id] of Object.entries(doc.aliases)) {
  if (!byId.has(id)) errors.push(`aliases.${alias}: unknown destination ${id}`);
  if (byId.has(alias)) errors.push(`aliases.${alias}: is also a destination id`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`agent/destinations.v1.json: ${byId.size} destinations, ${Object.keys(doc.controls).length} controls OK`);
