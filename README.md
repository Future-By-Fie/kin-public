# KIN — Discovery before identity

KIN is a privacy-first product concept exploring how people might discover shared
origins and migration stories before revealing personal identity.

**KIN is a prototype, not a production service.** The current repository demonstrates
selected product flows using synthetic/demo data and browser-local storage. It does
not perform real DNA analysis, verify relatives or ancestry, authenticate users,
provide a production backend, or use live device location.

> **Licensing status: no license is currently in effect for KIN.**
> The file [LICENSE-DRAFT.md](LICENSE-DRAFT.md) is a proposal for review only. It
> has not been approved or adopted and grants no permissions. Public repository
> visibility is not a license to reuse, modify, distribute or commercially exploit
> KIN materials. Any permission beyond ordinary viewing must be agreed in writing
> with the applicable rights holder. Third-party components remain subject to
> their own licenses and terms.

## What the prototype demonstrates

- A guided introduction and self-confirmed 18+ entry gate.
- My Origins: users can add, edit and remove places and personal context.
- Migration Stories: users can record ordered journey steps in their own words.
- An interactive origins map using MapLibre and a public OpenFreeMap style.
- Demo discovery, consent, reveal and chat flows using synthetic data.
- Privacy-oriented product language: discovery before identity; no inferred kinship.

The prototype must never be represented as verifying ancestry, family relationships,
identity, location or historical migration routes. Place matching on the map is
based on a fixed list of known places; unknown places are not guessed.

## Current technical stack

- React 19 and TypeScript
- TanStack Start and TanStack Router
- Vite
- Tailwind CSS
- MapLibre GL JS
- Vitest and Testing Library
- ESLint and Prettier
- Bun lockfile and Bun-based CI

The exact dependency versions are maintained in `package.json` and `bun.lock`.
The GitHub Actions workflow is defined in `.github/workflows/ci.yml`.

## Run locally

Requirements: Node.js 22 and Bun 1.4.5 (matching CI).

```sh
bun install --frozen-lockfile
bun run dev
```

Useful checks:

```sh
bun run test
bun run lint
bun run build
```

## Important implementation boundaries

- My Origins and Migration Stories are stored in browser `localStorage`
  (`kin.origins.v1` and `kin.stories.v1`).
- These records are user-entered and are not verified by KIN.
- Demo discovery, matches, consent and chat are simulated; do not treat them as
  real people, real matching or enforceable consent.
- Map coordinates are approximate entries from the project's fixed place list.
  KIN does not geocode unknown place names or access device location.
- Some demo/session state is in memory and may reset on reload.
- No production authentication, API, database, moderation service or server-side
  privacy enforcement is present.

## Development roadmap

The next engineering milestone is **M1 — Origins and Stories data access boundary**.
The aim is to isolate the current local-storage implementation behind a typed,
Promise-based API so a future backend can replace the adapter without rewriting
the screen components.

M1 is planned but is not yet implemented on the default branch. See
[DEVELOPMENT-HANDOFF.md](DEVELOPMENT-HANDOFF.md) for scope, architecture notes,
acceptance criteria and developer guidance.

## Developer handoff

This repository is intended to make the concept and prototype understandable to
developers who may evaluate or continue the work. Start with
[DEVELOPMENT-HANDOFF.md](DEVELOPMENT-HANDOFF.md), then inspect the route and
store files referenced there.

Before implementing production features, review privacy, security, legal and
data-protection implications. Real genetic, ancestry or location data would require
a separate product, technical and legal assessment.

## Feedback and collaboration

At this stage, feedback, questions and technical discussion are welcome. Please
check the repository's contribution and licensing documents before proposing code
contributions. No license or collaboration permission is currently in effect;
any proposed agreement must be separately approved and adopted in writing.

## Project

KIN is an independent concept by Future-by-Fie.
