import { test, expect } from "@playwright/test";
import { SelfHealingLocator } from "../../self-healing/selfHealingLocator";

test.describe("Login flow (self-healing enabled)", () => {
  test("user can log in with valid credentials", async ({ page }) => {
    await page.goto("/login");

    const healer = new SelfHealingLocator(page, "Login submit button");

    // If '#login-submit' no longer exists in the DOM, the healer will ask
    // Hugging Face for a replacement selector and retry automatically.
    const usernameField = page.locator("#username");
    const passwordField = page.locator("#password");
    const submitButton = await healer.find("#login-submit");

    await usernameField.fill("demo-user");
    await passwordField.fill("demo-pass");
    await submitButton.click();

    await expect(page).toHaveURL(/dashboard/);
  });
});
for (const [user, pass] of [
  ["bad", "demo-pass"],
  ["demo-user", "bad"],
  ["", "demo-pass"],
  ["demo-user", ""],
])
  test(
    "login rejection " + (user || "empty") + " " + (pass || "empty"),
    async ({ page }) => {
      await page.goto("/login");
      await page.fill("#username", user);
      await page.fill("#password", pass);
      await page.click("button");
      await expect(page).toHaveURL(/login$/);
      if (user && pass)
        await expect(page.locator("output")).toHaveText("Invalid credentials");
      else await expect(page.locator(":invalid").first()).toBeVisible();
    },
  );
for (const mode of ["unique", "duplicate", "hidden", "unknown", "empty"])
  test("selector recovery " + mode, async ({ page }) => {
    const btn =
      '<button data-testid="submit" ' +
      (mode === "hidden" ? "hidden" : "") +
      ">Send</button>";
    await page.setContent(
      '<input value="private">' +
        (mode === "empty" ? "" : btn) +
        (mode === "duplicate" ? btn : ""),
    );
    const locator = new SelfHealingLocator(page, "Send", async (ctx) => {
      expect(ctx.domSnippet).not.toContain("private");
      return {
        suggestedSelector:
          mode === "unknown" ? "input" : '[data-testid="submit"]',
      };
    });
    const result = locator.find("#old", 80);
    if (mode === "unique") await expect(await result).toHaveText("Send");
    else
      await expect(result).rejects.toThrow(
        /Unknown control|Ambiguous or hidden|No eligible/,
      );
  });
