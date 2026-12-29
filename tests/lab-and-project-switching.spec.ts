import { test, expect, Page } from "@playwright/test";

const BASE_URL = "http://localhost:5173/";

async function login(page: Page) {
  await page.goto(BASE_URL);
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await page.getByRole("button", { name: /Sign in/ }).click();
  await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeVisible();
}

async function openLab(page: Page) {
  await page.getByRole("button", { name: "Lab", exact: true }).click();
  await expect(page.locator(".lab-workspace")).toBeVisible();
  await expect(page.locator(".lab-error-fallback")).toHaveCount(0);
}

test.describe("BuildCraft Lab and project switching", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE_URL);
    await page.evaluate(() => localStorage.clear());
  });

  test("login and Lab tab render without an error fallback", async ({ page }) => {
    await login(page);
    await openLab(page);

    await expect(page.getByRole("heading", { name: "Feature bench" })).toBeVisible();
    await expect(page.locator(".lab-section-heading")).toContainText("EXPERIMENTAL MODULES");
  });

  test("Palm Grove resets the ceiling room visualizer", async ({ page }) => {
    await login(page);

    await page.getByRole("button", { name: "Ceilings", exact: true }).click();
    await page.getByPlaceholder("Room / section").fill("Previous Willow room");
    await page.getByRole("button", { name: /Add ceiling/ }).click();

    await expect(page.locator(".ceiling-work-item", { hasText: "Previous Willow room" })).toBeVisible();
    await expect(page.locator(".scene-room-summary")).toContainText("Previous Willow room");

    await page.locator("#current-project-select").selectOption("palm");
    await page.getByRole("button", { name: "Ceilings", exact: true }).click();

    await expect(page.locator(".breadcrumb")).toContainText("Palm Grove Villa");
    await expect(page.locator(".scene-room-summary")).toContainText("No room selected");
    await expect(page.locator(".ceiling-empty-state")).toContainText("No ceiling items");

    await expect
      .poll(async () => {
        const canvasCount = await page.locator(".room-visualizer-canvas").count();
        const fallbackCount = await page.locator(".room-visualizer-fallback").count();
        return canvasCount + fallbackCount;
      })
      .toBeGreaterThan(0);
  });

  test("missing project state shows a clean Lab empty fallback", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("buildcraft.projects", JSON.stringify([]));
      localStorage.setItem("buildcraft.currentProject", JSON.stringify("missing-project"));
    });

    await login(page);
    await page.getByRole("button", { name: "Lab", exact: true }).click();

    await expect(page.locator(".lab-empty-fallback")).toBeVisible();
    await expect(page.getByRole("heading", { name: "No project selected" })).toBeVisible();
  });

  test("WebGL context loss displays the room fallback", async ({ page }) => {
    await login(page);
    await page.getByRole("button", { name: "Ceilings", exact: true }).click();

    await expect
      .poll(async () => {
        const canvasCount = await page.locator(".room-visualizer-canvas").count();
        const fallbackCount = await page.locator(".room-visualizer-fallback").count();
        return canvasCount + fallbackCount;
      })
      .toBeGreaterThan(0);

    const canvas = page.locator(".room-visualizer-canvas");
    if (await canvas.count()) {
      await canvas.evaluate((element) => {
        element.dispatchEvent(new Event("webglcontextlost", { cancelable: true }));
      });
    }

    await expect(page.locator(".room-visualizer-fallback")).toBeVisible();
  });
});
