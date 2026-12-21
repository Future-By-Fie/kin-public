# KIN v0.2 — Public Demo & Developer Readiness

_Last reviewed: 5 December 2026_

This page is the public-facing status and handover summary for the KIN proof of concept. It is intentionally concise and evidence-based. It describes the repository as it exists today; it is not a promise that planned capabilities are available.

## Project status at a glance

KIN is a clickable proof of concept for consent-first discovery of possible family origins and migration stories. It is not a production service.

All people, connections, distances and matching examples in the demo are synthetic. The current project does not perform DNA analysis, verify family relationships, collect device location, or provide identity verification.

### Feature status

The labels below describe the current demo implementation, not production readiness.

| Area | Status | What this means today |
|---|---|---|
| Onboarding and navigation | Implemented | The main demo routes and onboarding flow are available. |
| 18+ entry gate | Implemented — prototype safeguard | A user self-confirms that they are 18+. This is not age verification or identity assurance. |
| My Origins | Implemented — local demo | Users can add, edit and remove origin places and stories. Data is stored in this browser only. |
| Origin Map | Implemented — prototype | The map displays user-entered places using a fixed set of approximate coordinates. It does not use device location or geocoding. |
| Migration stories and journey view | Implemented — local demo | Stories and journey order are based on information entered by the user; KIN does not verify their accuracy. |
| KIN Day | Implemented — demo feature | An optional 18th-birthday milestone. It does not grant consent or activate discovery. |
| Radar / discovery | Prototype | The discovery journey uses synthetic demo data; it is not a live people-finding or kinship-matching service. |
| Mutual-consent reveal | Prototype | The other participant's consent is simulated. This is not server-enforced consent. |
| Chat | Prototype | The conversation is part of the demo and is not a production messaging service. |
| Block and report | Prototype | Current actions affect local demo state only; they are not sent to a moderation service. |
| DNA analysis and verified relationships | Planned concept only | No DNA analysis, genetic inference or relationship verification is implemented. |
| Accounts, backend and persistent service | Planned | No production account system, backend persistence or server-side authorization is provided. |
| Production moderation and audit trail | Planned | No operational reporting, moderation workflow or audit service is connected. |
| External platform / partner integrations | Planned research | No Snapchat integration or partner API connection is implemented. |

## Data, privacy and consent boundaries

- Demo profiles, matches, distances and connection examples are synthetic.
- My Origins and migration-story entries are user-provided and stored locally in the browser. They are not verified by KIN.
- The Origin Map uses approximate coordinates from the project's fixed place list. It is not device geolocation or geocoding.
- Loading the map can request third-party map tiles. See the main README for the current map provider and attribution details.
- The 18+ gate is self-attestation only.
- Consent, identity reveal, block and report behavior in the discovery demo must not be interpreted as production security controls.
- No real DNA, health, ancestry-provider or identity-verification data should be entered into this demo.

## External APIs and Snapchat capability boundary

There is currently no Snapchat SDK/API integration in this repository and no live partner integration.

| Capability | Current position |
|---|---|
| KIN demo flows | Run locally with synthetic fixtures and browser-side demo state. |
| External platform connection | Not implemented. |
| Snapchat sign-in, data access or sharing | Not implemented; availability and eligibility would need to be checked against the relevant official platform documentation and approval requirements. |
| Production partner integration | Would require a separately designed integration, authorized credentials/scopes where applicable, privacy review and any required partner/platform approval. |
| DNA or ancestry-provider integration | Not implemented; requires separate scientific, legal, privacy and technical assessment before any real data could be considered. |

Do not describe a platform capability as available merely because an API or partnership might exist. Any future integration must be verified against current official requirements and explicitly implemented.

## Tests and continuous integration

The repository currently includes Vitest unit/component tests covering areas such as routing, the welcome gate, origin data, map data, safety rules, service behavior and story storage.

The GitHub Actions workflow runs:

1. Locked dependency installation with Bun.
2. Third-party license-generator tests.
3. Vitest tests.
4. ESLint.
5. A production build.
6. Third-party license collection.

**End-to-end status:** Playwright is not currently configured in the public repository. The origin journey, 18+ gate and full reset journey therefore do not yet have the Playwright/E2E coverage proposed for v0.2.

A passing unit/component test or CI run must not be presented as proof that the full user journey has been browser-tested.

## Demo visuals

The README currently explains the product and its architecture, but does not yet include a curated set of screenshots or a short walkthrough video. Visual demo material remains a follow-up item.

## Developer handover

For setup instructions, supported runtime versions, commands, architecture and current repository conventions, start with the root [README](../README.md).

The standard local checks are:

```sh
bun install --frozen-lockfile
bun run test
bun run lint
bun run build
```

Use the checked-in `bun.lock` and the Bun version specified by CI. Do not treat a local demo as a production deployment.

## Collaboration status

The public repository is available for review, local evaluation and feedback. As stated in the root README, code contributions and pull requests are not currently being accepted while the proposed contributor agreement and formal contribution process remain under review.

## Scope of this document

This page consolidates public-facing status information. It deliberately excludes private work plans, internal review notes, Copilot conversations, credentials, operational instructions and unpublished product decisions. Update it when implementation or verified test coverage changes.
