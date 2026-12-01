#!/usr/bin/env bun
/**
 * Host brand and the typesetting product name: nowhere in the package.
 * Editor product display names may use that product brand; it must not appear as
 * an app id, import, host, CSS var, or filename.
 */
import { spawnSync } from "node:child_process";

function grep(pattern) {
  const r = spawnSync("git", ["grep", "-i", "-n", pattern], { encoding: "utf8" });
  if (r.status === 1) return [];
  if (r.status !== 0) {
    process.stderr.write(r.stderr || `git grep failed for ${pattern}\n`);
    process.exit(1);
  }
  return (r.stdout || "").split("\n").filter(Boolean);
}

function fail(msg) {
  process.stderr.write(`${msg}\n`);
  process.exitCode = 1;
}

const scri = "scri" + "bigo";
const worx = "buch" + "worx";
const brand = "text" + "buddy";

for (const hit of grep(scri)) fail(`forbidden brand string: ${hit}`);
for (const hit of grep(worx)) fail(`forbidden brand string: ${hit}`);

const files = spawnSync("git", ["ls-files"], { encoding: "utf8" }).stdout.split("\n").filter(Boolean);
for (const file of files) {
  if (file.toLowerCase().includes(brand)) fail(`forbidden brand filename: ${file}`);
}

const display = [
  new RegExp(`éditeur\\s+${brand}`, "gi"),
  new RegExp(`${brand}\\s+éditeur`, "gi"),
  new RegExp(`${brand}\\s+editor`, "gi"),
];

for (const hit of grep(brand)) {
  const content = hit.replace(/^[^:]+:\d+:/, "");
  let rest = content.replace(/\\x([0-9A-Fa-f]{2})/g, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)));
  for (const re of display) rest = rest.replace(re, "");
  if (new RegExp(brand, "i").test(rest)) fail(`brand as key/host/import (display labels are ok): ${hit}`);
}

if (process.exitCode) process.exit(process.exitCode);
