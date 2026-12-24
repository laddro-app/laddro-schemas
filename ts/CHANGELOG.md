# Changelog

All notable changes to `@laddro-app/schemas` are documented here.
This package follows [Semantic Versioning](https://semver.org/).

## 0.22.8 — 2026-12-24

### Removed (agent)
- `agent/entry-suggestions.v1.json` and its validator. Oussama rejected the
  separate suggestion copy: the Agent entry rotates each page's existing
  quick-action chips from `actions.v1.json` and runs them with their own
  context (iOS 156de119, Android 9e2d2dc; web never used the file).

## 0.22.7 — 2026-12-24

### Added (agent)
- `agent/entry-suggestions.v1.json`: the Agent entry bar's state-aware
  suggestions (Mira's copy, approved by Oussama 12-24; Nadia's 21 locales).
  Top-level `items` (label, fallback?, prompt or opens, action) defined once;
  `pages` → rows `{ state, items: [ids] | use, note? }` in priority order;
  `states`, `conditions`, `pluralCategories` (CLDR per locale), `newPages`
  (22 page ids the actions registry does not have yet).
- `scripts/validate-agent-entry-suggestions.mjs`: locales, placeholders vs
  English, plural keys, no dashes, ids exist and are all used, `use` cycles.

## 0.22.6 — 2026-12-24

### Added (agent)
- `agent/actions.v1.json` `icons`: the closed list of icon words an action
  may name (briefcase, chart, chat, design, doc, download, folder, list,
  mail, note, palette, pencil, photo, plus, search, send, skip, target,
  text). The validator refuses an action whose icon is not in it.
- Icon `skip` (a jump forward, >>), used by `skip_question` (was `send`,
  which iOS drew as an up arrow). Clients map it: iOS `LDIcon.fastForward`,
  Android `LaddroIcons.Line.FastForward`, web `fast-forward` (concept
  `skip`).
- Question kind `location` (contract 11): a place with suggestions from
  `POST /places/autocomplete` + `POST /places/details`; answer
  `location: { city, country, countryCode, placeId? }` (typed without a
  pick: country and countryCode `""`, no placeId). Fixtures
  `turn.questions-location`, `request.turn.answers-location`;
  `request.turn.answers-kinds` answers its city card as a location;
  `request.fields.json` lists `answerItem.location` and `location`.

## 0.22.5 — 2026-12-24

### Changed (agent)
- `agent/destinations.v1.json` lists `android` on 69 places (was 26): the
  Android app now routes every place of the map (laddro-android
  `AppDestinationRouter`), so `android` is added to each place it opens
  as its own screen: the builder's ten sections, Customize and its eight
  pages, both insights pages, an inbox notification, `agent`, the account
  and name pages, the referral code, job preferences and its title,
  location and workplace pages, the resume site's visibility and content,
  accent, app font and icons, sign-ins, privacy, delete account,
  connections, email import, and help with contact and feedback. Places
  Android still opens only as their parent's screen stay off (Documents
  cover letters filter, board, calendar, saved jobs, reorder sections,
  the cover letter's parts, the builder's Agent, new interview, new
  follow-up, a sign-in provider, data export, the email import sub-pages,
  about): an Android turn gets that parent.

## 0.22.4 — 2026-12-24

### Added (agent)
- `agent/destinations.v1.json` `platforms` may name `android`: the places
  the Android app routes today (26: the tabs, resume / cover letter /
  builder by `documentId`, application detail and prepare, job detail,
  note, `agent.history`, plan, and the settings pages it has). A turn
  with `platform: "android"` gets those as screen pills; every other
  place opens its nearest Android parent. The validator refuses unknown
  or repeated platforms.
- Fixtures `request.turn.android`, `request.workspace.android`,
  `turn.pills-android`, `workspace.pills-android`.

## 0.22.3 — 2026-12-21

### Added (agent)
- `agent/actions.v1.json` `stages`: the empty Agent follows the account's
  stage (GET /overview/cards `stage`). `noResume` (every page): heading
  "Let’s create your first resume", chips Upload my resume, Build it with
  me, Start from a template, and `outOfScope`, the one line the Agent says
  to anything else before the first resume. `inProgress` (the Overview):
  "Let’s finish your resume" with finish / put in order / bullets / ATS.
  `ready`: the page's own chips and title.
- Actions `upload_resume` (destination `resumeFile`: the file picker or
  drop area, then the import), `start_from_template` (`templatePicker`),
  both run by the app (`engine.endpoint` `app`, never a turn;
  `start_from_template` makes a new resume and opens its builder's
  Customize on Templates, icon `palette` like the builder's Customize);
  `build_first_resume` (create-resume in the new resume's builder);
  `organize_resume` (skill `organize-resume`: one card that puts sections,
  entries, skills and dates in order without changing a word).

- The builder's Agent follows where the person is: pages
  `builderResumeEmpty` (no content yet, on any tab: Build it with me,
  Upload my resume), `builderCustomizeTemplates` / `Style` / `Layout`
  (the Customize tabs), `builderSectionEmployment` / `Skills` / `Summary`
  (that section open), each with its own chips and a `pageHeadings` title;
  12 actions for them (fill_resume_with_me, suggest_template,
  templates_with_photo, ats_template, pick_font, suggest_colors,
  modern_look, fit_one_page, add_job, group_skills, suggest_skills,
  rewrite_summary).

- `skip_question` ("Skip this question") and `use_what_i_have` ("Use what
  I have"), skill `create-resume`: the ways out of a first resume's
  question card. On no page: the server sends them as `suggestions` with
  the builder's question set on an empty or unfinished resume (contract
  CONTRACT-Laddro-Agent-Stream.md, section 11.1).

### Removed (agent)
- `pages.overviewInProgress`: replaced by `stages.inProgress` (no app read it).

## 0.22.2 — 2026-12-21

### Added (agent)
- `agent/fixtures/v1/*.json`: the Agent stream contract as fixtures, made
  by the backend's real emitters with the model mocked
  (laddro-backend `agents/__tests__/agent-contract.spec.ts`, rewritten
  with `AGENT_FIXTURES=write`). `turn.*` are `/agent/turn?stream=2`
  streams, `workspace.*` `/agent/workspace/turn?stream=2` streams (one
  event per array item, as one `data:` line carries it); `request.*` are
  bodies the backend accepts (answers of every question kind, the
  `confirmed` decision turn, a `job` sent back, a chip's `actionId`,
  `page`, `noteId`, `platform`); `request.fields.json` lists the fields
  each validator takes (any other is a 400). iOS decodes and encodes them
  with its own models (`LaddroTests/Agent/AgentContractFixtureTests`).
  Ids, timestamps and durations are normalized.

## 0.22.1 — 2026-12-21

### Changed (agent)
- `agent/destinations.v1.json`: `settings.dataExport` is no longer
  `openOnly`. The Agent may request a copy of the person's own data (emailed
  as a zip), only through its confirm card; the page stays a place it can
  open too. The plan, sign-in and account deletion stay open-only.

## 0.22.0 — 2026-12-21

### Added (agent)
- `agent/destinations.v1.json`: the navigation map, every place of the app
  the Agent can open (tabs, pushed pages, sheets, every settings page,
  builder sections and Customize pages, documents, applications, jobs,
  notes, inbox, plan). Each has an `id` (what a screen pill's `open`
  names), a `title` in all 21 locales, `keywords` (en, de) for matching,
  `params` with a `parent` opened when a required one is missing,
  `platforms` and the `web` path, optional `controls` the app can
  spotlight (`focus` = spotlit on arrival) and `openOnly` (the Agent only
  opens it, never acts there). `aliases` keep the first pill ids
  (`myPlan`, `security`, `deleteAccount`). Checked by
  `scripts/validate-agent-destinations.mjs`.

## 0.21.0 — 2026-12-19

### Added (resume, cover letter)
- `Styling.pageSize` and `CoverLetterStyling.pageSize`: `A4 | LETTER`, the
  paper the document is drawn on. Optional; absent means `A4`.

### Added (inbox)
- Job search email import kinds for the inbox and push:
  `tracker.email_import_finished` and `tracker.email_import_partial`
  (`applications`, `interviews`), `tracker.email_import_failed`,
  `tracker.email_interview` and `tracker.email_offer` (`company`, `role`),
  `tracker.email_daily_summary` (`count`). Result rows carry
  `routeParams.runId`; interview and offer rows `applicationId`,
  `applicationShortId` and `itemId` (Undo).
- `tracker.offer_deadline` (`company`, `role`, `respondBy`, `days`): an
  offer's "Respond by" date is 2 days away or today. `routeParams` carry
  `reminderId`, `applicationId`, `applicationShortId`.

## 0.20.0 — 2026-12-17

### Added (inbox)
- Reminder kinds for the inbox and push: `tracker.interview_tomorrow`,
  `tracker.interview_outcome`, `tracker.prepare_unfinished`,
  `tracker.did_you_apply`, `engagement.resume_stale`. Each row names its
  overview reminder in `routeParams.reminderId`.
- `tracker.followup_due` (the overview's "no news") takes optional `role`
  and `weeks`.

## 0.19.0 — 2026-12-14

### Added (plans)
- `@laddro-app/schemas/plans`: the Laddro Plus plan ids, durations,
  per-currency prices (minor units), trial days and highlighted plan,
  generated from `plans/prices.v1.json`. Ships ESM and CommonJS (the backend
  is CommonJS on Node 21), typed for `moduleResolution: node` via
  `typesVersions`.
- `@laddro-app/schemas/json/plans/prices.json`: the source JSON as is (iOS).
- Same constants for Go (`go/plans`) and Kotlin (`com.laddro.schemas.plans`).
- Plan feature lines: `planFeatures` (Free and Plus, final text in 21
  locales, one web icon per line), `getPlanFeatureLines(tier, 'web' | 'email')`,
  `planFeatureText(text, lang)` with English fallback, generated from
  `plans/features.v1.json`; Go `plans.Features` (`line.Text(lang)`), Kotlin
  `Features`, and `@laddro-app/schemas/json/plans/features.json`.

## 0.18.0 — 2026-12-11

### Added (resume)
- `ActivityItem`: optional `organization`, `city`, `url`.
- `CustomSection.items[].fields`: the shared key list every app reads and
  writes (`title`, `organization`, `city`, `url`, `startDate`, `endDate`,
  `currentlyWorking`, `description`), documented on the schema.
- `SkillItem`: optional `group` (skills grouped under a title).

## 0.7.0 — 2026-06-12

### Added (cover-letter)
- `CoverLetterGenerateRequest` — request body for `POST /v1/cover-letter`
  on `laddro-ai-core`. Accepts a possibly-partial `initialContent`
  envelope (every personal + employer field optional), the V1 Resume, the
  raw JD, the locale, and an optional `tone`. ai-core fills empty fields
  from the resume (personal) and the JD (employer) and writes the body.
- `CoverLetterGenerateResponse` — wraps the existing `CoverLetterContent`
  (unchanged) with a `filled` array indicating which fields ai-core
  synthesized vs echoed (so the standalone CL editor can render "AI
  filled this" badges) and a `usage` block for token + model accounting.
- `CoverLetterPersonalDetailsPartial` — same fields as
  `CoverLetterPersonalDetails` but every field optional. Used inside
  `initialContent`.
- `GenerationUsage` — shared usage block (`promptTokens`, `outputTokens`,
  `model`). The first home for this shape; the tailor spec will reuse it
  once `/v1/tailor` reports the same accounting.

### Architectural context
- Companion plan: `obsidian/laddro/plans/cover-letter-ai-core.md`.
- This release adds types only; no consumer is on it yet. PR 2
  (`laddro-ai-core`) implements the endpoint; PR 3 (`laddro-backend`)
  adds the proxy client behind a flag; PR 4 flips the flag and deletes
  the in-Node Claude/OpenAI/Gemini cover-letter fallback chain.

## 0.5.0 — 2026-06-09

### Added (tailor 2.0.0 — BREAKING)
- `Skill.id` (uuid) and `Requirement.id` (uuid) are now required. The
  worker assigns these at extraction time so the frontend and the
  orchestrator can resolve `Suggestion.requirement_ref` to the exact
  Skill or Requirement it addresses. IDs are scoped to a single
  `TailorResponse` (not stable across worker calls).
- Two existing fixtures updated to include IDs.

### Changed
- Repo-level `redocly.yaml` added — silences the rules that don't
  apply to component-only specs (`no-empty-servers`, `no-unused-components`,
  `info-license`, `struct`) so `npm run lint` and CI lint stay green.
- `.github/workflows/verify.yml` openapi-lint job now covers
  `resume.v1.yaml`, `cover-letter.v1.yaml`, AND `tailor.v1.yaml`
  (previously only resume). The `LanguageItem.level` description with
  unquoted commas is fixed; `Resume.guidedFlowStatus` keeps `nullable:
  true` (OpenAPI 3.0 form) because oapi-codegen does not yet support
  the 3.1 union form — see comment in `redocly.yaml`.

## 0.4.0 — 2026-06-09

### Added
- New `tailor` namespace (`tailor/tailor.v1.yaml`, version `1.0.0`) — canonical
  contract for the honest-tailor pipeline (worker `JobDescription`, tailor
  `/v1/tailor` request/response, lazy `/v1/tailor/fill` request/response, and
  shared `Seniority` / `Skill` / `Requirement` / `CompatibilityScore` /
  `Suggestion` types). Consumed by `laddro-ai-nlp`, `laddro-ai-core`,
  `laddro-backend`, and `laddro-web-app`.
- Hard rules baked into the contract: every classification field
  (`Seniority.level`, `Skill.required`, `Requirement.category`) is a
  model output, NEVER a regex/keyword scan. Designed for all 14 locales ×
  all industries from day one.
- Export: `import type { TailorComponents } from '@laddro-app/schemas'`
  or subpath import `import type { components } from '@laddro-app/schemas/tailor'`.

## 0.3.0 — 2026-06-06

### Added
- `PersonalSection.links` — optional array (`maxItems: 5`) of user-supplied
  `{ label, url }` pairs on the Resume schema. Renders as a separate visual
  cluster attached to the contact area (second-line strip on single-column
  templates; sidebar block on sidebar templates). Existing fixed `website`
  and `linkedin` slots are unchanged.

### Schema
- Resume schema bumped to `1.2.0` (additive, non-breaking).

## 0.2.0 — 2026-06-04

- Resume schema `1.1.0`: added `SkillItem.level`, `ProjectItem.url`, and
  richer `Styling` fields (`photo`, `photoSize`, `margin`, `lineHeight`,
  `showProfileImage`, `pageNumbering`). Clarified HTML support in summary
  and item description fields.
- Initial cover-letter schema (`cover-letter.v1.yaml`).
