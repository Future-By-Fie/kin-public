import { createHash, randomUUID } from "node:crypto";
import {
  copyFile,
  lstat,
  mkdir,
  readFile,
  readdir,
  realpath,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const MARKER_NAME = ".kin-third-party-license-bundle";
const MARKER_CONTENT = "KIN third-party license bundle v1\n";
const LICENSE_FILE_PATTERN =
  /^(?:licen[cs]es?|copying|notices?|copyrights?|patents?)(?:[-_.].*)?$/i;
const SPDX_LICENSE_IDS = new Set([
  "0BSD",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "BlueOak-1.0.0",
  "CC-BY-4.0",
  "ISC",
  "MIT",
  "MPL-2.0",
  "Python-2.0",
  "Unlicense",
]);
const SPDX_EXCEPTION_IDS = new Set([
  "Autoconf-exception-3.0",
  "Classpath-exception-2.0",
  "GCC-exception-3.1",
  "LLVM-exception",
]);
const VERIFIED_EXTERNAL_LICENSES = new Map([
  ["@napi-rs/wasm-runtime@1.2.0", ["napi-rs-wasm-runtime-1.2.0/LICENSE"]],
  [
    "@oxc-parser/binding-win32-x64-msvc@0.120.0",
    ["oxc-parser-binding-win32-x64-msvc-0.120.0/LICENSE"],
  ],
  ["@pkgr/core@0.3.6", ["pkgr-core-0.3.6/LICENSE"]],
  ["@rolldown/binding-wasm32-wasi@1.2.1", ["rolldown-bindings-1.2.1/LICENSE"]],
  ["@rolldown/binding-win32-x64-msvc@1.2.1", ["rolldown-bindings-1.2.1/LICENSE"]],
  ["agent-base@6.0.2", ["agent-base-6.0.2/LICENSE"]],
  ["embla-carousel-react@8.6.0", ["embla-carousel-8.6.0/LICENSE"]],
  ["embla-carousel-reactive-utils@8.6.0", ["embla-carousel-8.6.0/LICENSE"]],
  ["embla-carousel@8.6.0", ["embla-carousel-8.6.0/LICENSE"]],
  ["http-proxy-agent@5.0.0", ["http-proxy-agent-5.0.0/LICENSE"]],
  ["https-proxy-agent@5.0.1", ["https-proxy-agent-5.0.1/LICENSE"]],
  ["imurmurhash@0.1.4", ["imurmurhash-0.1.4/LICENSE"]],
  ["input-otp@1.4.2", ["input-otp-1.4.2/LICENSE"]],
  ["murmurhash-js@1.0.0", ["murmurhash-js-1.0.0/LICENSE"]],
  ["natural-compare@1.4.0", ["natural-compare-1.4.0/LICENSE"]],
  ["saxes@6.0.0", ["saxes-6.0.0/LICENSE"]],
  [
    "victory-vendor@36.9.2",
    [
      "victory-vendor-36.9.2/LICENSE.txt",
      "victory-vendor-36.9.2/lib-vendor/d3-array/LICENSE",
      "victory-vendor-36.9.2/lib-vendor/d3-color/LICENSE",
      "victory-vendor-36.9.2/lib-vendor/d3-ease/LICENSE",
      "victory-vendor-36.9.2/lib-vendor/d3-format/LICENSE",
      "victory-vendor-36.9.2/lib-vendor/d3-interpolate/LICENSE",
      "victory-vendor-36.9.2/lib-vendor/d3-path/LICENSE",
      "victory-vendor-36.9.2/lib-vendor/d3-scale/LICENSE",
      "victory-vendor-36.9.2/lib-vendor/d3-shape/LICENSE",
      "victory-vendor-36.9.2/lib-vendor/d3-time/LICENSE",
      "victory-vendor-36.9.2/lib-vendor/d3-time-format/LICENSE",
      "victory-vendor-36.9.2/lib-vendor/d3-timer/LICENSE",
      "victory-vendor-36.9.2/lib-vendor/d3-voronoi/LICENSE",
      "victory-vendor-36.9.2/lib-vendor/internmap/LICENSE",
    ],
  ],
  [
    "@maplibre/mlt@1.4.0",
    [
      "maplibre-mlt-1.4.0/LICENSE.txt",
      "maplibre-mlt-1.4.0/LICENSE-MIT",
      "maplibre-mlt-1.4.0/LICENSE-APACHE",
    ],
  ],
]);

function isWithin(parent, candidate) {
  const relative = path.relative(parent, candidate);
  return (
    relative === "" ||
    (relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative))
  );
}

function assertWithin(parent, candidate, description) {
  if (!isWithin(parent, candidate)) {
    throw new Error(`${description} resolves outside the allowed directory.`);
  }
}

function safeSegment(value) {
  const safeName = value.replace(/[^A-Za-z0-9._-]+/g, "_");
  const suffix = createHash("sha256").update(value).digest("hex").slice(0, 10);
  return `${safeName}-${suffix}`;
}

function parseSpdxExpression(expression) {
  const tokens = [];
  let offset = 0;

  while (offset < expression.length) {
    if (/\s/.test(expression[offset])) {
      offset += 1;
      continue;
    }
    if (expression[offset] === "(" || expression[offset] === ")") {
      tokens.push(expression[offset]);
      offset += 1;
      continue;
    }

    const match = /^[A-Za-z0-9][A-Za-z0-9.+-]*/.exec(expression.slice(offset));
    if (!match) return null;
    tokens.push(match[0]);
    offset += match[0].length;
  }

  let cursor = 0;
  const licenseIds = [];
  const exceptionIds = [];
  const operators = [];
  const isIdentifier = (token) =>
    typeof token === "string" &&
    token !== "(" &&
    token !== ")" &&
    token !== "AND" &&
    token !== "OR" &&
    token !== "WITH";

  function parsePrimary() {
    if (tokens[cursor] === "(") {
      cursor += 1;
      if (!parseOr() || tokens[cursor] !== ")") return false;
      cursor += 1;
      return true;
    }

    const licenseId = tokens[cursor];
    if (!isIdentifier(licenseId)) return false;
    licenseIds.push(licenseId);
    cursor += 1;

    if (tokens[cursor] === "WITH") {
      operators.push("WITH");
      cursor += 1;
      const exceptionId = tokens[cursor];
      if (!isIdentifier(exceptionId)) return false;
      exceptionIds.push(exceptionId);
      cursor += 1;
    }
    return true;
  }

  function parseAnd() {
    if (!parsePrimary()) return false;
    while (tokens[cursor] === "AND") {
      operators.push("AND");
      cursor += 1;
      if (!parsePrimary()) return false;
    }
    return true;
  }

  function parseOr() {
    if (!parseAnd()) return false;
    while (tokens[cursor] === "OR") {
      operators.push("OR");
      cursor += 1;
      if (!parseAnd()) return false;
    }
    return true;
  }

  if (!parseOr() || cursor !== tokens.length) return null;
  return { licenseIds, exceptionIds, operators };
}

function licenseMetadata(manifest) {
  if (typeof manifest.license === "string" && manifest.license.trim()) {
    return {
      expression: manifest.license,
      source: "license",
      legacy: false,
    };
  }
  if (manifest.license !== undefined) {
    return {
      expression: JSON.stringify(manifest.license),
      source: "license",
      legacy: true,
    };
  }
  if (Array.isArray(manifest.licenses)) {
    return {
      expression: JSON.stringify(manifest.licenses),
      source: "licenses",
      legacy: true,
    };
  }
  return { expression: "not declared", source: "missing", legacy: false };
}

function reviewReasonsFor(
  metadata,
  licenseFiles,
  skippedFiles,
  hasVerifiedExternalLicense = false,
) {
  const reasons = [];
  const expression = metadata.expression.trim();

  if (metadata.source === "missing") {
    reasons.push("license metadata is missing");
  }
  if (metadata.legacy) {
    reasons.push("license metadata is non-standard or uses the legacy licenses field");
  }
  if (/^UNLICENSED$/i.test(expression)) {
    reasons.push("package declares UNLICENSED");
  } else if (/^(?:NOASSERTION|NONE|UNKNOWN)$/i.test(expression)) {
    reasons.push(`package declares ${expression}`);
  } else if (/^SEE\s+LICENSE\s+IN\b/i.test(expression)) {
    reasons.push("license metadata delegates to a file reference rather than an SPDX expression");
  } else if (/LicenseRef-/i.test(expression)) {
    reasons.push("license expression contains a LicenseRef identifier");
  } else if (metadata.source !== "missing" && !metadata.legacy) {
    const parsed = parseSpdxExpression(expression);
    if (!parsed) {
      reasons.push("license expression is not valid SPDX syntax recognized by this scanner");
    } else {
      const unknownLicenseIds = parsed.licenseIds.filter((id) => !SPDX_LICENSE_IDS.has(id));
      const unknownExceptionIds = parsed.exceptionIds.filter((id) => !SPDX_EXCEPTION_IDS.has(id));
      if (unknownLicenseIds.length) {
        reasons.push(
          `license identifier(s) need manual verification: ${[...new Set(unknownLicenseIds)].join(", ")}`,
        );
      }
      if (unknownExceptionIds.length) {
        reasons.push(
          `SPDX exception identifier(s) need manual verification: ${[...new Set(unknownExceptionIds)].join(", ")}`,
        );
      }
      if (parsed.operators.length) {
        reasons.push(
          `compound SPDX expression must be reviewed without simplifying its terms: ${expression}`,
        );
      }
    }
  }

  if (licenseFiles.length === 0 && !hasVerifiedExternalLicense) {
    reasons.push("no root-level license, notice, copyright, or patent file was copied");
  }
  for (const skipped of skippedFiles) {
    reasons.push(skipped);
  }
  return [...new Set(reasons)];
}

function repositoryValue(repository) {
  if (typeof repository === "string") return repository;
  if (repository && typeof repository.url === "string") return repository.url;
  return null;
}

async function exists(pathname) {
  try {
    await lstat(pathname);
    return true;
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}

async function verifiedExternalLicenseStatus(packageId, checkedInLicenseRoot) {
  const relativePaths = VERIFIED_EXTERNAL_LICENSES.get(packageId);
  if (!relativePaths) return { configured: false, verified: false };

  for (const relativePath of relativePaths) {
    const sourcePath = path.resolve(checkedInLicenseRoot, relativePath);
    assertWithin(checkedInLicenseRoot, sourcePath, "Verified external license source");
    if (!(await exists(sourcePath))) return { configured: true, verified: false };

    const sourceStat = await lstat(sourcePath);
    if (!sourceStat.isFile() || sourceStat.isSymbolicLink()) {
      return { configured: true, verified: false };
    }
    assertWithin(
      checkedInLicenseRoot,
      await realpath(sourcePath),
      "Verified external license source",
    );
  }
  return { configured: true, verified: true };
}

async function validateExistingOutput(outputRoot) {
  if (!(await exists(outputRoot))) return;
  const outputStat = await lstat(outputRoot);
  if (!outputStat.isDirectory() || outputStat.isSymbolicLink()) {
    throw new Error(`Refusing to replace non-directory or symlink output: ${outputRoot}`);
  }

  const markerPath = path.join(outputRoot, MARKER_NAME);
  if (!(await exists(markerPath))) {
    throw new Error(
      `Refusing to replace an unmanaged output directory (missing ${MARKER_NAME}): ${outputRoot}`,
    );
  }
  const markerStat = await lstat(markerPath);
  if (!markerStat.isFile() || markerStat.isSymbolicLink()) {
    throw new Error(`Refusing to trust an invalid bundle marker: ${markerPath}`);
  }
  if ((await readFile(markerPath, "utf8")) !== MARKER_CONTENT) {
    throw new Error(
      `Refusing to replace an output directory with an unrecognized marker: ${outputRoot}`,
    );
  }
}

async function copySourceFile(source, destination, allowedRoot, outputRoot) {
  const sourceStat = await lstat(source);
  if (!sourceStat.isFile() || sourceStat.isSymbolicLink()) return false;
  const physicalSource = await realpath(source);
  assertWithin(allowedRoot, physicalSource, `Source file ${source}`);

  const resolvedDestination = path.resolve(destination);
  assertWithin(outputRoot, resolvedDestination, `Destination ${destination}`);
  await mkdir(path.dirname(resolvedDestination), { recursive: true });
  await copyFile(physicalSource, resolvedDestination);
  return true;
}

export async function collectLicenseBundle({
  projectRoot = process.cwd(),
  modulesRoot = path.join(projectRoot, "node_modules"),
  outputRoot: requestedOutputRoot,
} = {}) {
  if (typeof requestedOutputRoot !== "string" || !requestedOutputRoot.trim()) {
    throw new Error("Provide an output directory for the generated license bundle.");
  }

  const projectRootReal = await realpath(projectRoot);
  const modulesRootReal = await realpath(modulesRoot);
  assertWithin(projectRootReal, modulesRootReal, "Dependency tree");
  const checkedInLicenseRoot = path.join(projectRootReal, "THIRD-PARTY-LICENSES");
  const checkedInLicenseRootReal = await realpath(checkedInLicenseRoot);
  const noticesPath = path.join(projectRootReal, "THIRD-PARTY-NOTICES.md");
  const noticesReal = await realpath(noticesPath);
  assertWithin(projectRootReal, checkedInLicenseRootReal, "Checked-in license directory");
  assertWithin(projectRootReal, noticesReal, "Third-party notices file");

  const requestedAbsolute = path.resolve(requestedOutputRoot);
  const outputParent = await realpath(path.dirname(requestedAbsolute));
  const outputRoot = path.join(outputParent, path.basename(requestedAbsolute));
  if (outputRoot === projectRootReal || isWithin(outputRoot, projectRootReal)) {
    throw new Error("Output must not be the project root or a parent containing the project.");
  }
  for (const sourceRoot of [modulesRootReal, checkedInLicenseRootReal, noticesReal]) {
    if (isWithin(sourceRoot, outputRoot) || isWithin(outputRoot, sourceRoot)) {
      throw new Error("Output directory overlaps an allowed source tree.");
    }
  }
  await validateExistingOutput(outputRoot);

  const temporaryRoot = path.join(
    outputParent,
    `.${path.basename(outputRoot)}.tmp-${randomUUID()}`,
  );
  const backupRoot = path.join(
    outputParent,
    `.${path.basename(outputRoot)}.backup-${randomUUID()}`,
  );
  const scanIssues = [];
  const visitedDirectories = new Set();
  const packages = new Map();

  async function readPackageManifest(directory) {
    const manifestPath = path.join(directory, "package.json");
    let manifestStat;
    try {
      manifestStat = await lstat(manifestPath);
    } catch (error) {
      if (error.code === "ENOENT") return null;
      throw error;
    }
    if (!manifestStat.isFile() || manifestStat.isSymbolicLink()) {
      scanIssues.push(`Skipped non-regular package manifest: ${manifestPath}`);
      return null;
    }
    const physicalManifest = await realpath(manifestPath);
    assertWithin(modulesRootReal, physicalManifest, "Package manifest");
    const manifest = JSON.parse(await readFile(physicalManifest, "utf8"));
    if (typeof manifest.name !== "string" || typeof manifest.version !== "string") {
      return null;
    }
    return manifest;
  }

  async function visitDirectory(directory) {
    const resolvedDirectory = await realpath(directory);
    assertWithin(modulesRootReal, resolvedDirectory, `Dependency directory ${directory}`);
    if (visitedDirectories.has(resolvedDirectory)) return;
    visitedDirectories.add(resolvedDirectory);

    const entries = await readdir(resolvedDirectory, { withFileTypes: true });
    const manifest = await readPackageManifest(resolvedDirectory);
    if (manifest) {
      const packageId = `${manifest.name}@${manifest.version}`;
      const existing = packages.get(packageId);
      if (existing) {
        existing.directories.add(resolvedDirectory);
      } else {
        packages.set(packageId, {
          manifest,
          directories: new Set([resolvedDirectory]),
        });
      }
    }

    for (const entry of entries) {
      if (entry.name === ".bin") continue;
      if (manifest && entry.name !== "node_modules") continue;
      if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;

      const childPath = path.join(resolvedDirectory, entry.name);
      let childRealPath;
      try {
        childRealPath = await realpath(childPath);
      } catch (error) {
        if (error.code === "ENOENT" || error.code === "ELOOP") {
          scanIssues.push(`Skipped unresolved dependency entry: ${childPath}`);
          continue;
        }
        throw error;
      }
      if (!isWithin(modulesRootReal, childRealPath)) {
        scanIssues.push(`Skipped dependency symlink outside node_modules: ${childPath}`);
        continue;
      }
      if (entry.isSymbolicLink()) {
        const targetStat = await lstat(childRealPath);
        if (!targetStat.isDirectory()) continue;
      }
      await visitDirectory(childRealPath);
    }
  }

  async function copyLicenseEntry({
    source,
    destination,
    packageRoot,
    packageOutput,
    packageFiles,
    skippedFiles,
  }) {
    const sourceStat = await lstat(source);
    if (sourceStat.isSymbolicLink()) {
      skippedFiles.push(`symlinked license candidate was not followed: ${path.basename(source)}`);
      return;
    }
    if (!sourceStat.isFile() && !sourceStat.isDirectory()) return;

    const physicalSource = await realpath(source);
    assertWithin(modulesRootReal, physicalSource, "License source");
    assertWithin(packageRoot, physicalSource, "Package license source");

    if (sourceStat.isDirectory()) {
      for (const child of await readdir(source, { withFileTypes: true })) {
        if (!child.isFile() && !child.isDirectory() && !child.isSymbolicLink()) continue;
        await copyLicenseEntry({
          source: path.join(source, child.name),
          destination: path.join(destination, child.name),
          packageRoot,
          packageOutput,
          packageFiles,
          skippedFiles,
        });
      }
      return;
    }

    const outputPath = path.resolve(destination);
    assertWithin(temporaryRoot, outputPath, "Generated package license destination");
    const bytes = await readFile(physicalSource);
    await mkdir(path.dirname(outputPath), { recursive: true });

    if (await exists(outputPath)) {
      const currentBytes = await readFile(outputPath);
      if (currentBytes.equals(bytes)) return;
      const duplicateSuffix = createHash("sha256").update(bytes).digest("hex").slice(0, 10);
      const duplicatePath = path.join(
        packageOutput,
        `duplicate-${duplicateSuffix}`,
        path.relative(packageOutput, outputPath),
      );
      const safeDuplicatePath = path.resolve(duplicatePath);
      assertWithin(temporaryRoot, safeDuplicatePath, "Duplicate license destination");
      await mkdir(path.dirname(safeDuplicatePath), { recursive: true });
      await writeFile(safeDuplicatePath, bytes);
      packageFiles.push(path.relative(temporaryRoot, safeDuplicatePath).split(path.sep).join("/"));
      skippedFiles.push(
        `duplicate installed package copies contain different bytes for ${path.basename(source)}`,
      );
      return;
    }

    await writeFile(outputPath, bytes);
    packageFiles.push(path.relative(temporaryRoot, outputPath).split(path.sep).join("/"));
  }

  try {
    await mkdir(temporaryRoot);
    await visitDirectory(modulesRootReal);
    if (packages.size === 0) {
      throw new Error(`No installed package manifests found under ${modulesRootReal}`);
    }

    const inventory = [];
    for (const [packageId, packageRecord] of [...packages.entries()].sort(([a], [b]) =>
      a.localeCompare(b),
    )) {
      const { manifest } = packageRecord;
      const packageOutput = path.join(temporaryRoot, safeSegment(packageId));
      const packageFiles = [];
      const skippedFiles = [];
      let candidateCount = 0;

      for (const packageRoot of [...packageRecord.directories].sort()) {
        const entries = await readdir(packageRoot, { withFileTypes: true });
        for (const entry of entries) {
          if (!LICENSE_FILE_PATTERN.test(entry.name)) continue;
          if (!entry.isFile() && !entry.isDirectory() && !entry.isSymbolicLink()) continue;
          candidateCount += 1;
          await copyLicenseEntry({
            source: path.join(packageRoot, entry.name),
            destination: path.join(packageOutput, entry.name),
            packageRoot,
            packageOutput,
            packageFiles,
            skippedFiles,
          });
        }
      }

      const metadata = licenseMetadata(manifest);
      const files = [...new Set(packageFiles)].sort();
      const externalLicense = await verifiedExternalLicenseStatus(
        `${manifest.name}@${manifest.version}`,
        checkedInLicenseRootReal,
      );
      if (externalLicense.configured && !externalLicense.verified) {
        skippedFiles.push("a checked-in verified external license text is missing or unsafe");
      }
      const reviewReasons = reviewReasonsFor(
        metadata,
        files,
        skippedFiles,
        externalLicense.verified,
      );
      inventory.push({
        name: manifest.name,
        version: manifest.version,
        licenseExpression: metadata.expression,
        licenseMetadataSource: metadata.source,
        repository: repositoryValue(manifest.repository),
        homepage: typeof manifest.homepage === "string" ? manifest.homepage : null,
        candidateFileCount: candidateCount,
        files,
        manualReview: reviewReasons.length > 0,
        reviewReasons,
      });
    }

    const bundledFiles = [];
    const noticesDestination = path.join(temporaryRoot, "notices", "THIRD-PARTY-NOTICES.md");
    if (await copySourceFile(noticesReal, noticesDestination, projectRootReal, temporaryRoot)) {
      bundledFiles.push(path.relative(temporaryRoot, noticesDestination).split(path.sep).join("/"));
    } else {
      throw new Error("THIRD-PARTY-NOTICES.md is not a regular file.");
    }

    async function copyCheckedInTree(source, relativePath = "") {
      const sourcePath = path.join(source, relativePath);
      for (const entry of await readdir(sourcePath, { withFileTypes: true })) {
        const childRelativePath = path.join(relativePath, entry.name);
        const childSource = path.join(source, childRelativePath);
        const childDestination = path.join(
          temporaryRoot,
          "checked-in-third-party-licenses",
          childRelativePath,
        );
        if (entry.isSymbolicLink()) {
          scanIssues.push(`Skipped symlink in checked-in license directory: ${childSource}`);
          continue;
        }
        if (entry.isDirectory()) {
          await copyCheckedInTree(source, childRelativePath);
          continue;
        }
        if (!entry.isFile()) continue;
        if (
          await copySourceFile(
            childSource,
            childDestination,
            checkedInLicenseRootReal,
            temporaryRoot,
          )
        ) {
          bundledFiles.push(
            path.relative(temporaryRoot, childDestination).split(path.sep).join("/"),
          );
        }
      }
    }
    await copyCheckedInTree(checkedInLicenseRootReal);

    const manualReview = inventory.filter((item) => item.manualReview);
    const markdownCell = (value) => String(value).replace(/\|/g, "\\|").replace(/\n/g, " ");
    const index = [
      "# Generated third-party license bundle",
      "",
      "Generated from the installed dependency tree. This is not a license for KIN and makes no license-compatibility determination.",
      "The bundle contains package metadata, discovered package license/notice files, the checked-in third-party license texts, and THIRD-PARTY-NOTICES.md.",
      "",
      "## Included notices",
      "",
      ...bundledFiles.sort().map((file) => `- \`${file}\``),
      "",
      "## Inventory summary",
      "",
      `Packages scanned: ${inventory.length}`,
      `Packages requiring manual review: ${manualReview.length}`,
      `Package license/notice files copied: ${inventory.reduce((count, item) => count + item.files.length, 0)}`,
      "",
      "## Packages requiring manual review",
      "",
      "| Package | Version | Declared license expression | Reason |",
      "| --- | --- | --- | --- |",
      ...manualReview.map(
        (item) =>
          `| \`${markdownCell(item.name)}\` | \`${markdownCell(item.version)}\` | ${markdownCell(item.licenseExpression)} | ${markdownCell(item.reviewReasons.join("; "))} |`,
      ),
      "",
      "## Complete installed dependency inventory",
      "",
      "| Package | Version | Declared license expression | Copied files | Manual review |",
      "| --- | --- | --- | --- | --- |",
      ...inventory.map((item) => {
        const files = item.files.length
          ? item.files.map((file) => `\`${markdownCell(file)}\``).join("<br>")
          : "None found";
        const review = item.reviewReasons.length
          ? markdownCell(item.reviewReasons.join("; "))
          : "No scanner flag";
        return `| \`${markdownCell(item.name)}\` | \`${markdownCell(item.version)}\` | ${markdownCell(item.licenseExpression)} | ${files} | ${review} |`;
      }),
      "",
      "## Scan issues",
      "",
      ...(scanIssues.length ? scanIssues.map((issue) => `- ${markdownCell(issue)}`) : ["None."]),
      "",
    ].join("\n");

    await writeFile(path.join(temporaryRoot, "index.md"), index, "utf8");
    await writeFile(
      path.join(temporaryRoot, "inventory.json"),
      `${JSON.stringify({ packages: inventory, scanIssues, bundledFiles }, null, 2)}\n`,
      "utf8",
    );
    await writeFile(path.join(temporaryRoot, MARKER_NAME), MARKER_CONTENT, "utf8");

    let movedOldOutput = false;
    try {
      if (await exists(outputRoot)) {
        await rename(outputRoot, backupRoot);
        movedOldOutput = true;
      }
      await rename(temporaryRoot, outputRoot);
      if (movedOldOutput) await rm(backupRoot, { recursive: true, force: true });
    } catch (error) {
      if (movedOldOutput && !(await exists(outputRoot)) && (await exists(backupRoot))) {
        await rename(backupRoot, outputRoot);
      }
      throw error;
    }

    return {
      outputRoot,
      packageCount: inventory.length,
      manualReviewCount: manualReview.length,
      manualReview,
      scanIssues,
    };
  } finally {
    if (await exists(temporaryRoot)) {
      await rm(temporaryRoot, { recursive: true, force: true });
    }
  }
}

async function main() {
  const outputArg = process.argv[2];
  if (!outputArg) {
    throw new Error(
      "Pass an output directory, for example: node scripts/collect-third-party-licenses.mjs ./third-party-license-bundle",
    );
  }
  const result = await collectLicenseBundle({ outputRoot: outputArg });
  console.log(
    `Collected license files for ${result.packageCount} packages. ` +
      `${result.manualReviewCount} packages require manual review.`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await main();
}

export { LICENSE_FILE_PATTERN, parseSpdxExpression, reviewReasonsFor };
