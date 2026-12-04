import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { collectLicenseBundle, parseSpdxExpression } from "./collect-third-party-licenses.mjs";

async function createFixture() {
  const temporaryRoot = await mkdtemp(path.join(os.tmpdir(), "kin-license-test-"));
  const projectRoot = path.join(temporaryRoot, "project");
  const modulesRoot = path.join(projectRoot, "node_modules");
  const outputRoot = path.join(projectRoot, ".license-bundle");

  await mkdir(modulesRoot, { recursive: true });
  await mkdir(path.join(projectRoot, "THIRD-PARTY-LICENSES"), { recursive: true });
  await writeFile(path.join(projectRoot, "THIRD-PARTY-NOTICES.md"), "notices\n");
  await writeFile(
    path.join(projectRoot, "THIRD-PARTY-LICENSES", "checked-in.txt"),
    "checked-in license\n",
  );

  return { temporaryRoot, projectRoot, modulesRoot, outputRoot };
}

async function addPackage(modulesRoot, name, version, fields = {}, relativeRoot = "") {
  const packageRoot = path.join(modulesRoot, relativeRoot, ...name.split("/"));
  await mkdir(packageRoot, { recursive: true });
  await writeFile(
    path.join(packageRoot, "package.json"),
    JSON.stringify({ name, version, ...fields }, null, 2),
  );
  return packageRoot;
}

test("collects direct and nested packages plus plural legal filenames", async (t) => {
  const fixture = await createFixture();
  t.after(() => rm(fixture.temporaryRoot, { recursive: true, force: true }));

  const directRoot = await addPackage(fixture.modulesRoot, "direct-package", "1.0.0", {
    license: "MIT",
    repository: "https://example.test/direct",
  });
  await mkdir(path.join(directRoot, "LICENSES"));
  await writeFile(path.join(directRoot, "LICENSES", "MIT.txt"), "license text\n");
  await writeFile(path.join(directRoot, "NOTICES.txt"), "notice text\n");
  await mkdir(path.join(directRoot, "PATENTS"));
  await writeFile(path.join(directRoot, "PATENTS", "NOTICE"), "patent notice\n");

  const scopedRoot = await addPackage(fixture.modulesRoot, "@scope/scoped-package", "1.2.3", {
    license: "MIT",
  });
  await mkdir(path.join(scopedRoot, "LICENCES"));
  await writeFile(path.join(scopedRoot, "LICENCES", "MIT.md"), "scoped license\n");

  const nestedRoot = await addPackage(
    fixture.modulesRoot,
    "nested-package",
    "2.0.0",
    { license: "ISC" },
    path.join("direct-package", "node_modules"),
  );
  await writeFile(path.join(nestedRoot, "LICENCE"), "nested license\n");

  const result = await collectLicenseBundle({
    projectRoot: fixture.projectRoot,
    modulesRoot: fixture.modulesRoot,
    outputRoot: fixture.outputRoot,
  });
  const index = await readFile(path.join(fixture.outputRoot, "index.md"), "utf8");
  const inventory = JSON.parse(
    await readFile(path.join(fixture.outputRoot, "inventory.json"), "utf8"),
  );
  const directRecord = inventory.packages.find((item) => item.name === "direct-package");

  assert.equal(result.packageCount, 3);
  assert.equal(directRecord.manualReview, false);
  assert.equal(directRecord.files.length, 3);
  assert.match(index, /LICENSES\/MIT\.txt/);
  assert.match(index, /NOTICES\.txt/);
  assert.match(index, /PATENTS\/NOTICE/);
  assert.match(index, /LICENCES\/MIT\.md/);
  assert.equal(
    await readFile(path.join(fixture.outputRoot, "notices", "THIRD-PARTY-NOTICES.md"), "utf8"),
    "notices\n",
  );
  assert.equal(
    await readFile(
      path.join(fixture.outputRoot, "checked-in-third-party-licenses", "checked-in.txt"),
      "utf8",
    ),
    "checked-in license\n",
  );
});

test("preserves SPDX expressions and flags missing, custom, unknown, and unlicensed metadata", async (t) => {
  const fixture = await createFixture();
  t.after(() => rm(fixture.temporaryRoot, { recursive: true, force: true }));

  const cases = [
    ["dual-choice", { license: "(MIT OR Apache-2.0)" }, "compound SPDX expression"],
    ["combined-terms", { license: "MIT AND ISC" }, "compound SPDX expression"],
    ["custom-ref", { license: "LicenseRef-private" }, "LicenseRef identifier"],
    ["unknown-id", { license: "Future-License-9.0" }, "need manual verification"],
    ["unlicensed", { license: "UNLICENSED" }, "declares UNLICENSED"],
    ["missing-license", {}, "license metadata is missing"],
  ];

  for (const [name, fields] of cases) {
    const packageRoot = await addPackage(fixture.modulesRoot, name, "1.0.0", fields);
    await writeFile(path.join(packageRoot, "LICENSE"), `${name} license\n`);
  }

  const result = await collectLicenseBundle({
    projectRoot: fixture.projectRoot,
    modulesRoot: fixture.modulesRoot,
    outputRoot: fixture.outputRoot,
  });
  const inventory = JSON.parse(
    await readFile(path.join(fixture.outputRoot, "inventory.json"), "utf8"),
  );
  const records = new Map(inventory.packages.map((item) => [item.name, item]));

  assert.equal(result.manualReviewCount, cases.length);
  assert.equal(records.get("dual-choice").licenseExpression, "(MIT OR Apache-2.0)");
  assert.equal(records.get("combined-terms").licenseExpression, "MIT AND ISC");
  for (const [name, , reason] of cases) {
    assert.equal(records.get(name).manualReview, true);
    assert.ok(records.get(name).reviewReasons.some((item) => item.includes(reason)));
  }
  assert.deepEqual(parseSpdxExpression("(MIT OR Apache-2.0)"), {
    licenseIds: ["MIT", "Apache-2.0"],
    exceptionIds: [],
    operators: ["OR"],
  });
  assert.equal(parseSpdxExpression("MIT AND"), null);
});

test("uses verified external license texts without clearing compound-expression review", async (t) => {
  const fixture = await createFixture();
  t.after(() => rm(fixture.temporaryRoot, { recursive: true, force: true }));

  await addPackage(fixture.modulesRoot, "@napi-rs/wasm-runtime", "1.2.0", {
    license: "MIT",
  });
  await addPackage(
    fixture.modulesRoot,
    "@napi-rs/wasm-runtime",
    "1.2.1",
    {
      license: "MIT",
    },
    "alternate",
  );
  await addPackage(fixture.modulesRoot, "@maplibre/mlt", "1.4.0", {
    license: "(MIT OR Apache-2.0)",
  });
  await addPackage(fixture.modulesRoot, "esrecurse", "4.3.0", {
    license: "BSD-2-Clause",
  });
  const additionalVerifiedPackages = [
    ["agent-base", "6.0.2", "agent-base-6.0.2/LICENSE"],
    ["http-proxy-agent", "5.0.0", "http-proxy-agent-5.0.0/LICENSE"],
    ["https-proxy-agent", "5.0.1", "https-proxy-agent-5.0.1/LICENSE"],
    ["murmurhash-js", "1.0.0", "murmurhash-js-1.0.0/LICENSE"],
    ["natural-compare", "1.4.0", "natural-compare-1.4.0/LICENSE"],
  ];
  for (const [name, version, relativePath] of additionalVerifiedPackages) {
    await addPackage(fixture.modulesRoot, name, version, { license: "MIT" });
    const filePath = path.join(fixture.projectRoot, "THIRD-PARTY-LICENSES", relativePath);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, "verified external license text\n");
  }

  const verifiedFiles = [
    "napi-rs-wasm-runtime-1.2.0/LICENSE",
    "maplibre-mlt-1.4.0/LICENSE.txt",
    "maplibre-mlt-1.4.0/LICENSE-MIT",
    "maplibre-mlt-1.4.0/LICENSE-APACHE",
  ];
  for (const relativePath of verifiedFiles) {
    const filePath = path.join(fixture.projectRoot, "THIRD-PARTY-LICENSES", relativePath);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, "verified external license text\n");
  }

  await collectLicenseBundle({
    projectRoot: fixture.projectRoot,
    modulesRoot: fixture.modulesRoot,
    outputRoot: fixture.outputRoot,
  });
  const inventory = JSON.parse(
    await readFile(path.join(fixture.outputRoot, "inventory.json"), "utf8"),
  );
  const records = new Map(inventory.packages.map((item) => [`${item.name}@${item.version}`, item]));

  assert.equal(records.get("@napi-rs/wasm-runtime@1.2.0").manualReview, false);
  assert.equal(records.get("@napi-rs/wasm-runtime@1.2.1").manualReview, true);
  assert.equal(records.get("esrecurse@4.3.0").manualReview, true);
  for (const [name, version] of additionalVerifiedPackages) {
    assert.equal(records.get(`${name}@${version}`).manualReview, false);
  }
  assert.deepEqual(records.get("@maplibre/mlt@1.4.0").reviewReasons, [
    "compound SPDX expression must be reviewed without simplifying its terms: (MIT OR Apache-2.0)",
  ]);
});

test("skips package directory symlinks that resolve outside node_modules", async (t) => {
  const fixture = await createFixture();
  t.after(() => rm(fixture.temporaryRoot, { recursive: true, force: true }));
  const externalRoot = path.join(fixture.temporaryRoot, "outside-package");
  await mkdir(externalRoot);
  await writeFile(
    path.join(externalRoot, "package.json"),
    JSON.stringify({ name: "outside-package", version: "1.0.0", license: "MIT" }),
  );
  await writeFile(path.join(externalRoot, "LICENSE"), "outside package license\n");
  await addPackage(fixture.modulesRoot, "inside-package", "1.0.0", { license: "MIT" });

  try {
    await symlink(
      externalRoot,
      path.join(fixture.modulesRoot, "outside-package"),
      process.platform === "win32" ? "junction" : "dir",
    );
  } catch (error) {
    if (["EPERM", "EACCES", "ENOSYS", "UNKNOWN"].includes(error.code)) {
      t.skip(`Symlink creation is unavailable: ${error.code}`);
      return;
    }
    throw error;
  }
  const result = await collectLicenseBundle({
    projectRoot: fixture.projectRoot,
    modulesRoot: fixture.modulesRoot,
    outputRoot: fixture.outputRoot,
  });
  const inventory = JSON.parse(
    await readFile(path.join(fixture.outputRoot, "inventory.json"), "utf8"),
  );
  const outputFiles = [];
  async function collectFiles(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const childPath = path.join(directory, entry.name);
      if (entry.isDirectory()) await collectFiles(childPath);
      else outputFiles.push(childPath);
    }
  }
  await collectFiles(fixture.outputRoot);
  const outputText = await Promise.all(
    outputFiles.map((file) => readFile(file).catch(() => Buffer.alloc(0))),
  );

  assert.ok(result.scanIssues.some((issue) => issue.includes("outside node_modules")));
  assert.equal(
    outputText.some((content) => content.includes("outside package license")),
    false,
  );
  assert.equal(
    inventory.packages.some((item) => item.name === "outside-package"),
    false,
  );
});

test("does not follow a symlinked license file", async (t) => {
  const fixture = await createFixture();
  t.after(() => rm(fixture.temporaryRoot, { recursive: true, force: true }));
  const externalLicense = path.join(fixture.temporaryRoot, "outside-license.txt");
  await writeFile(externalLicense, "external license secret marker\n");
  const packageRoot = await addPackage(fixture.modulesRoot, "linked-license", "1.0.0", {
    license: "MIT",
  });

  try {
    await symlink(externalLicense, path.join(packageRoot, "LICENSE"), "file");
  } catch (error) {
    if (["EPERM", "EACCES", "ENOSYS", "UNKNOWN"].includes(error.code)) {
      t.skip(`File symlink creation is unavailable: ${error.code}`);
      return;
    }
    throw error;
  }

  const result = await collectLicenseBundle({
    projectRoot: fixture.projectRoot,
    modulesRoot: fixture.modulesRoot,
    outputRoot: fixture.outputRoot,
  });
  const inventory = JSON.parse(
    await readFile(path.join(fixture.outputRoot, "inventory.json"), "utf8"),
  );
  const linkedRecord = inventory.packages.find((item) => item.name === "linked-license");
  const outputFiles = [];
  async function collectFiles(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const childPath = path.join(directory, entry.name);
      if (entry.isDirectory()) await collectFiles(childPath);
      else outputFiles.push(childPath);
    }
  }
  await collectFiles(fixture.outputRoot);
  const outputText = await Promise.all(
    outputFiles.map((file) => readFile(file).catch(() => Buffer.alloc(0))),
  );

  assert.ok(linkedRecord.reviewReasons.some((reason) => reason.includes("symlinked")));
  assert.equal(
    outputText.some((content) => content.includes("external license secret marker")),
    false,
  );
  assert.equal(result.manualReviewCount, 1);
});

test("replaces only its marked output and removes stale generated files", async (t) => {
  const fixture = await createFixture();
  t.after(() => rm(fixture.temporaryRoot, { recursive: true, force: true }));
  await addPackage(fixture.modulesRoot, "simple-package", "1.0.0", { license: "MIT" });

  await collectLicenseBundle({
    projectRoot: fixture.projectRoot,
    modulesRoot: fixture.modulesRoot,
    outputRoot: fixture.outputRoot,
  });
  await writeFile(path.join(fixture.outputRoot, "stale-generated-file.txt"), "stale\n");
  await collectLicenseBundle({
    projectRoot: fixture.projectRoot,
    modulesRoot: fixture.modulesRoot,
    outputRoot: fixture.outputRoot,
  });
  await assert.rejects(readFile(path.join(fixture.outputRoot, "stale-generated-file.txt")), {
    code: "ENOENT",
  });

  const unmanagedOutput = path.join(fixture.projectRoot, ".unmanaged");
  await mkdir(unmanagedOutput);
  await writeFile(path.join(unmanagedOutput, "keep.txt"), "keep\n");
  await assert.rejects(
    collectLicenseBundle({
      projectRoot: fixture.projectRoot,
      modulesRoot: fixture.modulesRoot,
      outputRoot: unmanagedOutput,
    }),
    /unmanaged output directory/,
  );
  assert.equal(await readFile(path.join(unmanagedOutput, "keep.txt"), "utf8"), "keep\n");
  await assert.rejects(
    collectLicenseBundle({
      projectRoot: fixture.projectRoot,
      modulesRoot: fixture.modulesRoot,
      outputRoot: fixture.modulesRoot,
    }),
    /overlaps an allowed source tree/,
  );
});
