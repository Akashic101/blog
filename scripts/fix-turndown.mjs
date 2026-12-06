// Runs as the postinstall hook.
// @11ty/import (via @11ty/eleventy-activity-feed) depends on turndown from a
// GitHub fork that only works after its build step, which bun refuses to run
// for git dependencies. Remove that unbuilt copy so imports resolve to the
// top-level turndown from npm instead.
import { existsSync, rmSync } from "node:fs";

const nested = new URL(
  "../node_modules/@11ty/import/node_modules/turndown/",
  import.meta.url,
);

if (existsSync(nested) && !existsSync(new URL("lib/", nested))) {
  rmSync(nested, { recursive: true, force: true });
  console.log("Removed unbuilt turndown fork; using top-level turndown.");
}
