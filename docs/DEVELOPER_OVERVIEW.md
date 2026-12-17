# KIN — Developer Overview

**Product principle:** Discovery before identity  
**Project:** Future-by-Fie independent innovation concept  
**Repository:** `Future-By-Fie/kin-public`  
**Status:** Clickable prototype / proof of concept

## 1. The opportunity

KIN explores a different starting point for social discovery: shared origins and migration stories before personal identity.

Instead of asking people to reveal who they are immediately, KIN begins with places, memories and stories. A person can build a picture of their own origins, explore the idea of shared connections, and decide whether to connect. The guiding principle is:

> **Discovery before identity.**

The longer-term concept combines three layers:

- **My Origins** — places, memories and personal context.
- **Migration Stories** — journeys recorded in the user's own words and chosen order.
- **Connect** — optional discovery built around privacy and mutual choice.

DNA is an optional future direction, not a current product capability. KIN should also remain useful without a DNA provider or DNA data.

## 2. What the prototype demonstrates today

The current repository contains a working, browser-based prototype with selected end-to-end product flows:

- A landing page introducing the KIN concept.
- An 18+ self-attestation entry step. This is not age or identity verification.
- **My Origins:** add, edit and remove places, regions, eras, short stories and provenance.
- **Migration Stories:** create, edit and remove stories with ordered journey steps and source labels.
- **Origin Map:** a MapLibre map that plots only places found in a fixed, known-place catalogue.
- **Radar / discovery:** fictional profiles and synthetic shared-origin signals.
- **Consent, reveal and chat:** simulated interaction flows using synthetic data.
- Privacy and product-explanation screens, including a preview of possible future DNA use.

The prototype deliberately distinguishes between information a user enters, information they say is documented, and anything KIN could verify. KIN currently verifies none of it.

## 3. What is not built

This is not a production social network or genealogy service. The current version does **not** provide:

- DNA testing, DNA analysis, genetic matching or ancestry verification.
- Verified relatives, identity verification or verified migration history.
- Real people, live matching or real nearby discovery.
- Device geolocation, background proximity or location tracking.
- Production accounts, authentication, backend APIs or a database.
- Cross-device synchronization or cloud storage for Origins and Stories.
- Enforceable server-side consent, moderation, blocking or reporting.
- Production messaging or notifications.

Demo discovery, connection requests, acceptance, reveal and chat are simulated. Their state is held in memory and resets when the app session is reloaded. Blocking and reporting in the demo are not enforced by a server.

## 4. Current technical foundation

The default branch uses:

- React 19 and TypeScript
- TanStack Start and TanStack Router
- Vite
- Tailwind CSS
- MapLibre GL JS
- Vitest and Testing Library
- ESLint and Prettier
- Bun 1.4.5 in CI; Node.js 22

Key implementation areas:

| Area | Location | Responsibility |
| --- | --- | --- |
| Routes | `src/routes/` | Page flows and route composition |
| KIN UI | `src/components/kin/` | Shared product components |
| Shared types | `src/lib/kin/types.ts` | Demo users, matches, consent and messages |
| Origins store | `src/lib/kin/origins-store.ts` | Validation and browser-local Origins data |
| Stories store | `src/lib/kin/stories-store.ts` | Validation and browser-local migration stories |
| Places | `src/lib/kin/places.ts` | Fixed catalogue and approximate coordinates |
| Map data | `src/lib/kin/map-data.ts` | Converts saved data into map features |
| Demo service | `src/lib/kin/service.ts` | Synthetic discovery, connection and chat behavior |
| CI | `.github/workflows/ci.yml` | Tests, lint, build and third-party license bundle |

### Local data boundaries

- Origins are stored in browser `localStorage` under `kin.origins.v1`.
- Stories are stored under `kin.stories.v1`.
- The KIN Day dismissal flag is stored separately under `kin.kinday.dismissed`.
- The 18+ self-attestation has its own local key.
- Demo connection, reveal, chat, block and report state is held in memory.

The Origins and Stories stores are intentionally small and replaceable. Their validation rules, data shapes, identifiers, provenance values and existing storage keys must be preserved when introducing a future data-access layer.

### Map behavior and external services

MapLibre is loaded behind a client-only, lazy-loaded map component. Coordinates come from a fixed list of known places. Matching is exact and case-insensitive; unknown place names remain unmapped. KIN does not geocode or guess coordinates.

The map requests public map style and tile resources from OpenFreeMap / OpenMapTiles and uses OpenStreetMap data. A map provider can receive ordinary request metadata and the approximate area represented by requested tiles. The app does not access device location. Keep visible attribution in any map changes.

## 5. The next engineering milestone: M1

The existing `DEVELOPMENT-HANDOFF.md` defines the next milestone: **Origins and Stories data access boundary**.

The goal is to introduce a typed, Promise-based `KinApi` interface and keep the first adapter local-only. This is architectural preparation for a possible future backend; it is not a backend implementation.

Planned additions:

- `src/lib/kin/api/contracts.ts`
- `src/lib/kin/api/kin-api.ts`
- `src/lib/kin/api/local-adapter.ts`
- `src/components/kin/kin-api-context.tsx`
- Focused adapter parity tests

Planned integration points:

- `src/routes/origins.tsx`
- `src/routes/__root.tsx`

The KIN Day dismissal flag must remain outside the API boundary. Do not combine M1 with broad UI changes, map rewrites, demo-flow refactors, dependency upgrades or a backend implementation.

## 6. Suggested development sequence

1. **Complete M1 safely.** Introduce the API contract and local adapter while preserving existing records and behavior.
2. **Prove parity.** Test create, read, update and delete behavior, validation, provenance, ordering, corrupt-record handling and existing storage keys.
3. **Protect server rendering.** Ensure browser storage is never accessed during module initialization or server rendering.
4. **Keep the demo isolated.** Preserve synthetic fixtures and ensure screens do not become coupled to demo data.
5. **Define the production boundary.** Only after M1 is reviewed should the team evaluate authentication, backend persistence, consent enforcement, privacy architecture and data governance.
6. **Validate with real users and specialists.** Test the value proposition before committing to sensitive data integrations or a production social platform.

## 7. Collaboration opportunities

KIN could benefit from contributors with experience in:

- React, TypeScript and TanStack application architecture.
- Privacy-by-design and secure identity systems.
- Data modeling, API design and backend architecture.
- Mapping, geospatial interfaces and accessible data visualization.
- Product design and user research.
- Data protection, genetic-data governance and relevant legal expertise.

The immediate opportunity is not to build every future feature. It is to strengthen the existing prototype without weakening its privacy principles or overstating what it can do.

## 8. Working principles

- Small, reviewable commits and isolated pull requests.
- Keep `main` stable and green.
- Do not add real personal, family, genetic or contact data to demo fixtures.
- Never infer family relationships or genetic proximity.
- Never present user-entered or documented content as verified by KIN.
- Preserve user-entered migration step order and provenance.
- Do not add location collection, geocoding or background proximity without a separate product and privacy decision.
- Stop and document any change that could affect saved user data or privacy semantics.

## 9. Project status, rights and third-party software

KIN is an independent concept by Future-by-Fie. This repository is available for evaluation, but it is **not currently offered under an effective project-wide open-source license**.

The repository's `LICENSE` file is explicitly marked **DRAFT — NOT APPROVED OR IN EFFECT**. It must not be treated as an active license or as permission to reuse KIN source materials. The contribution guide and third-party notices also explain that third-party software remains subject to its own terms. Review those documents before contributing, forking beyond evaluation, or distributing a build.

This overview is a technical introduction, not a legal agreement. Any future collaboration, contribution, ownership or licensing terms must be approved separately and documented in writing.

## 10. Repository guide

- [README](../README.md) — setup, stack and prototype boundaries.
- [Development handoff](../DEVELOPMENT-HANDOFF.md) — M1 scope and acceptance criteria.
- [Contributing guide](../CONTRIBUTING.md) — development workflow and project boundaries.
- [Third-party notices](../THIRD-PARTY-NOTICES.md) — dependency, map and service notices.
- [Draft license](../LICENSE) — draft only; not approved or in effect.

---

**KIN · Discovery before identity.**  
A Future-by-Fie concept and prototype.
