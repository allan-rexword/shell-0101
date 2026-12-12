import { expect, test, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { FIXTURE_APPS } from "../test/fixture-apps";

vi.mock("../ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children, ...props }) => (
    <button type="button" {...props}>
      {children}
    </button>
  ),
  DropdownMenuContent: ({ children }) => <div role="menu">{children}</div>,
}));

const { AppWechseln } = await import("./AppWechseln");

const base = {
  aktuelleApp: "analyse",
  kontext: { auftrag: "12" },
  urls: {},
  apps: FIXTURE_APPS,
};

test("native anchors do not receive caseId", () => {
  const html = renderToStaticMarkup(<AppWechseln {...base} />);
  expect(html).toContain("<a ");
  expect(html).not.toMatch(/caseid=/i);
  expect(html).not.toContain("caseId=");
});

test("groups apps with catalog headings", () => {
  const html = renderToStaticMarkup(<AppWechseln {...base} aktuelleApp="organizer" />);
  expect(html).toContain("data-app-group=\"vorbereiten\"");
  expect(html).toContain("Vorbereiten und verbessern");
  expect(html).toContain("Self-Publishing");
  expect(html).toContain("Verlag suchen");
  expect(html).toContain("Extras");
  expect(html).toContain("Gutachten (X-Ray)");
  expect(html).toContain("Textbuddy Editor");
  expect(html).toContain("Veröffentlichung");
  expect(html).toContain("In Buchhandlungen und Online-Shops");
  expect(html).not.toContain("Online-Shops veröffentlichen");
  expect(html).not.toContain("SelfPublishing");
  expect(html).not.toContain("Cover-Designer");
});

test("host Link receives caseId", () => {
  const html = renderToStaticMarkup(
    <AppWechseln
      {...base}
      link={({ href, caseId, app, children }) => (
        <a href={href} data-host-case={caseId} data-host-app={app}>
          {children}
        </a>
      )}
    />,
  );
  expect(html).toContain('data-host-case="12"');
  expect(html).toMatch(/data-host-app="/);
});
