// Builds the site here and publishes the finished files to GitHub Pages: npm run deploy
// The "main" branch holds only the published site. The code lives on the "source" branch.
import { execFileSync, execSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const base = "/Landing-Page-MWI", site = `https://ymfadhil.github.io${base}`;
const build = (env) => execSync("npm run build", { stdio: "inherit", env: { ...process.env, NEXT_PUBLIC_SITE_URL: "", NEXT_PUBLIC_NOINDEX: "", ...env } });
const temp = mkdtempSync(path.join(tmpdir(), "mwi-"));
const git = (...args) => execFileSync("git", ["-c", "core.autocrlf=false", "-c", "core.safecrlf=false", ...args], { env: { ...process.env, GIT_INDEX_FILE: path.join(temp, "index") }, maxBuffer: 1e8 }).toString().trim();

try {
  // Test address: remove NEXT_PUBLIC_NOINDEX when the shop is happy for Google to list it.
  build({ NEXT_PUBLIC_BASE_PATH: base, NEXT_PUBLIC_SITE_URL: site, NEXT_PUBLIC_NOINDEX: "1" });
  writeFileSync("out/.nojekyll", "");
  writeFileSync("out/README.md", `# Murtabak Wan Istimewa\n\nPublished files for ${site}/\n\nThe code is on the \`source\` branch. Do not edit here: \`npm run deploy\` replaces these files.\n`);
  git("fetch", "-q", "origin", "main");
  git("--work-tree=out", "add", "-A", "-f", ".");
  const tree = git("write-tree");
  if (tree === git("rev-parse", "FETCH_HEAD^{tree}")) console.log("Nothing changed. The live site is up to date.");
  else {
    const commit = git("commit-tree", tree, "-p", "FETCH_HEAD", "-m", "Publish site");
    git("push", "-q", "origin", `${commit}:refs/heads/main`);
    console.log(`Published. Live in a minute or two at ${site}/`);
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
// leave out/ ready for WAMP again
build({ NEXT_PUBLIC_BASE_PATH: "/mwi/out" });
