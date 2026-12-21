// Run after npm run build. Optionally pass the live archive URL as the first argument.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import express from "express";
import { chromium } from "playwright";

const output = ".local/ui-evidence/ventback";
await mkdir(output, { recursive: true });
const server = process.argv[2] ? null :
  express().use("/oneshot-testers", express.static("dist")).listen(0, "127.0.0.1");
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  page.setDefaultTimeout(25000);
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", msg => { if (msg.type() === "error") console.error(msg.text()); });
  const button = name => page.getByRole("button", { name, exact: true });
  const dialog = page.locator("dialog");
  const switchRun = () => dialog.locator(".test-models button").last().click();
  const close = async () => {
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
  };
  const capture = name => page.screenshot({ path: output + "/" + name + ".jpg" });
  const url = process.argv[2] || `http://127.0.0.1:${server.address().port}/oneshot-testers/`;
  await page.goto(url + "?view=others&type=3d");
  const cards = page.locator(".results-3d section");
  assert.equal(await cards.count(), 2);
  assert.match(await cards.first().innerText(), /GPT-6.3 Astra · many subagents on high/);
  assert.match(await cards.last().innerText(), /GPT-6.3 Astra · single thread extra high/);
  await page.locator("section img").evaluateAll(images => Promise.all(images.map(i => i.decode())));
  await capture("desktop");
  const begin = button("View in 3D").first();
  await begin.focus();
  await page.keyboard.press("Enter");
  for (const slug of ["team", "solo"]) {
    if (slug === "solo") await switchRun();
    await button("Pause").waitFor();
    const canvas = dialog.locator("canvas");
    const first = await canvas.screenshot();
    await button("Pause").click();
    const paused = await canvas.screenshot();
    assert(!first.equals(paused), "Model did not animate");
    await capture(slug);
    await canvas.press("ArrowRight");
    const turned = await canvas.screenshot();
    assert(!paused.equals(turned), "Arrow keys did not rotate");
    const box = await canvas.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, -250);
    await page.waitForTimeout(300);
    const zoomed = await canvas.screenshot();
    assert(!turned.equals(zoomed), "Wheel did not zoom");
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * .7, box.y + box.height * .6, { steps: 4 });
    await page.mouse.up();
    assert(!zoomed.equals(await canvas.screenshot()), "Drag did not rotate");
    await button("Reset view").click();
    if (slug === "solo") {
      for (const [width, height] of [[390,844],[844,390]]) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(350);
        assert((await canvas.boundingBox()).height > 140);
        await capture(slug + width);
      }
    }
    await button("Play").click();
    console.log("Animated and manipulated", slug);
  }
  await close();
  assert(await begin.evaluate(node => node === document.activeElement));
  await page.setViewportSize({ width: 390, height: 844 });
  await capture("mobile");
  for (const name of ["Movie", "Before & after", "Compare movies"]) {
    await button(name).first().click();
    for (let i=0; i<(name === "Compare movies" ? 1 : 2); i++) {
      if (i) await switchRun();
      await page.waitForFunction(() => document.querySelector("video")?.currentTime > 0);
      assert.equal(await dialog.locator("video").evaluate(v => v.duration), 6);
    }
    await close();
  }
  for (const target of [cards.first().locator(".test-art"), button("All angles").first()]) {
    await target.click();
    await dialog.locator("img").evaluate(i => i.decode());
    await switchRun();
    await dialog.locator("img").evaluate(i => i.decode());
    await close();
  }
  await page.getByRole("searchbox").fill("single thread");
  assert.equal(await cards.count(), 1);
  assert.match(await cards.first().innerText(), /single thread extra high/);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.evaluate(() => document.documentElement.style.fontSize = "24px");
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);
  console.log("PASS Ventback: both GLBs, five movies, four stills, filtering, resizing and focus");
} finally {
  await browser.close();
  server?.closeAllConnections();
  server?.close();
}
