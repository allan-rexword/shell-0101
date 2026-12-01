import { expect, test, type Locator, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const shotDir = process.env.E2E_SCREENSHOT_DIR ?? resolve("test-results");

function boxOverlapX(a: { x: number; width: number }, b: { x: number; width: number }) {
  return a.x < b.x + b.width && b.x < a.x + a.width;
}

async function shot(page: Page, name: string) {
  mkdirSync(shotDir, { recursive: true });
  await page.screenshot({ path: resolve(shotDir, name), fullPage: true });
}

async function assertUnderTrigger(page: Page, trigger: Locator, content: Locator) {
  const t = await trigger.boundingBox();
  const c = await content.boundingBox();
  expect(t).toBeTruthy();
  expect(c).toBeTruthy();
  if (!t || !c) return;
  expect(boxOverlapX(t, c), `content x=${c.x} w=${c.width} vs trigger x=${t.x} w=${t.width}`).toBe(true);
  expect(c.y).toBeGreaterThanOrEqual(t.y + t.height - 2);
  expect(c.y).toBeLessThan(t.y + t.height + 24);
}

test.describe("host Tailwind v4 + theme.css after", () => {
  test("1920 and 1280: one-line header, dropdowns under triggers", async ({ page }) => {
    await page.goto("/");
    for (const width of [1920, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const header = page.locator("[data-shell-header]");
      const brand = page.locator(".sh-brand");
      const nav = page.locator("[data-nav-desktop]");
      await expect(header).toBeVisible();
      await expect(nav).toBeVisible();
      const headerBox = await header.boundingBox();
      const brandBox = await brand.boundingBox();
      const navBox = await nav.boundingBox();
      expect(headerBox).toBeTruthy();
      expect(brandBox).toBeTruthy();
      expect(navBox).toBeTruthy();
      expect(headerBox!.height, `header height at ${width}`).toBeLessThan(56);
      expect(Math.abs(brandBox!.y - navBox!.y)).toBeLessThan(8);
      expect(navBox!.x).toBeGreaterThan(brandBox!.x + brandBox!.width - 1);
      await expect(page.locator("[data-nav-toggle]")).toBeHidden();
      await expect(page.locator("[data-nav-toggle]")).toHaveCount(1);
      await shot(page, `header-${width}.png`);

      await page.locator("[data-app-wechseln]").click();
      const appMenu = page.locator("[role='menu']").last();
      await expect(appMenu).toBeVisible();
      await assertUnderTrigger(page, page.locator("[data-app-wechseln]"), appMenu);
      await expect(appMenu.getByText("Vorbereiten und verbessern")).toBeVisible();
      await expect(appMenu.getByText("Self-Publishing")).toBeVisible();
      await expect(appMenu.getByText("Verlag suchen")).toBeVisible();
      await expect(appMenu.getByText("Extras")).toBeVisible();
      await expect(appMenu.getByText("X-Ray Gutachten")).toBeVisible();
      await expect(appMenu.getByText("Textbuddy Editor")).toBeVisible();
      await expect(appMenu.getByText("Veröffentlichung")).toBeVisible();
      await shot(page, `apps-dropdown-${width}.png`);
      await page.keyboard.press("Escape");
      await expect(appMenu).toBeHidden();

      await page.locator("[data-nav-key='konto']").click();
      const kontoMenu = page.locator("[role='menu']").last();
      await expect(kontoMenu).toBeVisible();
      await assertUnderTrigger(page, page.locator("[data-nav-key='konto']"), kontoMenu);
      await expect(kontoMenu.getByText("Hobby")).toBeVisible();
      await expect(kontoMenu.locator("[data-konto-stand]")).toContainText("Zeichen");
      await expect(kontoMenu.getByText("Guthaben", { exact: true })).toHaveCount(0);
      await shot(page, `konto-dropdown-${width}.png`);
      await page.keyboard.press("Escape");
    }
  });

  test("konto tank without a plan and Fahrplan visibility", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 900 });
    await page.goto("/?stand=kein-tarif");
    await page.locator("[data-nav-key='konto']").click();
    const keinTarif = page.locator("[role='menu']").last();
    await expect(keinTarif.getByText("Kein aktiver Tarif")).toBeVisible();
    await expect(keinTarif.locator("[data-konto-stand]")).toContainText("50.000 Zeichen");
    await expect(keinTarif.getByText("Guthaben", { exact: true })).toHaveCount(0);
    await shot(page, "konto-dropdown-kein-tarif-1920.png");
    await page.keyboard.press("Escape");
    await expect(keinTarif).toBeHidden();
    await expect(page.locator("[data-nav-desktop] [data-nav-key='fahrplan']")).toBeVisible();
    await shot(page, "fahrplan-nav-sichtbar-1920.png");

    await page.goto("/?fahrplan=0");
    await expect(page.locator("[data-nav-desktop] [data-nav-key='fahrplan']")).toHaveCount(0);
    await shot(page, "fahrplan-nav-ausgeblendet-1920.png");

    await page.goto("/?panel=fahrplan");
    const panel = page.locator("[data-fahrplan-panel]");
    await expect(panel).toBeVisible();
    await expect(panel.getByText("Textbuddy Editor")).toBeVisible();
    await expect(panel.getByText("Vorbereiten und verbessern")).toBeVisible();
    mkdirSync(shotDir, { recursive: true });
    await panel.screenshot({ path: resolve(shotDir, "fahrplan-panel-1920.png") });
  });

  test("375: exactly one hamburger, desktop nav hidden, one-line bar", async ({ page }) => {
    await page.goto("/");
    await page.setViewportSize({ width: 375, height: 800 });
    const header = page.locator("[data-shell-header]");
    const brand = page.locator(".sh-brand");
    const nav = page.locator("[data-nav-desktop]");
    const toggle = page.locator("[data-nav-toggle]");
    await expect(nav).toBeHidden();
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveCount(1);
    const headerBox = await header.boundingBox();
    const brandBox = await brand.boundingBox();
    const toggleBox = await toggle.boundingBox();
    expect(headerBox!.height).toBeLessThan(56);
    expect(Math.abs(brandBox!.y - toggleBox!.y)).toBeLessThan(16);
    await shot(page, "header-375.png");
  });
});
