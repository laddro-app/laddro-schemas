#!/usr/bin/env node
// Checks agent/actions.v1.json, the one registry of the Agent's quick
// actions (iOS generates its Swift from it; the web and the backend read it):
// every action has its words in every locale, every page and notification
// names a known action, every icon is in `icons`, and every required kind but `resume` (always the
// page's or the default resume) has the box that opens when it is missing.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const doc = JSON.parse(readFileSync(join(root, 'agent', 'actions.v1.json'), 'utf8'));
const errors = [];
const ids = new Set();
if (!Array.isArray(doc.icons) || new Set(doc.icons).size !== doc.icons.length || doc.icons.some((icon) => !/^[a-z]+$/.test(icon))) errors.push('icons: a list of distinct lower-case words');

for (const action of doc.actions) {
  if (ids.has(action.id)) errors.push(`${action.id}: duplicate id`);
  ids.add(action.id);
  for (const field of ['label', 'message', 'messageWithJob']) {
    if (!action[field]) continue;
    for (const locale of doc.locales) {
      if (!action[field][locale]?.trim()) errors.push(`${action.id}: ${field} has no ${locale}`);
    }
  }
  if (action.messageWithJob) {
    for (const [locale, text] of Object.entries(action.messageWithJob)) {
      if (!text.includes('{role}') || !text.includes('{company}')) errors.push(`${action.id}: messageWithJob ${locale} lacks {role} or {company}`);
    }
  }
  for (const kind of [...action.requires, ...action.optional]) {
    if (!doc.kinds.includes(kind)) errors.push(`${action.id}: unknown kind ${kind}`);
  }
  for (const kind of action.requires) {
    if (kind !== 'resume' && !action.missing[kind]) errors.push(`${action.id}: requires ${kind} but has no missing box`);
  }
  if (!doc.icons.includes(action.icon)) errors.push(`${action.id}: unknown icon ${action.icon} (icons lists every word the clients map)`);
  if (!doc.destinations.includes(action.destination)) errors.push(`${action.id}: unknown destination ${action.destination}`);
}
for (const [page, list] of Object.entries(doc.pages)) {
  for (const id of list) if (!ids.has(id)) errors.push(`pages.${page}: unknown action ${id}`);
}
const STAGES = ['noResume', 'inProgress', 'ready'];
for (const stage of STAGES) if (!doc.stages?.[stage]) errors.push(`stages.${stage}: missing`);
for (const [stage, spec] of Object.entries(doc.stages ?? {})) {
  if (!STAGES.includes(stage)) errors.push(`stages.${stage}: unknown stage`);
  for (const field of ['heading', 'outOfScope']) {
    if (!spec[field]) continue;
    for (const locale of doc.locales) {
      if (!spec[field][locale]?.trim()) errors.push(`stages.${stage}: ${field} has no ${locale}`);
    }
  }
  if (!!spec.heading !== !!spec.actions) errors.push(`stages.${stage}: heading and actions go together`);
  for (const id of spec.actions ?? []) if (!ids.has(id)) errors.push(`stages.${stage}: unknown action ${id}`);
}
for (const [page, heading] of Object.entries(doc.pageHeadings ?? {})) {
  if (!doc.pages[page]) errors.push(`pageHeadings.${page}: unknown page`);
  for (const locale of doc.locales) if (!heading[locale]?.trim()) errors.push(`pageHeadings.${page}: no ${locale}`);
}
// Only the app runs these: never a turn.
for (const action of doc.actions) {
  const appRun = ['resumeFile', 'templatePicker'].includes(action.destination);
  if (appRun !== (action.engine.endpoint === 'app')) errors.push(`${action.id}: destination ${action.destination} and engine ${action.engine.endpoint} disagree`);
}
for (const [trigger, id] of Object.entries(doc.notifications)) {
  if (!ids.has(id)) errors.push(`notifications.${trigger}: unknown action ${id}`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`agent/actions.v1.json: ${ids.size} actions, ${Object.keys(doc.pages).length} pages, ${Object.keys(doc.stages).length} stages OK`);
