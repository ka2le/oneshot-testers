// Run after npm run build. Exercise the real files and the GitHub Pages base path.
import assert from "node:assert/strict";
import express from "express";
import { chromium } from "playwright";
import { readCatalog } from "../scripts/catalog.mjs";

const server = express().use("/oneshot-testers", express.static("dist")).listen(0, "127.0.0.1");
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 850 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const button = (name) => page.getByRole("button", { name, exact: true });
  const category = (name) => page.getByRole("navigation", { name: "Test category" })
    .getByRole("button", { name, exact: true }).click();
  const url = `http://127.0.0.1:${server.address().port}/oneshot-testers/`;
  await page.goto(url);
  await page.getByRole("searchbox").fill("Lane Tap");
  const games = (await readCatalog()).filter((item) => item.file.startsWith("benchmark-01/"));
  assert.equal(games.length, 4);
  const more = page.locator(".card .more");
  if (await more.count()) await more.first().click();
  for (const game of games) {
    assert.equal(game.game, "Lane Tap");
    assert.equal(await page.locator(`a.build[href="${new URL("games/" + game.file, url).pathname}"]`).count(), 1);
  }
  await button("Others").focus();
  await page.keyboard.press("Enter");
  await page.waitForURL(/view=others/);
  assert.equal(await page.locator(".test").count(), 9);
  assert.equal(await page.locator(".test-credit").count(), 34);
  for (const task of await page.locator(".test").all()) {
    await task.getByRole("button", { name: /Prompt/ }).click();
    assert((await task.locator(".test-prompt:visible").innerText()).length > 300);
  }
  await category("SVG");
  assert.equal(await page.locator(".test-art").count(), 8);
  await page.locator(".test-art img").evaluateAll((images) =>
    Promise.all(images.map((img) => { img.loading = "eager"; return img.decode(); })));
  const art = page.locator(".test-art").first();
  await art.focus();
  await page.keyboard.press("Enter");
  await page.locator("dialog .test-models button").last().click();
  await page.setViewportSize({ width: 844, height: 390 });
  assert.match(await page.locator("dialog img").getAttribute("alt"), /Luna/);
  await button("Close").click();
  await page.locator("dialog").waitFor({ state: "detached" });
  assert(await art.evaluate((node) => node === document.activeElement));
  await page.setViewportSize({ width: 390, height: 844 });
  await category("Sound");
  await button("Games").click();
  assert.equal(await page.getByRole("searchbox").inputValue(), "Lane Tap");
  await button("Others").click();
  await page.waitForURL(/view=others&type=audio/);
  await page.reload();
  await page.locator("audio[controls]").first().waitFor();
  assert.equal(await page.locator("audio").count(), 16);
  for (const audio of await page.locator("audio[controls]").all()) {
    assert.equal(await audio.evaluate(async (el) => { await el.play(); return el.duration; }), 120);
    assert.equal(await page.locator("audio").evaluateAll((els) => els.filter((el) => !el.paused).length), 1);
  }
  for (const effect of await page.locator(".test-effects button").all()) {
    await effect.click();
    await effect.evaluate((el) => {
      const sound = el.previousElementSibling;
      if (sound.readyState >= 2) return;
      return new Promise((resolve, reject) => {
        sound.onloadeddata = resolve;
        sound.onerror = () => reject(new Error(sound.src));
      });
    });
  }
  assert(await page.locator("audio[controls]").evaluateAll((els) => els.every((el) => el.paused)));
  await page.locator(".source-link").first().click();
  await page.locator("dialog pre").filter({ hasText: "import" }).waitFor();
  await page.keyboard.press("Escape");
  await category("Code");
  for (const task of await page.locator(".test").all()) {
    for (const model of await task.locator(".test-models button").all()) {
      await model.click();
      await task.locator("pre").filter({ hasText: "export" }).waitFor();
      const src = await task.locator(".test-source a").getAttribute("href");
      assert.equal(await task.locator("code").textContent(), await (await page.request.get(new URL(src, url).href)).text());
    }
  }
  await category("UI");
  const links = await page.locator(".test-launch").evaluateAll((a) => a.map((link) => link.href));
  assert.equal(links.length, 8);
  for (const game of games) assert(links.includes(url + "games/" + game.file));
  for (const href of links) {
    const preview = await browser.newPage();
    preview.on("pageerror", (error) => errors.push(href + " " + error.message));
    assert((await preview.goto(href)).ok());
    assert(await preview.locator("body").isVisible());
    await preview.close();
  }
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    await page.evaluate(() => document.documentElement.style.fontSize = "24px");
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await page.getByRole("searchbox").fill("Terra");
  assert.equal(await page.locator(".test-launch").count(), 2);
  assert.deepEqual(errors, []);
  console.log("PASS Others: prompts, SVGs, audio, code, UI launches, game links, focus, filters and resizing");
} finally {
  await browser.close();
  server.closeAllConnections();
  server.close();
}
