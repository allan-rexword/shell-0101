import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Hauptmenue } from "./Hauptmenue";
import { supportLoaderUrl } from "./support-slot";

function docWithLinks(hrefs: string[]): Document {
  const links = hrefs.map((href) => ({ href }));
  return {
    baseURI: "https://editor.example/intern",
    querySelectorAll: () => links,
  } as unknown as Document;
}

describe("support menu slot", () => {
  it("derives the loader URL from the shared /theme/v1/ stylesheet", () => {
    expect(supportLoaderUrl(docWithLinks(["https://fonts.example/css", "https://app.example/theme/v1/brand-theme-v1.css"]))).toBe(
      "https://app.example/theme/v1/shell-support.js?v=20261225-auth2",
    );
  });

  it("keeps the origin of a stage theme stylesheet", () => {
    expect(supportLoaderUrl(docWithLinks(["https://stage.example/theme/v1/brand-theme-v1.css?v=2"]))).toBe(
      "https://stage.example/theme/v1/shell-support.js?v=20261225-auth2",
    );
  });

  it("loads nothing without a shared theme stylesheet", () => {
    expect(supportLoaderUrl(docWithLinks(["https://fonts.example/css", "/assets/styles.css"]))).toBeNull();
  });

  it("renders desktop and mobile mount points inside the header", () => {
    const html = renderToStaticMarkup(<Hauptmenue auth="user" aktuelleApp="editor" />);
    expect(html).toContain('data-shell-support-slot="desktop"');
    expect(html).toContain('data-shell-support-slot="mobile"');
    const desktopNav = html.slice(html.indexOf("data-nav-desktop"), html.indexOf("</nav>"));
    expect(desktopNav).toContain('data-shell-support-slot="desktop"');
    expect(desktopNav).toContain("data-sh-own");
  });
});
