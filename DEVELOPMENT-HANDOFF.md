# KIN — Developer handoff

**Status:** clickable prototype / proof of concept  
**Product principle:** Discovery before identity  
**Repository:** `Future-By-Fie/kin-public`  
**Default branch:** `main`

## 1. What KIN is

KIN explores a privacy-first discovery layer for people who may share origins or
migration stories. The intended product principle is to let people explore a
possible connection before deciding whether to reveal identity.

The current app is a prototype. Demo profiles, discovery signals, matches, consent
and conversations are synthetic or simulated. There is no real DNA analysis,
verified kinship, identity verification, live device location, production account
system, backend or enforceable server-side consent.

Do not describe a demo match as a verified relative or a genetic result.

## 2. Current implementation map

| Area              | Location                                 | Current role                                           |
| ----------------- | ---------------------------------------- | ------------------------------------------------------ |
| App routes        | `src/routes/`                            | Screen-level flows and route composition               |
| Shared components | `src/components/kin/`                    | KIN-specific UI components                             |
| Shared types      | `src/lib/kin/types.ts`                   | Demo user, match, consent and message types            |
| Origins store     | `src/lib/kin/origins-store.ts`           | Validates and persists user-entered origins            |
| Stories store     | `src/lib/kin/stories-store.ts`           | Validates and persists migration stories               |
| M1 API contracts  | `src/lib/kin/api/contracts.ts`           | Shared typed Origins/Stories data contracts            |
| M1 API boundary   | `src/lib/kin/api/kin-api.ts`             | Promise-based API interface injected into the UI       |
| Local API adapter | `src/lib/kin/api/local-adapter.ts`       | Local-only adapter around the existing stores          |
| API provider      | `src/components/kin/kin-api-context.tsx` | Root provider and hook for screen components           |
| Place catalogue   | `src/lib/kin/places.ts`                  | Fixed known-place list and approximate map coordinates |
| Map data          | `src/lib/kin/map-data.ts`                | Transforms saved origins/stories into map features     |
| CI                | `.github/workflows/ci.yml`               | Tests, lint, production build and license bundle       |

### Browser persistence

- Origins key: `kin.origins.v1`
- Stories key: `kin.stories.v1`
- Origins and stories are browser-local and are not synced to a server.
- Preserve existing records and key names during M1.
- The KIN Day dismissal flag is separate from the Origins/Stories data boundary
  and must remain outside the proposed `KinApi`.

### Privacy and product constraints

1. Never infer family relationships or genetic proximity.
2. Never present self-reported or documented user content as verified by KIN.
3. Do not guess coordinates for unknown place names.
4. Preserve user-entered migration step order.
5. Keep identity hidden in the discovery concept until mutual consent; the current
   prototype's consent/reveal flow is simulated and is not security enforcement.
6. Keep the 18+ entry gate behavior unchanged in this milestone.

## 3. M1 — Origins and Stories data access boundary

**Status: implemented on the isolated M1 branch.**

### Goal

The UI depends on a small typed, Promise-based `KinApi` interface instead of
calling the Origins and Stories local stores directly. The first implementation
is a local adapter around the existing browser storage.

The implementation keeps the UI dependent on `KinApi`, not on browser storage.
`KinApiProvider` supplies `createLocalKinApi()` at the application root. The local
adapter reads `window.localStorage` only when an API method is called, so SSR does
not initialize or touch browser storage. The KIN Day dismissal key remains a direct,
separate route concern.

Future backend replacement: implement `KinApi` with HTTP/RPC operations and inject
that implementation through `KinApiProvider`. The screen contracts and Origins/Stories
component behavior should remain unchanged; a backend adapter must preserve the
current validation and privacy semantics or introduce them deliberately in a later
milestone.

### Implementation

**New**

- `src/lib/kin/api/contracts.ts` — shared data contracts for Origins and Stories.
- `src/lib/kin/api/kin-api.ts` — Promise-based `KinApi` interface.
- `src/lib/kin/api/local-adapter.ts` — adapter wrapping the current store functions.
- `src/components/kin/kin-api-context.tsx` — provider and hook for the API.
- `src/components/kin/kin-api-error.tsx` — shared route-level error notice.
- `src/components/kin/kin-api-error-message.ts` — operation-specific error text.
- `src/lib/kin/api/local-adapter.test.ts` — adapter parity and behavior tests.
- `src/components/kin/kin-api-context.test.tsx` — provider injection tests.
- `src/components/kin/kin-api-error.test.tsx` — route feedback tests.

**Edit**

- `src/routes/origins.tsx` — use the API hook rather than directly accessing
  local-storage store functions.
- `src/routes/__root.tsx` — provide the API context at the application root.

**Keep separate**

- The KIN Day dismissal key/helper remains outside `KinApi`.

### Contract coverage

The contracts should preserve the existing public data shapes and source unions:

- `OriginEntry`, `OriginInput`, `EntryProvenance`
- `Story`, `StoryStep`, `StoryInput`, `StorySource`

The API should cover only the current Origins and Stories operations:

- Origins: list, create, update and remove.
- Stories: list, save and remove.

Use the current store implementations as the behavioral source of truth. Do not
silently change validation, limits, ID formats, timestamps, corrupt-record handling,
storage keys, provenance/source values or story step ordering.

### Implementation safeguards

- Keep the local adapter browser-only; do not read `localStorage` during server
  rendering or module initialization.
- Preserve the existing local-storage keys exactly.
- Preserve existing records without migration or data loss.
- Keep the KIN Day dismissal state separate.
- Do not refactor the map, place catalogue, demo discovery, Reveal, Chat, age gate
  or unrelated routes as part of M1.
- Avoid broad cleanup or dependency changes.
- Add focused tests for parity with current store behavior.
- Run focused tests, the full test suite, lint and production build before proposing a merge.

### Acceptance criteria

M1 is complete when:

1. Origins and Stories screens use the injected API boundary.
2. The local adapter persists to the existing keys and returns the same shapes.
3. Existing validation and ordering behavior is unchanged.
4. Existing saved local data remains readable and editable.
5. SSR does not access browser storage.
6. Focused adapter tests and the existing full test suite pass.
7. Changed-file lint and production build pass.
8. The change is reviewed before it is merged to `main`.

## 4. Suggested local workflow

Use the repository's pinned toolchain:

```sh
bun install --frozen-lockfile
bun run test
bun run lint
bun run build
```

For focused work, run the relevant Vitest test file first, then the full suite.
Do not update dependencies or regenerate the lockfile unless the task requires it.

## 5. What is deliberately out of scope

- Real DNA testing, genetic matching or ancestry verification.
- Real accounts, authentication or backend/database integration.
- Real-time location or background proximity.
- Production consent enforcement, moderation or messaging.
- Geocoding or fuzzy place matching.
- Rewriting the map or changing the product design.
- Reworking Reveal, Chat or other simulated demo flows.

These require separate product and technical decisions.

## 6. Handoff principle

Prefer small, reviewable commits and isolated pull requests. Keep `main` green.
If a change risks altering saved user data or privacy semantics, stop and document
the decision before implementing it.
