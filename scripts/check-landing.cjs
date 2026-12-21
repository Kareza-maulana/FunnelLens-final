// Run with Bun and a seeded demo server. This check reads data and does not edit leads.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const assert = require("node:assert/strict");
const base = new URL("/", process.env.FUNNELLENS_DEMO_URL || "http://127.0.0.1:3181/").href;
const capture = process.env.FUNNELLENS_SCREENSHOTS;

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || undefined,
    headless: true,
    args: ["--disable-gpu", "--disable-background-networking"]
  });
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("response", response => {
    if (response.url().startsWith(base) && response.status() >= 400) {
      errors.push(String(response.status()) + " " + response.url());
    }
  });
  try {
    for (const width of [1440, 768, 390, 360]) {
      await page.setViewportSize({ width, height: width < 620 ? 844 : 960 });
      await page.goto(base);
      await page.locator(".hero h1").waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator(".hero h1").innerText(), "Seberapa efektif iklan Anda?\nLihat hingga closing.");
      assert.equal(await page.locator(".hero-screen img").evaluate(image => image.complete && image.naturalWidth > 0), true);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, "viewport overflow " + width);
      const tabs = page.locator(".feature-tab");
      for (let index = 0; index < await tabs.count(); index++) {
        const tab = tabs.nth(index);
        await tab.click();
        assert.equal(await tab.getAttribute("aria-selected"), "true");
        const panelId = await tab.getAttribute("aria-controls");
        await page.locator("#" + panelId).waitFor({ state: "visible" });
        assert.equal(await page.locator(".feature-panel:visible").count(), 1);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, "feature panel overflow " + width);
      }
      await tabs.first().focus();
      await page.keyboard.press("ArrowRight");
      assert.equal(await tabs.nth(1).getAttribute("aria-selected"), "true");
      await tabs.first().click();
      if (width < 620) {
        await page.locator(".menu-toggle").click();
        assert.equal(await page.locator(".menu-toggle").getAttribute("aria-expanded"), "true");
        await page.locator("#site-nav a[href='#fitur']").click();
        assert.equal(await page.locator(".menu-toggle").getAttribute("aria-expanded"), "false");
      }
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      if (capture) await page.screenshot({ path: capture + "/landing-" + width + ".png", fullPage: true, animations: "disabled" });
      console.log("Landing", width, "px OK");
    }

    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto(base);
    await page.locator(".login-link").click();
    await page.locator("#dialog #fl-login").waitFor();
    assert.equal(new URL(page.url()).pathname, "/app");
    console.log("Workspace login OK");

    await page.goto(base + "#kebocoran");
    await page.waitForURL(/\/app#kebocoran$/);
    await page.locator("#main .page-content").waitFor();
    console.log("Legacy dashboard hash OK");

    await page.goto(base);
    await page.locator(".hero-actions .button-primary").click();
    await page.waitForFunction(() => document.querySelector("#account")?.value === "act_demo_grosir" &&
      document.querySelector(".vi-trend"), { timeout: 15000 });
    assert.ok((await page.locator("#main").innerText()).includes("6.088"));
    assert.equal(new URL(page.url()).pathname, "/app");
    console.log("Langkah Grosir demo login and real metrics OK");

    await page.goto(base + "?demo=grosir#kejenuhan");
    await page.waitForURL(/\/app#kejenuhan$/);
    await page.waitForFunction(() => document.querySelector("#main")?.innerText.includes("Diskon lusinan"));
    console.log("Legacy query and deep-link OK");
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
