import { expect, test } from "vitest";
import { validCaseId, CASE_ID_PATTERN } from "./case-id";
import { kaufRueckkehrHref } from "./kauf-sync";
import { rueckkehrUrl } from "./rueckkehr";
import { kaufOptionen } from "./berechnung";
import { kassenUrl } from "./kasse";

test("CASE_ID_PATTERN akzeptiert alphanumerisch plus _ und -, max. 64", () => {
  expect(validCaseId("88781")).toBe("88781");
  expect(validCaseId("fall_12-AB")).toBe("fall_12-AB");
  expect(validCaseId("a".repeat(64))).toHaveLength(64);
  expect(validCaseId("a".repeat(65))).toBeUndefined();
  expect(validCaseId("../evil")).toBeUndefined();
  expect(validCaseId("")).toBeUndefined();
  expect(CASE_ID_PATTERN.test("ok_id-1")).toBe(true);
});

test("kaufRueckkehrHref setzt sgo_case nur bei gültiger ID", () => {
  const mit = kaufRueckkehrHref("https://editor.example", "style", "88781");
  expect(mit).toBe("https://editor.example/kauf-rueckkehr?sgo_kauf=1&sgo_aktion=style&sgo_case=88781");
  const ohne = kaufRueckkehrHref("https://editor.example", "style", "../x");
  expect(ohne).toBe("https://editor.example/kauf-rueckkehr?sgo_kauf=1&sgo_aktion=style");
  expect(new URL(ohne).searchParams.has("sgo_case")).toBe(false);
});

test("rueckkehrUrl und Kasse übernehmen sgo_case", () => {
  const ret = rueckkehrUrl("https://editor.example/intern?fall=88781", "correct", "88781");
  expect(ret).toContain("sgo_case=88781");
  const option = kaufOptionen({ fehlbetrag: 2408 })[0];
  expect(kassenUrl(option, "https://shop-stage.example", "EUR", ret)).toContain(encodeURIComponent("sgo_case=88781"));
});