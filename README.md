# KIN – A new way to discover family origins and migration stories.

KIN is an **Open Collaboration Project** by Future-by-Fie. We welcome curious
people who want to explore the project, discuss its direction, test the prototype,
and share feedback. This repository is not recruiting paid developers or
contractors. Product direction, roadmap, and commercial decisions remain with
Future-by-Fie.

The proposed [KIN Source Review & Collaboration License](LICENSE) and
[Contributor License Agreement](CONTRIBUTOR-LICENSE-AGREEMENT.md) are drafts for
review and are not yet approved or in effect.

KIN is a **clickable proof of concept**, not a production app. It demonstrates a
consent-first way to discover *possible* family connections nearby, where identities
stay hidden until both sides opt in.

**Everything is synthetic.** There is no real DNA analysis, no real relatives, no
device location, no identity verification, no secure matching, no accounts and no
backend. "Lund, Sweden", distances and "connection confidence" are fictional values.

For a concise, evidence-based overview of implemented demo features, limitations,
API boundaries and developer handover, see
[**KIN v0.2 — Public Demo & Developer Readiness**](docs/DEVELOPER-READINESS.md).

## Run locally

Install Node.js 22 or newer and Bun 1.4.5, then run:

```sh
bun install --frozen-lockfile
bun run dev     # local dev server
bun run lint    # ESLint + Prettier
bun run test    # Vitest (unit + component tests)
bun run build   # production build
```

The checked-in `bun.lock` is the dependency lockfile; use Bun for installs so the
dependency graph stays reproducible. CI pins Bun 1.4.5 and runs the same
commands on Node.js 22.

## Architecture

- **TanStack Start + React 19**, file routes in `src/routes` (one route per screen,
  each with `noindex` metadata).
- **`src/lib/kin/service.ts`** — typed, in-memory demo adapter. All fixtures
  (`mock-data.ts`), matching, consent, messages and block/report state live here so a
  real API can replace it without touching screens. State lives in the browser tab
  only and resets on reload.
- **`src/lib/kin/discovery.ts`** — pure rules for when discovery/reveal is allowed.
- **`src/components/kin/demo-context.tsx`** — session-only preferences (discovery on/off,
  consent) in React context.

## Implemented

- Onboarding → enable (simulated location, no permission requested) → radar → match
  detail → mutual-consent reveal (other side's consent is simulated) → chat.
- Identity-returning methods require both consents; discovery methods never return
  names. Hidden identities are simply not rendered — no blur is used, and nothing in
  the UI should be read as protecting underlying data.
- "Stop discovery" on the radar; privacy and settings toggles; demo reset.
- Block and Report in chat are **local UI state only** — not enforced or sent anywhere.
- Message input is trimmed and length-limited; ids are validated; no raw HTML rendering;
  no secrets in client code.

## Limitations

No persistence, auth, server-side consent enforcement, moderation, real location or
real kinship inference. Consent from the other person is faked with a timer.

## Next steps

1. Define a server API matching `service.ts` and enforce consent/blocks server-side.
2. Add accounts, abuse reporting with a real moderation path, and audit logging.
3. Privacy/legal review (GDPR, special-category data) before any real ancestry or
   location data is considered.
4. End-to-end tests (Playwright) for the full journey.

## Current prototype scope
- **18+ gate:** `/welcome` asks for a simple "I am 18 or older" self-confirmation (no birth date). It is saved in this browser only and is not age verification. Every page except landing, welcome, privacy and how-it-works redirects there until confirmed.
- **My Origins (`/origins`)** is the home screen: add, edit and remove places with a short story, labelled "You added this" or "Documented (not verified by KIN)". Stored in `localStorage` (`kin.origins.v1`) only; nothing is verified or shared.
- **KIN Day (`/kin-day`):** optional 18th-birthday milestone. It grants no consent and does not turn on Radar.

## Origins map
- `/origins` opens on an interactive MapLibre GL JS map using OpenFreeMap's dark OpenStreetMap-based vector style. Country borders, place labels, pan and zoom come from that public style; OpenStreetMap attribution remains visible. Opening the map makes third-party tile requests, but KIN has no map API key, account or backend proxy.
- Yellow points come only from places you entered, matched exactly against the fixed approximate coordinates in `src/lib/kin/places.ts`. Teal points come from your existing migration stories. This is not geocoding or device location. Unknown places are listed under "Not on the map" and never guessed.
- "Show as a journey" links places in order of the era you typed. It is labelled "Your order, not verified". Story lines follow only the steps you entered and do not verify a route.
- If tiles or WebGL fail, KIN shows a retryable textual fallback; saved origins and stories remain available.
- Settings → Reset demo clears demo connections, saved origins, the 18+ confirmation and the KIN Day dismissal, then returns to `/welcome`.

## Public review and feedback

KIN is publicly visible so developers, designers and interested people can explore
the project, review its architecture, test the prototype and share feedback.

**At this stage, we welcome feedback and discussion, but we are not accepting or
merging code contributions.**

The Contributor License Agreement (CLA) is still under review. A formal contribution
process will be announced once the agreement has been approved and activated.

Please use **GitHub Discussions** for general questions, ideas and feedback. Use
**GitHub Issues** to report concrete bugs and technical problems. Do not submit
code contributions or pull requests until the formal contribution process is
announced after the CLA has been approved and activated.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, checks, and the project's
privacy and synthetic-data boundaries. These instructions are provided for review
and local evaluation only. **Code contributions and pull requests are not being
accepted** until the CLA is approved, activated, and a formal contribution process
has been announced.

## Licensing

The proposed [KIN Source Review & Collaboration License](LICENSE) and
[Contributor License Agreement](CONTRIBUTOR-LICENSE-AGREEMENT.md) are drafts
pending owner review. Third-party components retain their own licenses; see
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) and `THIRD-PARTY-LICENSES/`.
Do not assume that a third-party license applies to the KIN project as a whole.
