import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Window } from "happy-dom";
import { describe, expect, test } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Hauptmenue } from "./hauptmenue/Hauptmenue";

const dir = dirname(fileURLToPath(import.meta.url));
const themeCss = readFileSync(resolve(dir, "../theme.css"), "utf8");
const chromeCss = readFileSync(resolve(dir, "shell-chrome.css"), "utf8");

/** Host Tailwind v4 utility sheet: unlayered `.hidden` after/before media `.lg:block` is the bug. */
const hostTailwind = `
.hidden{display:none}
.lg\\:hidden{display:none}
@media (min-width:64rem){
  .lg\\:block{display:block}
  .lg\\:flex{display:flex}
  .lg\\:hidden{display:none}
}
.animate-in{animation:enter .15s ease}
.zoom-in-95{--tw-enter-scale:.95}
@keyframes enter{from{opacity:var(--tw-enter-opacity,1);transform:scale(var(--tw-enter-scale,1))}}
`;

function mount(order: "theme-first" | "theme-last") {
  const win = new Window({ url: "https://app.example/", innerWidth: 1280, innerHeight: 800 });
  const doc = win.document;
  const host = doc.createElement("style");
  host.textContent = hostTailwind;
  const theme = doc.createElement("style");
  theme.textContent = themeCss;
  if (order === "theme-first") {
    doc.head.append(theme, host);
  } else {
    doc.head.append(host, theme);
  }
  doc.body.innerHTML = `
    <nav class="sh-nav-desktop hidden lg:block" data-nav-desktop>desktop</nav>
    <button class="sh-nav-toggle lg:hidden" data-nav-toggle type="button">hamburger</button>
    <div class="sh-dropdown-content animate-in zoom-in-95" data-state="open" data-dropdown></div>
  `;
  return {
    desktop: () => win.getComputedStyle(doc.querySelector("[data-nav-desktop]")!),
    hamburger: () => win.getComputedStyle(doc.querySelector("[data-nav-toggle]")!),
    dropdown: () => win.getComputedStyle(doc.querySelector("[data-dropdown]")!),
    close: () => win.close(),
  };
}

describe("theme.css cascade vs host Tailwind", () => {
  test.each(["theme-first", "theme-last"] as const)(
    "%s: desktop nav visible and hamburger hidden at 1280px",
    (order) => {
      const page = mount(order);
      try {
        expect(page.desktop().display).not.toBe("none");
        expect(page.hamburger().display).toBe("none");
      } finally {
        page.close();
      }
    },
  );

  test.each(["theme-first", "theme-last"] as const)("%s: dropdown content has no transform", (order) => {
    const page = mount(order);
    try {
      const transform = page.dropdown().transform;
      expect(transform === "none" || transform === "" || transform === "matrix(1, 0, 0, 1, 0, 0)").toBe(true);
    } finally {
      page.close();
    }
  });

  test("package chrome owns the 64rem nav breakpoint and fade-only dropdown", () => {
    expect(chromeCss).toMatch(/@media \(min-width:\s*64rem\)/);
    expect(chromeCss).toContain(".sh-header");
    expect(chromeCss).toContain(".sh-nav-desktop");
    expect(chromeCss).toContain(".sh-nav-toggle");
    expect(chromeCss).toContain(".sh-dropdown-content");
    expect(chromeCss).toMatch(/@keyframes sh-fade-in/);
    expect(chromeCss).not.toMatch(/transform:\s*none/);
    expect(chromeCss).not.toContain("data-radix-popper");
    expect(themeCss).toContain(".sh-nav-desktop");
    expect(themeCss).toContain(".sh-dropdown-content");
    expect(themeCss).toContain("@layer shell-chrome");
  });

  test("generic .hidden from the package cannot sit in an unlayered sheet ahead of host responsive utilities", () => {
    const unlayeredHidden = /(?:^|})(\.hidden\{display:none\})/.exec(themeCss);
    if (unlayeredHidden) {
      const before = themeCss.slice(0, unlayeredHidden.index);
      const lastLayer = [...before.matchAll(/@layer\s+([^{]+)\{/g)].at(-1);
      expect(lastLayer, "package .hidden must live in a cascade layer").toBeTruthy();
      const name = lastLayer![1].trim();
      expect(name).not.toBe("utilities");
    }
  });

  test("Hauptmenue and dropdown markup use namespaced chrome classes", () => {
    const html = renderToStaticMarkup(
      <Hauptmenue
        aktuelleApp="analyse"
        auth="guest"
        wordmark="Demo"
        includeBrand={false}
        onFahrplan={() => {}}
        kontoHref="/k"
        shopHref="/s"
        loginHref="/login"
        preiseHref="https://www.example/preise"
        tarif={null}
        tankStatus="loading"
        onLogout={() => {}}
      />,
    );
    expect(html).toContain("sh-header");
    expect(html).toContain("sh-nav-desktop");
    expect(html).toContain("sh-nav-toggle");
    expect(html).toContain("data-nav-desktop");
    expect(html).toContain("data-nav-toggle");
    const dropdownSrc = readFileSync(resolve(dir, "ui/dropdown-menu.tsx"), "utf8");
    expect(dropdownSrc).toContain("sh-dropdown-content");
    expect(dropdownSrc).not.toContain("animate-in");
    expect(dropdownSrc).not.toContain("zoom-in-95");
  });
});
