// Runs as the preinstall hook. Blocks installs that don't use bun, or that use
// a bun older than the version pinned in package.json's "packageManager" field.
// Renovate keeps that pin on the latest bun release.
import { readFileSync } from "node:fs";

const pkg = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
);
const required = pkg.packageManager.replace(/^bun@/, "");

const userAgent = process.env.npm_config_user_agent ?? "";
const match = /^bun\/(\d+\.\d+\.\d+)/.exec(userAgent);

if (!match) {
  console.error(
    `\nThis repo uses bun only. Run \`bun install\` instead (bun ${required} or newer).\n`,
  );
  process.exit(1);
}

const toParts = (v) => v.split(".").map(Number);
const [a, b] = [toParts(match[1]), toParts(required)];
const isOlder = a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

if (isOlder < 0) {
  console.error(
    `\nbun ${match[1]} is too old: this repo requires bun ${required}. Run \`bun upgrade\`.\n`,
  );
  process.exit(1);
}
