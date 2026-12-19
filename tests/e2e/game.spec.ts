import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const SHOT_DIR =
  'C:\\Users\\chinmoy\\.gemini\\antigravity\\brain\\5442ebd3-0d8e-4fb4-a315-3899df307148\\scratch\\screenshots';

test.describe('Turbo Tropics: Mayhem Racing — Full E2E QA & Visual Audit', () => {
  test('Startup, Menu, Garage, Track Select, Settings, Full 1-Lap Race to Podium & Reload Persistence', async ({
    page,
  }) => {
    mkdirSync(SHOT_DIR, { recursive: true });
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => consoleErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto('/');

    // 1. Startup ambient / reveal appears with Skip Intro button
    const skipBtn = page.getByTestId('skip-intro-btn');
    await expect(skipBtn).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SHOT_DIR, '01-startup-intro.png') });
    await skipBtn.click();

    // 2. Loading screen -> Main Menu
    await page.screenshot({ path: path.join(SHOT_DIR, '02-loading-screen.png') });

    const mainMenu = page.getByTestId('main-menu');
    await expect(mainMenu).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('webgl-canvas-host').locator('canvas')).toBeVisible();
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(SHOT_DIR, '03-main-menu.png') });

    // Rev showcase vehicle
    await page.getByTestId('rev-engine-btn').click();
    await page.waitForTimeout(200);

    // 3. Open Garage, inspect Vehicles & Upgrades, then Drivers
    await page.getByTestId('open-garage-btn').click();
    await expect(page.getByTestId('garage-modal')).toBeVisible();
    await page.getByTestId('upgrade-engine').click();
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(SHOT_DIR, '04-garage-vehicles.png') });
    await page.getByTestId('garage-tab-drivers').click();
    await page.getByTestId('select-driver-mira').click();
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(SHOT_DIR, '05-garage-drivers.png') });
    await page.getByTestId('close-garage-btn').click();
    await expect(page.getByTestId('menu-coins')).toContainText('150'); // 250 - 100

    // 4. Open Settings, test FX Quality toggle exclusivity & audio controls
    await page.getByTestId('open-settings-btn').click();
    await expect(page.getByTestId('settings-modal')).toBeVisible();
    await page.getByTestId('fx-quality-medium').click();
    await expect(page.getByTestId('fx-quality-medium')).toHaveClass(/bg-cyan-400/);
    await expect(page.getByTestId('fx-quality-high')).not.toHaveClass(/bg-cyan-400/);
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(SHOT_DIR, '06-settings.png') });
    await page.getByTestId('fx-quality-high').click();
    await page.getByTestId('close-settings-btn').click();

    // 5. Open Track Select, set 1 Lap Sprint on Coral Coast & launch race
    await page.getByTestId('open-tracks-btn').click();
    await expect(page.getByTestId('track-select-modal')).toBeVisible();
    await page.getByTestId('laps-count-1').click();
    await page.getByTestId('track-card-coral-coast').click();
    await page.getByTestId('difficulty-rookie').click();
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(SHOT_DIR, '07-track-select.png') });
    await page.getByTestId('launch-selected-track-btn').click();

    // 6. Race Intro -> Screenshot -> Skip -> Countdown -> Screenshot -> Racing
    await expect(page.getByTestId('race-intro-overlay')).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(SHOT_DIR, '08-race-intro.png') });
    await page.getByTestId('skip-race-intro-btn').click();

    await expect(page.getByTestId('countdown-value')).toBeVisible();
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(SHOT_DIR, '09-race-countdown.png') });

    // Wait for race countdown to finish
    await page.waitForFunction(
      () => {
        const t = (window as unknown as { __TURBO_TROPICS_TELEMETRY__?: { screen: string } })
          .__TURBO_TROPICS_TELEMETRY__;
        return t && t.screen === 'racing';
      },
      { timeout: 10_000 }
    );

    // 7. Drive with keyboard (throttle + steer + nitro + drift) & capture live action screenshot
    await page.keyboard.down('KeyW');
    await page.keyboard.down('KeyN');
    await page.waitForTimeout(1100);
    await page.keyboard.down('KeyA');
    await page.keyboard.down('Space');
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(SHOT_DIR, '10-active-race-nitro-drift.png') });
    await page.keyboard.up('Space');
    await page.keyboard.up('KeyA');
    await page.keyboard.up('KeyN');
    await page.keyboard.up('KeyW');

    const telemetry = await page.evaluate(() => {
      return (
        window as unknown as {
          __TURBO_TROPICS_TELEMETRY__?: {
            speedKmh: number;
            fps: number;
            frameTimeMs: number;
            drawCalls: number;
            triangles: number;
            totalLaps: number;
          };
        }
      ).__TURBO_TROPICS_TELEMETRY__;
    });
    expect(telemetry).toBeTruthy();
    expect(telemetry!.speedKmh).toBeGreaterThan(35);
    expect(telemetry!.fps).toBeGreaterThan(5);
    expect(telemetry!.totalLaps).toBe(1);
    console.log('PERF_TELEMETRY:', JSON.stringify(telemetry));

    // 8. Pause Modal + Screenshot + Resume
    await page.getByTestId('hud-pause-btn').click();
    await expect(page.getByTestId('pause-modal')).toBeVisible();
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(SHOT_DIR, '11-pause-modal.png') });
    await page.getByTestId('resume-race-btn').click();
    await expect(page.getByTestId('pause-modal')).toBeHidden();

    // 9. Drive full 1-Lap race with real keyboard steering -> Finish -> Slow-Mo -> 3D Podium & Victory Overlay!
    await page.keyboard.down('KeyW');
    const raceDeadline = Date.now() + 85_000;
    let reachedPodium = false;
    let currentDir: 'left' | 'right' | 'straight' = 'straight';
    while (Date.now() < raceDeadline) {
      const state = await page.evaluate(() => {
        return (
          window as unknown as {
            __TURBO_TROPICS_TELEMETRY__?: {
              screen: string;
              qaSteerHint?: number;
              heldPowerUp: string | null;
              specialCharge: number;
              nitro: number;
            };
          }
        ).__TURBO_TROPICS_TELEMETRY__;
      });
      if (!state) break;
      if (state.screen === 'podium') {
        reachedPodium = true;
        break;
      }
      const err = state.qaSteerHint ?? 0;
      if (err > 0.08 && currentDir !== 'left') {
        await page.keyboard.up('KeyD');
        await page.keyboard.down('KeyA');
        currentDir = 'left';
      } else if (err < -0.08 && currentDir !== 'right') {
        await page.keyboard.up('KeyA');
        await page.keyboard.down('KeyD');
        currentDir = 'right';
      } else if (Math.abs(err) <= 0.08 && currentDir !== 'straight') {
        await page.keyboard.up('KeyA');
        await page.keyboard.up('KeyD');
        currentDir = 'straight';
      }
      if (state.nitro > 30 && Math.abs(err) < 0.2) {
        await page.keyboard.down('KeyN');
      } else {
        await page.keyboard.up('KeyN');
      }
      if (state.heldPowerUp) {
        await page.keyboard.press('KeyF');
      }
      if (state.specialCharge >= 100) {
        await page.keyboard.press('KeyQ');
      }
      await page.waitForTimeout(160);
    }
    await page.keyboard.up('KeyA');
    await page.keyboard.up('KeyD');
    await page.keyboard.up('KeyN');
    await page.keyboard.up('KeyW');

    expect(reachedPodium).toBe(true);
    await expect(page.getByTestId('victory-overlay')).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SHOT_DIR, '14-victory-podium.png') });

    // Test Inspect 3D Podium toggle & Copy Result Summary
    await page.getByTestId('copy-result-btn').click();
    await page.getByRole('button', { name: 'Inspect 3D Podium' }).click();
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(SHOT_DIR, '15-podium-3d-view.png') });
    await page.getByRole('button', { name: 'Show Results Card' }).click();
    await page.getByTestId('podium-menu-btn').click();
    await expect(mainMenu).toBeVisible({ timeout: 10_000 });

    // Verify coins increased after finishing race!
    const coinsTextAfter = await page.getByTestId('menu-coins').innerText();
    const coinsAfter = Number(coinsTextAfter.replace(/[^0-9]/g, ''));
    expect(coinsAfter).toBeGreaterThan(150);

    // 10. Fresh Reload Persistence Check (short repeat startup!)
    await page.reload();
    await expect(page.getByTestId('main-menu')).toBeVisible({ timeout: 20_000 });
    const coinsReloadText = await page.getByTestId('menu-coins').innerText();
    expect(Number(coinsReloadText.replace(/[^0-9]/g, ''))).toBe(coinsAfter);

    expect(consoleErrors).toEqual([]);
  });

  test('Mobile Viewport Layout & On-Screen Touch Controls', async ({ page }) => {
    mkdirSync(SHOT_DIR, { recursive: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    const skipBtn = page.getByTestId('skip-intro-btn');
    if (await skipBtn.isVisible().catch(() => false)) {
      await skipBtn.click();
    }
    await expect(page.getByTestId('main-menu')).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(SHOT_DIR, '12-mobile-menu.png') });

    // Launch quick race and verify touch controls appear without overflow
    await page.getByTestId('play-race-btn').click();
    await page.getByTestId('skip-race-intro-btn').click();

    await page.waitForFunction(
      () => {
        const t = (window as unknown as { __TURBO_TROPICS_TELEMETRY__?: { screen: string } })
          .__TURBO_TROPICS_TELEMETRY__;
        return t && t.screen === 'racing';
      },
      { timeout: 10_000 }
    );

    await expect(page.getByTestId('mobile-touch-controls')).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SHOT_DIR, '13-mobile-racing.png') });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow).toBe(false);
  });
});
