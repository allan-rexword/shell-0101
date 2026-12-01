import { expect, test, type Locator, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const shotDir = process.env.E2E_SCREENSHOT_DIR ?? resolve("test-results");

function boxOverlapX(a: { x: number; width: number }, b: { x: number; width: number }) {
  return a.x < b.x + b.width && b.x < a.x + a.width;
}

async function shot(page: Page, name: string, fullPage = true) {
  mkdirSync(shotDir, { recursive: true });
  await page.screenshot({ path: resolve(shotDir, name), fullPage });
}

async function shotEl(el: Locator, name: string) {
  mkdirSync(shotDir, { recursive: true });
  await el.screenshot({ path: resolve(shotDir, name) });
}

function isMobile(width: number) {
  return width < 1024;
}

async function waitSheetSettled(page: Page) {
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect
    .poll(async () => {
      const box = await dialog.boundingBox();
      return Boolean(box && box.x < 120 && box.width > 200 && box.height > 200);
    })
    .toBe(true);
  return dialog;
}

async function openMobile(page: Page) {
  const toggle = page.locator("[data-nav-toggle]");
  const nav = page.getByLabel("Mobilnavigation");
  await expect(toggle).toBeVisible();
  if (!(await nav.getByText("App wechseln").isVisible())) await toggle.click();
  await waitSheetSettled(page);
  await expect(nav.getByText("App wechseln")).toBeVisible();
  return nav;
}

async function appsTrigger(page: Page, width: number) {
  if (isMobile(width)) {
    const nav = await openMobile(page);
    return nav.locator("[data-app-wechseln]");
  }
  return page.locator("[data-nav-desktop] [data-app-wechseln]");
}

async function kontoTrigger(page: Page, width: number) {
  if (isMobile(width)) {
    const nav = await openMobile(page);
    return nav.locator("[data-nav-key='konto']");
  }
  return page.locator("[data-nav-desktop] [data-nav-key='konto']");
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

function assertSingleLine(box: { height: number } | null, label: string) {
  expect(box, label).toBeTruthy();
  expect(box!.height, label).toBeLessThan(24);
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

      const appsBtn = await appsTrigger(page, width);
      await appsBtn.click();
      const appMenu = page.locator("[role='menu']").last();
      await expect(appMenu).toBeVisible();
      await assertUnderTrigger(page, appsBtn, appMenu);
      await expect(appMenu.getByText("Vorbereiten und verbessern")).toBeVisible();
      await expect(appMenu.getByText("Self-Publishing")).toBeVisible();
      await expect(appMenu.getByText("Verlag suchen")).toBeVisible();
      await expect(appMenu.getByText("Extras")).toBeVisible();
      await expect(appMenu.getByText("Textbuddy Editor")).toBeVisible();
      await expect(appMenu.getByText("In Buchhandlungen und Online-Shops")).toBeVisible();
      await expect(appMenu.getByText("veröffentlichen")).toHaveCount(0);
      await shot(page, `apps-dropdown-${width}.png`);
      await page.keyboard.press("Escape");
      await expect(appMenu).toBeHidden();

      const kontoBtn = await kontoTrigger(page, width);
      await kontoBtn.click();
      const kontoMenu = page.locator("[role='menu']").last();
      await expect(kontoMenu).toBeVisible();
      await assertUnderTrigger(page, kontoBtn, kontoMenu);
      await expect(kontoMenu.getByText("Hobby")).toBeVisible();
      await expect(kontoMenu.locator("[data-konto-stand]")).toContainText("Zeichen");
      await expect(kontoMenu.getByText("Guthaben", { exact: true })).toHaveCount(0);
      await shot(page, `konto-dropdown-${width}.png`);
      await page.keyboard.press("Escape");
    }
  });

  test("konto, apps, Fahrplan at 1920, 1280 and 375", async ({ page }) => {
    test.setTimeout(90_000);
    for (const width of [1920, 1280, 375]) {
      const height = width === 375 ? 812 : 900;
      await page.setViewportSize({ width, height });

      await page.goto("/");
      if (isMobile(width)) {
        await expect(page.locator("[data-nav-desktop]")).toBeHidden();
        await expect(page.locator("[data-nav-toggle]")).toBeVisible();
      }

      const appsBtn = await appsTrigger(page, width);
      await appsBtn.click();
      const appMenu = page.locator("[role='menu']").last();
      await expect(appMenu).toBeVisible();
      const editor = appMenu.getByText("Textbuddy Editor");
      await expect(editor).toBeVisible();
      assertSingleLine(await editor.boundingBox(), `Textbuddy Editor at ${width}`);
      await expect(appMenu.getByText("Vorbereiten und verbessern")).toBeVisible();
      await expect(appMenu.getByText("Self-Publishing")).toBeVisible();
      await expect(appMenu.getByText("Verlag suchen")).toBeVisible();
      await expect(appMenu.getByText("Extras")).toBeVisible();
      const pub = appMenu.locator("[data-app-id='selfpublishing']");
      await pub.scrollIntoViewIfNeeded();
      await expect(pub.getByText("Veröffentlichung")).toBeVisible();
      await expect(pub.getByText("In Buchhandlungen und Online-Shops")).toBeVisible();
      await expect(pub.getByText("veröffentlichen")).toHaveCount(0);
      const menuBox = await appMenu.boundingBox();
      expect(menuBox, `apps menu in viewport at ${width}`).toBeTruthy();
      expect(menuBox!.x).toBeGreaterThanOrEqual(-1);
      expect(menuBox!.x + menuBox!.width).toBeLessThanOrEqual(width + 1);
      await shot(page, `apps-dropdown-${width}.png`, !isMobile(width));
      await shotEl(appMenu, `apps-dropdown-el-${width}.png`);
      await page.keyboard.press("Escape");
      await expect(appMenu).toBeHidden();

      const kontoBtn = await kontoTrigger(page, width);
      await kontoBtn.click();
      const kontoMenu = page.locator("[role='menu']").last();
      await expect(kontoMenu).toBeVisible();
      await expect(kontoMenu.getByText("Hobby")).toBeVisible();
      await expect(kontoMenu.locator("[data-konto-stand]")).toContainText("Zeichen");
      await shot(page, `konto-hobby-${width}.png`, !isMobile(width));
      await page.keyboard.press("Escape");
      await expect(kontoMenu).toBeHidden();

      await page.goto("/?stand=kein-tarif");
      const kontoKein = await kontoTrigger(page, width);
      await kontoKein.click();
      const keinMenu = page.locator("[role='menu']").last();
      await expect(keinMenu.getByText("Kein aktiver Tarif")).toBeVisible();
      await expect(keinMenu.locator("[data-konto-stand]")).toContainText("50.000 Zeichen");
      await shot(page, `konto-kein-tarif-${width}.png`, !isMobile(width));
      await page.keyboard.press("Escape");
      await expect(keinMenu).toBeHidden();

      await page.goto("/");
      const navOn = isMobile(width) ? await openMobile(page) : page.locator("[data-nav-desktop]");
      await expect(navOn.locator("[data-nav-key='fahrplan']")).toBeVisible();
      if (isMobile(width)) {
        const sheet = await waitSheetSettled(page);
        await shot(page, `fahrplan-sichtbar-${width}.png`, false);
        await shotEl(sheet, `fahrplan-sichtbar-sheet-${width}.png`);
      } else {
        await shotEl(navOn, `fahrplan-sichtbar-nav-${width}.png`);
        await shot(page, `fahrplan-sichtbar-${width}.png`);
      }

      await page.goto("/?fahrplan=0");
      let navOff: Locator;
      if (isMobile(width)) {
        await page.locator("[data-nav-toggle]").click();
        navOff = await waitSheetSettled(page);
      } else {
        navOff = page.locator("[data-nav-desktop]");
      }
      await expect(navOff.locator("[data-nav-key='fahrplan']")).toHaveCount(0);
      await expect(navOff.locator("[data-app-wechseln]")).toHaveCount(0);
      if (isMobile(width)) {
        const sheet = await waitSheetSettled(page);
        await shot(page, `fahrplan-ausgeblendet-${width}.png`, false);
        await shotEl(sheet, `fahrplan-ausgeblendet-sheet-${width}.png`);
      } else {
        await shotEl(navOff, `fahrplan-ausgeblendet-nav-${width}.png`);
        await shot(page, `fahrplan-ausgeblendet-${width}.png`);
      }
    }

    await page.setViewportSize({ width: 1920, height: 900 });
    await page.goto("/?panel=fahrplan");
    const panel = page.locator("[data-fahrplan-panel]");
    await expect(panel).toBeVisible();
    await expect(panel.getByText("Textbuddy Editor")).toBeVisible();
    await expect(panel.getByText("In Buchhandlungen und Online-Shops")).toBeVisible();
    await shotEl(panel, "fahrplan-panel-1920.png");

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/?panel=fahrplan");
    const panel375 = page.locator("[data-fahrplan-panel]");
    await expect(panel375).toBeVisible();
    await expect(panel375.getByText("Textbuddy Editor")).toBeVisible();
    await shotEl(panel375, "fahrplan-panel-375.png");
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
