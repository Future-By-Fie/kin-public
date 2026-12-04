# Contributing

KIN is a synthetic prototype. Before starting substantial work, open an issue
or discussion to confirm the proposed change fits the project and its
contribution terms. This guide is not a project license or a contribution
agreement.

## Set up

Use Node.js 22 or newer and Bun 1.4.5. From the repository root:

```sh
bun install --frozen-lockfile
bun run dev
```

Before submitting a change, run:

```sh
node --test scripts/collect-third-party-licenses.test.mjs
bun run test
bun run lint
bun run build
```

The GitHub Actions workflow runs these checks on pull requests and pushes to
`main`, then uploads the generated third-party license bundle. Lint currently
reports warnings; do not hide or silence them as part of an unrelated change.

## Project boundaries

- Keep all fictional fixtures and matching behind the typed service adapter in
  `src/lib/kin`; screens should not become coupled to demo data.
- Keep demo data synthetic. Do not add real names, family records, contact
  details, or other personal data.
- Do not add accounts, a persistent backend, location collection, device
  geolocation, or geocoding as part of this prototype.
- Anonymous match methods must not return profile identities. Any method that
  returns identities must require consent from both parties.
- Keep origin places user-controlled and approximate, with provenance for each
  item. DNA-related claims must remain estimates and require separate,
  withdrawable consent.
- Preserve visible OpenStreetMap attribution and keep MapLibre in its lazy,
  client-only boundary.

## Third-party licenses

CI attaches a `third-party-license-bundle` artifact containing
`THIRD-PARTY-NOTICES.md`, checked-in third-party license texts, and the complete
installed direct/transitive dependency inventory. Review its manual-review
section for missing metadata, unrecognized or compound expressions, and
packages without a discovered license/notice file before redistributing a
build. The artifact is an inventory, not a license for KIN itself.

## Project license

There is currently no project-wide license. Do not assume KIN's source or
original assets may be reused, and do not describe the repository as
open-source. Third-party components remain subject to their own terms; see
`THIRD-PARTY-NOTICES.md`.
