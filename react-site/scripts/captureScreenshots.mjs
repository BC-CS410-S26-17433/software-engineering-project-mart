// Capture marketing screenshots for the README by driving the running dev server.
// Usage:
//   npm install --no-save playwright
//   npx playwright install chromium
//   node scripts/captureScreenshots.mjs        # requires `npm run dev` already running on :5173
//
// This script is intentionally not a permanent dependency. It is only used to
// regenerate docs/screenshots/*.png when the UI changes.

import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..', 'docs', 'screenshots');
const BASE_URL = process.env.LINGUAPLAY_URL ?? 'http://127.0.0.1:5173/';
const VIEWPORT = { width: 1280, height: 900 };

async function shoot(page, name) {
  const file = path.join(OUT_DIR, name);
  await page.waitForTimeout(250);
  await page.screenshot({ path: file, fullPage: false });
  console.log(`  ✓ ${name}`);
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });

  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1 });
  const page = await context.newPage();

  console.log(`Capturing to ${OUT_DIR}`);
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });

  // 1. Start screen (signed out)
  await page.getByRole('heading', { name: /LinguaPlay/i }).waitFor();
  await shoot(page, '01-start-screen.png');

  // 2. Auth screen
  await page.getByRole('button', { name: /sign in \/ sign up/i }).click();
  await page.getByRole('heading', { name: /LinguaPlay/i }).waitFor();
  await page.getByLabel(/^username$/i).waitFor();
  await shoot(page, '02-auth-screen.png');

  // Continue as guest, then start a session
  await page.getByRole('button', { name: /continue as guest/i }).click();
  await page.getByRole('button', { name: /start learning/i }).click();

  // 3. Deck select
  await page.getByRole('heading', { name: /select a deck/i }).waitFor();
  // Use a taller viewport for deck select so all six cards fit.
  await page.setViewportSize({ width: 1280, height: 1400 });
  await page.waitForTimeout(200);
  await shoot(page, '03-deck-select.png');
  await page.setViewportSize(VIEWPORT);

  // 4. Gameplay (Spanish Beginner)
  await page.getByRole('button', { name: /spanish beginner/i }).first().click();
  await page.waitForSelector('h1');
  await shoot(page, '04-gameplay.png');

  // 5. Pause overlay
  const pauseBtn = page.getByRole('button', { name: /pause/i });
  if (await pauseBtn.isVisible().catch(() => false)) {
    await pauseBtn.click();
    await page.getByRole('heading', { name: /paused/i }).waitFor();
    await shoot(page, '05-pause-overlay.png');
    await page.getByRole('button', { name: /resume/i }).click();
  }

  // 6. Results screen — answer all rounds (correct or not) and let the
  //    last-round handler advance to the results screen.
  const answerImages = page.locator('button[aria-label^="Answer option:"]');
  for (let safety = 0; safety < 60; safety += 1) {
    const heading = await page.locator('h1').first().textContent();
    if (heading && /session complete/i.test(heading)) break;
    const count = await answerImages.count();
    if (count > 0) {
      // Click the first answer; whether it is right or wrong doesn't matter
      // for the screenshot — we just need to reach the results screen.
      await answerImages.first().click();
      // Wait for the auto-advance (~900ms in handleAnswer) or for a manual
      // "Next Question" / "See Results" button.
      await page.waitForTimeout(1100);
    } else {
      await page.waitForTimeout(200);
    }
  }

  await page.getByRole('heading', { name: /session complete/i }).waitFor({ timeout: 5000 });
  // The results screen has a tall answer-review section; capture full page.
  await page.setViewportSize({ width: 1280, height: 1600 });
  await page.waitForTimeout(200);
  await shoot(page, '06-results.png');
  await page.setViewportSize(VIEWPORT);

  // 7. Settings screen — go back, then open settings from the deck-select
  //    screen's gear button.
  await page.getByRole('button', { name: /play again/i }).click();
  await page.getByRole('button', { name: /start learning/i }).click();
  await page.getByRole('button', { name: /settings/i }).click();
  await page.getByRole('heading', { name: /settings/i }).waitFor();
  await shoot(page, '07-settings.png');

  await browser.close();
  console.log('Done.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
