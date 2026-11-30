import { QueryClient } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { resolveShellEnv } from "./config";
import { Hauptmenue } from "./hauptmenue/Hauptmenue";
import { ShellProvider } from "./provider";
import { testShellConfig } from "./test/fixture-apps";

describe("SSR", () => {
  it("renders Hauptmenue inside ShellProvider without touching window", () => {
    const html = renderToString(
      <ShellProvider config={testShellConfig()} queryClient={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <Hauptmenue />
      </ShellProvider>,
    );
    expect(html).toContain("Hauptnavigation");
  });

  it("resolveShellEnv without window input is live", () => {
    expect(resolveShellEnv({})).toBe("live");
  });
});
