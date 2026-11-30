import { expect, test } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { FahrplanPanel } from "./FahrplanPanel";

test("closed panel renders nothing so the shell can SSR without a case", () => {
  const html = renderToStaticMarkup(
    <FahrplanPanel open={false} onOpenChange={() => {}} orderId={null} fetchFahrplan={async () => ({})} />,
  );
  expect(html).toBe("");
});
