#!/usr/bin/env node
// Checks agent/entry-suggestions.v1.json, the state aware suggestions of the
// Agent entry bar (iOS, Android and the web read it): the locales are the
// registry's (actions.v1.json), every label, fallback and prompt has its words
// in every locale with the English placeholders, a {count} text has exactly the
// locale's plural forms, every action is a registry action, every item id a row
// lists is defined in `items` and every defined item is listed by some row,
// every state token is known, every `use` names a page
// without cycles, every registry page has rows and `newPages` lists the rest.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const doc = JSON.parse(readFileSync(join(root, 'agent', 'entry-suggestions.v1.json'), 'utf8'));
const registry = JSON.parse(readFileSync(join(root, 'agent', 'actions.v1.json'), 'utf8'));
const errors = [];
const PLACEHOLDER = /\{[A-Za-z]+\}/g;
const KNOWN_PLACEHOLDERS = ['{company}', '{role}', '{jobTitle}', '{date}', '{count}', '{score}', '{school}', '{project}'];
const OPENS = ['file-import'];
const actionIds = new Set(registry.actions.map((a) => a.id));

if (JSON.stringify(doc.locales) !== JSON.stringify(registry.locales)) errors.push('locales: must equal actions.v1.json locales');
for (const locale of doc.locales) {
  const cats = doc.pluralCategories?.[locale];
  if (!Array.isArray(cats) || !cats.includes('other')) errors.push(`pluralCategories.${locale}: a list that ends with other`);
}

const placeholders = (text) => [...new Set(text.match(PLACEHOLDER) ?? [])].sort().join(' ');
const forms = (value) => (typeof value === 'string' ? [value] : Object.values(value ?? {}));

function checkText(where, value) {
  if (!value?.en) return errors.push(`${where}: no en`);
  const plural = typeof value.en !== 'string';
  const expected = placeholders(forms(value.en).join(' '));
  for (const ph of expected.split(' ').filter(Boolean)) if (!KNOWN_PLACEHOLDERS.includes(ph)) errors.push(`${where}: unknown placeholder ${ph}`);
  if (plural !== expected.includes('{count}')) errors.push(`${where}: a text with {count} is a plural object, any other a string`);
  for (const locale of doc.locales) {
    const v = value[locale];
    if (v === undefined) { errors.push(`${where}: no ${locale}`); continue; }
    if (plural) {
      if (typeof v !== 'object' || JSON.stringify(Object.keys(v)) !== JSON.stringify(doc.pluralCategories[locale])) {
        errors.push(`${where}.${locale}: plural forms must be ${doc.pluralCategories[locale].join(', ')}`);
        continue;
      }
    } else if (typeof v !== 'string') { errors.push(`${where}.${locale}: must be a string`); continue; }
    for (const text of forms(v)) {
      if (!text.trim()) errors.push(`${where}.${locale}: empty`);
      if (placeholders(text) !== expected) errors.push(`${where}.${locale}: placeholders "${placeholders(text)}" != "${expected}"`);
      if (/[\u2013\u2014]|\s-\s/.test(text)) errors.push(`${where}.${locale}: dash in user-facing text`);
    }
  }
}

const tokens = new Set([...doc.states, ...Object.keys(doc.conditions)]);
const pageIds = new Set(Object.keys(doc.pages));
const itemIds = new Set(Object.keys(doc.items ?? {}));
const used = new Set();
for (const [id, item] of Object.entries(doc.items ?? {})) {
  const at = `items.${id}`;
  if (!/^[a-z][a-z0-9_]*$/.test(id)) errors.push(`${at}: id must be lower snake case`);
  if (!actionIds.has(item.action)) errors.push(`${at}: unknown action ${item.action}`);
  checkText(`${at}.label`, item.label);
  if (item.fallback) {
    checkText(`${at}.fallback`, item.fallback);
    if (placeholders(forms(item.fallback.en).join(' '))) errors.push(`${at}: a fallback has no placeholder`);
  }
  if (!!item.prompt === !!item.opens) errors.push(`${at}: either a prompt or opens`);
  if (item.prompt) checkText(`${at}.prompt`, item.prompt);
  if (item.opens && !OPENS.includes(item.opens)) errors.push(`${at}: unknown opens ${item.opens}`);
}
for (const [page, rows] of Object.entries(doc.pages)) {
  if (!Array.isArray(rows) || !rows.length) errors.push(`pages.${page}: no rows`);
  for (const [n, row] of rows.entries()) {
    const where = `pages.${page}[${n}]`;
    for (const token of row.state.split('+')) {
      const [base, section] = token.split(':');
      if (!tokens.has(base)) errors.push(`${where}: unknown state token ${token}`);
      if (section !== undefined && (base !== 'S1' || !doc.sections.includes(section))) errors.push(`${where}: unknown section in ${token}`);
    }
    if (('use' in row) === ('items' in row)) errors.push(`${where}: either use or items`);
    if ('use' in row && !pageIds.has(row.use)) errors.push(`${where}: use names unknown page ${row.use}`);
    if (Array.isArray(row.items) && !row.items.length && !row.note) errors.push(`${where}: an empty row says why in note`);
    if (Array.isArray(row.items) && new Set(row.items).size !== row.items.length) errors.push(`${where}: an item twice in one row`);
    for (const id of row.items ?? []) {
      if (typeof id !== 'string' || !itemIds.has(id)) errors.push(`${where}: unknown item ${id}`);
      used.add(id);
    }
  }
}
for (const id of itemIds) if (!used.has(id)) errors.push(`items.${id}: no page row lists it`);
// `use` chains end in rows of their own.
for (const page of pageIds) {
  const path = [page];
  let current = page;
  while (true) {
    const next = doc.pages[current].find((row) => row.use)?.use;
    if (!next || next === 'global') break;
    if (path.includes(next)) { errors.push(`pages.${page}: use cycle ${[...path, next].join(' > ')}`); break; }
    path.push(next);
    current = next;
  }
}
for (const page of Object.keys(registry.pages)) if (!pageIds.has(page)) errors.push(`pages.${page}: registry page has no rows`);
const expectedNew = [...pageIds].filter((p) => !(p in registry.pages)).sort();
if (JSON.stringify([...doc.newPages].sort()) !== JSON.stringify(expectedNew)) errors.push(`newPages: must list exactly ${expectedNew.join(', ')}`);

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`agent/entry-suggestions.v1.json: ${itemIds.size} items, ${pageIds.size} pages (${doc.newPages.length} new), ${doc.locales.length} locales OK`);
