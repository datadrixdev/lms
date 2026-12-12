import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const postcss = require("postcss");
const ts = require("typescript");

const rootDir = process.cwd();
const srcDir = path.join(rootDir, "src");

function walkFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (/\.(tsx?|jsx?|css)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

const allSrcFiles = walkFiles(srcDir);
const scanFiles = allSrcFiles.filter(
  (f) =>
    !f.endsWith("vendor-bootstrap.css") &&
    !f.endsWith("vendor-bootstrap-icons.css") &&
    !f.endsWith("style.pruned.css") &&
    !f.endsWith("style.css")
);

const tokens = new Set();
const dynamicPrefixes = new Set(["bi-chevron-", "col-", "bg-", "text-", "border-", "btn-"]);
let usesDarkTheme = false;

function addTokensFromText(content) {
  for (const tok of content.matchAll(/[A-Za-z_-][A-Za-z0-9_-]*/g)) {
    tokens.add(tok[0]);
  }
}

for (const filePath of scanFiles) {
  const text = fs.readFileSync(filePath, "utf8");
  if (text.includes("data-bs-theme")) {
    usesDarkTheme = true;
  }
  if (filePath.endsWith(".css")) {
    addTokensFromText(text);
    continue;
  }

  // Parse TS/JS/JSX AST so regex literals containing quotes never swallow subsequent strings
  const scriptKind = filePath.endsWith(".tsx")
    ? ts.ScriptKind.TSX
    : filePath.endsWith(".jsx")
      ? ts.ScriptKind.JSX
      : filePath.endsWith(".ts")
        ? ts.ScriptKind.TS
        : ts.ScriptKind.JS;
  const sourceFile = ts.createSourceFile(filePath, text, ts.ScriptTarget.Latest, false, scriptKind);
  function visit(node) {
    if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node)
    ) {
      addTokensFromText(node.text);
    }
    ts.forEachChild(node, visit);
  }
  visit(sourceFile);
}

const safelist = [
  "show",
  "fade",
  "collapse",
  "collapsing",
  "active",
  "disabled",
  "d-block",
  "d-none",
  "modal-open",
  "modal-backdrop",
  "dropdown-menu",
  "dropdown-item",
  "dropdown-toggle",
  "btn-close",
  "btn-close-white",
  "spinner-border",
  "spinner-border-sm",
  "spinner-grow",
  "alert-dismissible",
  "table-responsive",
  "progress",
  "progress-bar",
  "bi",
  "bi-chevron-up",
  "bi-chevron-down",
  "bi-chevron-left",
  "bi-chevron-right",
  "bi-play-fill",
  "bi-pause-fill",
  "bi-stop-fill",
  "bi-check-circle-fill",
  "bi-check2-circle",
];
for (const item of safelist) {
  tokens.add(item);
}

// Keep status pill / utility combinations used across components
for (const color of ["primary", "secondary", "success", "danger", "warning", "info", "dark", "light"]) {
  tokens.add(`bg-${color}`);
  tokens.add(`bg-${color}-subtle`);
  tokens.add(`text-${color}`);
  tokens.add(`border-${color}`);
  tokens.add(`border-${color}-subtle`);
  tokens.add(`btn-${color}`);
  tokens.add(`btn-outline-${color}`);
  tokens.add(`alert-${color}`);
}

function isTokenUsed(cls) {
  if (tokens.has(cls)) return true;
  return false;
}

function isSelectorUsed(sel, { stripDark = false } = {}) {
  if (stripDark && !usesDarkTheme && sel.includes("[data-bs-theme=dark]")) {
    return false;
  }
  const classes = [...sel.matchAll(/\.([A-Za-z_-][A-Za-z0-9_-]*)/g)].map((m) => m[1]);
  const ids = [...sel.matchAll(/#([A-Za-z_-][A-Za-z0-9_-]*)/g)].map((m) => m[1]);

  for (const c of classes) {
    if (!isTokenUsed(c)) return false;
  }
  for (const id of ids) {
    if (!tokens.has(id)) return false;
  }
  return true;
}

function pruneAndMinifyCss(rawCss, options = {}) {
  const root = postcss.parse(rawCss);

  function walkContainer(container) {
    container.each((node) => {
      if (node.type === "comment") {
        node.remove();
        return;
      }
      if (node.type === "atrule") {
        if (
          node.name === "keyframes" ||
          node.name === "-webkit-keyframes" ||
          node.name === "font-face" ||
          node.name === "charset" ||
          node.name === "import"
        ) {
          return;
        }
        walkContainer(node);
        if (!node.nodes || node.nodes.length === 0) {
          node.remove();
        }
      } else if (node.type === "rule") {
        const kept = node.selectors.filter((sel) => isSelectorUsed(sel, options));
        if (kept.length === 0) {
          node.remove();
        } else {
          node.selector = kept.join(",");
        }
      }
    });
  }

  walkContainer(root);

  // Strip comments & compact whitespace safely without breaking calc() spacing
  return root
    .toString()
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\r?\n+/g, "")
    .replace(/\s*([{};,])\s*/g, "$1")
    .replace(/:\s+/g, ":")
    .replace(/\s{2,}/g, " ")
    .replace(/;}/g, "}")
    .trim();
}

// 1. Prune Bootstrap CSS
const bsRaw = fs.readFileSync(
  path.join(rootDir, "node_modules/bootstrap/dist/css/bootstrap.min.css"),
  "utf8"
);
const bsOut = pruneAndMinifyCss(bsRaw, { stripDark: true });
fs.writeFileSync(path.join(srcDir, "app/vendor-bootstrap.css"), bsOut, "utf8");

// 2. Prune Bootstrap Icons CSS and subset the icon font to used glyphs
const biRaw = fs.readFileSync(
  path.join(rootDir, "node_modules/bootstrap-icons/font/bootstrap-icons.css"),
  "utf8"
);
let biPruned = pruneAndMinifyCss(biRaw).replace(/font-display\s*:\s*block/g, "font-display:swap");

const fontsSrcDir = path.join(rootDir, "node_modules/bootstrap-icons/font/fonts");
const fontsDestDir = path.join(rootDir, "public/fonts");
fs.mkdirSync(fontsDestDir, { recursive: true });
const subsetWoffPath = path.join(fontsDestDir, "bootstrap-icons.woff");
const subsetMetaPath = path.join(fontsDestDir, "bootstrap-icons.meta.json");
const usedUnicodes = [
  ...new Set([...biPruned.matchAll(/content:"\\([0-9a-fA-F]+)"/g)].map((m) => `U+${m[1].toUpperCase()}`)),
].sort();
const unicodeHash = crypto.createHash("sha256").update(usedUnicodes.join(",")).digest("hex").slice(0, 16);

let hasMatchingSubset = false;
try {
  if (fs.existsSync(subsetWoffPath) && fs.existsSync(subsetMetaPath)) {
    const meta = JSON.parse(fs.readFileSync(subsetMetaPath, "utf8"));
    if (meta?.unicodeHash === unicodeHash && fs.statSync(subsetWoffPath).size < 60000) {
      hasMatchingSubset = true;
    }
  }
} catch {
  // Regenerate below if metadata cannot be read
}

if (!hasMatchingSubset && usedUnicodes.length > 0) {
  try {
    execFileSync(
      "python",
      [
        "-m",
        "fontTools.subset",
        path.join(fontsSrcDir, "bootstrap-icons.woff"),
        `--output-file=${subsetWoffPath}`,
        "--flavor=woff",
        `--unicodes=${usedUnicodes.join(",")}`,
      ],
      { stdio: "pipe" }
    );
    const bytes = fs.statSync(subsetWoffPath).size;
    fs.writeFileSync(
      subsetMetaPath,
      JSON.stringify({ unicodeHash, codepoints: usedUnicodes.length, bytes }, null, 2) + "\n",
      "utf8"
    );
    hasMatchingSubset = true;
    console.log(`Subsetted bootstrap-icons.woff (${usedUnicodes.length} glyphs): ${bytes} bytes`);
  } catch {
    if (!fs.existsSync(subsetWoffPath)) {
      fs.copyFileSync(path.join(fontsSrcDir, "bootstrap-icons.woff"), subsetWoffPath);
    }
  }
}

const useSubsetWoffOnly = fs.existsSync(subsetWoffPath) && fs.statSync(subsetWoffPath).size < 60000;
if (useSubsetWoffOnly) {
  biPruned = biPruned.replace(
    /src:url\([^)]*bootstrap-icons\.woff2[^)]*\)\s*format\(["']woff2["']\)\s*,\s*url\([^)]*bootstrap-icons\.woff[^)]*\)\s*format\(["']woff["']\)/g,
    'src:url("/lms/fonts/bootstrap-icons.woff") format("woff")'
  );
  const fullWoff2 = path.join(fontsDestDir, "bootstrap-icons.woff2");
  if (fs.existsSync(fullWoff2)) {
    fs.unlinkSync(fullWoff2);
  }
} else {
  const fullWoff2 = path.join(fontsDestDir, "bootstrap-icons.woff2");
  if (!fs.existsSync(fullWoff2)) {
    fs.copyFileSync(path.join(fontsSrcDir, "bootstrap-icons.woff2"), fullWoff2);
  }
  biPruned = biPruned
    .replace(/url\(["']?\.\/fonts\/bootstrap-icons\.woff2[^)"']*["']?\)/g, 'url("/lms/fonts/bootstrap-icons.woff2")')
    .replace(/url\(["']?\.\/fonts\/bootstrap-icons\.woff[^)"']*["']?\)/g, 'url("/lms/fonts/bootstrap-icons.woff")');
}
fs.writeFileSync(path.join(srcDir, "app/vendor-bootstrap-icons.css"), biPruned, "utf8");

// 4. Prune & compact style.css into style.pruned.css (keeps src/app/style.css editable)
const styleRaw = fs.readFileSync(path.join(srcDir, "app/style.css"), "utf8");
const styleOut = pruneAndMinifyCss(styleRaw, { stripDark: false });
fs.writeFileSync(path.join(srcDir, "app/style.pruned.css"), styleOut, "utf8");

const beforeGzip = zlib.gzipSync(bsRaw + "\n" + biRaw + "\n" + styleRaw).length;
const afterGzip = zlib.gzipSync(bsOut + "\n" + biPruned + "\n" + styleOut).length;

console.log(`Bootstrap CSS: ${bsRaw.length} -> ${bsOut.length} bytes (gzip ${zlib.gzipSync(bsOut).length})`);
console.log(`Bootstrap Icons CSS: ${biRaw.length} -> ${biPruned.length} bytes (gzip ${zlib.gzipSync(biPruned).length})`);
console.log(`App style.css: ${styleRaw.length} -> ${styleOut.length} bytes (gzip ${zlib.gzipSync(styleOut).length})`);
console.log(`Total gzip CSS: ${beforeGzip} -> ${afterGzip} bytes (saved ${beforeGzip - afterGzip} bytes, ${Math.round(((beforeGzip - afterGzip) / beforeGzip) * 100)}%)`);
