import { expect, test } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";

const root = resolve(import.meta.dirname);
const pkg = resolve(root, "..");
const runtimeAllowed = new Set([
  "react",
  "react/jsx-runtime",
  "lucide-react",
  "sonner",
  "@tanstack/react-query",
]);
const testAllowed = new Set(["bun:test", "vitest", "happy-dom", "react-dom/client", "react-dom/server", "node:fs", "node:path", "node:url"]);
function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(resolve(dir, entry.name)) : [resolve(dir, entry.name)],
  );
}
test("Jede Paketdatei importiert ausschließlich intern oder erlaubte Standard-Primitives/Bibliotheken", () => {
  const checked = files(root).filter((f) => /\.(?:ts|tsx|js|jsx)$/.test(f));
  expect(checked.length).toBeGreaterThan(2);
  for (const file of checked) {
    const source = readFileSync(file, "utf8");
    const imports = [...source.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)["']([^"']+)["']/g)].map((m) => m[1]);
    for (const specifier of imports) {
      const resolved = specifier.startsWith(".") ? resolve(dirname(file), specifier) : "";
      const internal = specifier.startsWith(".") && resolved.startsWith(pkg + sep);
      const allowed = runtimeAllowed.has(specifier) || (/\.(?:test|vitest)\./.test(file) && testAllowed.has(specifier));
      expect({ file: file.slice(root.length + 1), specifier, allowed: internal || allowed }).toEqual({
        file: file.slice(root.length + 1),
        specifier,
        allowed: true,
      });
    }
  }
});
