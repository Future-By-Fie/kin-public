# Third-Party Notices

This inventory identifies third-party code, data, fonts, and services used by this snapshot. It is not a project-wide license for KIN; the two original graphics below have a separate, asset-specific use note. No project-level MIT, Apache, or other open-source license is included. Links below point to the respective license or attribution source; a release package should also carry the complete license texts and notices required by each dependency.

## Application components

| Component | License / terms | Use and required handling |
| --- | --- | --- |
| shadcn/ui component patterns | MIT | UI source patterns are included in `src/components/ui`. Retain the upstream MIT copyright and permission notice when redistributing substantial portions. [Upstream license](https://github.com/shadcn-ui/ui/blob/main/LICENSE.md). |
| Radix UI | MIT | Used by the UI component layer. The locked packages include the WorkOS MIT notice; preserve it in distributed copies. [Radix UI](https://github.com/radix-ui/primitives). |
| Lucide React | ISC; includes portions from Feather under MIT | Icons are used throughout the interface. Preserve the Lucide ISC notice and its Feather attribution (Cole Bemis, 2013-2026). [License](https://github.com/lucide-icons/lucide/blob/main/LICENSE). |
| MapLibre GL JS | BSD-3-Clause | Map rendering library. Preserve the MapLibre copyright, conditions, and disclaimer in source/binary distributions. [License](https://github.com/maplibre/maplibre-gl-js/blob/main/LICENSE.txt). |
| DM Sans and Space Grotesk | SIL Open Font License 1.1 | Loaded from Google Fonts; font files are not vendored in this snapshot. If font files are copied or redistributed, include their OFL and copyright notices. [DM Sans](https://github.com/google/fonts/tree/main/ofl/dmsans), [Space Grotesk](https://github.com/google/fonts/tree/main/ofl/spacegrotesk). |
| OpenFreeMap / OpenMapTiles | Service and tile-data terms | The origin map uses OpenFreeMap dark vector tiles. Keep the existing visible attribution to OpenFreeMap, OpenMapTiles, and OpenStreetMap; do not remove or obscure it. [OpenFreeMap guidance](https://openfreemap.org/quick_start/). |
| OpenStreetMap data | Open Database License (ODbL) 1.0 | Preserve attribution to OpenStreetMap contributors and the existing link to the OSM copyright page. [Copyright and license](https://www.openstreetmap.org/copyright). |

## Other notable locked dependencies

The direct dependency metadata includes Apache-2.0 packages (`class-variance-authority` and TypeScript). The lockfile also includes MPL-2.0 `lightningcss` packages and CC-BY-4.0 `caniuse-lite` data, along with MIT, BSD, ISC, 0BSD, Python-2.0, Unlicense, and dual-license packages. `lightningcss` and TypeScript are build/development tools; these are not expected to be application runtime features. Keep each package's own license and notices with any redistributed package or source it covers. The exact transitive dependency graph is recorded in `bun.lock` and may change when dependencies are updated.

The audited lockfile contained declared license metadata for all 566 package entries: 472 MIT, 19 Apache-2.0, 12 BSD-2-Clause, 11 BSD-3-Clause, 34 ISC, 12 MPL-2.0, one CC-BY-4.0, and five one-off/combined declarations (0BSD, Python-2.0, Unlicense, MIT OR Apache-2.0, and MIT AND ISC). This is a package-metadata inventory, not a substitute for checking each package's shipped license file when preparing a release.

## Original KIN assets

These two original designs were created for KIN on 2026-12-03 by GitHub Copilot at Future-By-Fie's request. Their vector paths and shapes were authored from scratch for this project; no third-party artwork or source image was knowingly incorporated.

- `src/assets/maja.svg` is an original KIN illustration of Maja, a fictional profile created for demonstration purposes.
- `public/favicon.ico` is a KIN connection mark, delivered as a transparent multi-resolution icon (16, 32, and 48 pixels).

**Project-specific use:** Future-By-Fie may use, modify, and distribute these assets as part of KIN, including the planned public snapshot. This permission is limited to these two assets and does not license other KIN code or artwork. This provenance note does not claim exclusivity or settle jurisdiction-specific copyright treatment of AI-assisted output.

## Distribution reminder

Keep the third-party attributions above in the application, and include the full third-party license texts/notices required by the listed licenses in any source or binary distribution. This file is an inventory and summary; it does not replace those complete texts or provide a project-wide license for KIN.