import { errors, type Page } from "@playwright/test";
import { suggestSelector, type HealingContext } from "./huggingFaceHealer";
export class SelfHealingLocator {
  constructor(
    private page: Page,
    private description: string,
    private suggest: (
      ctx: HealingContext,
    ) => Promise<{ suggestedSelector: string }> = suggestSelector,
  ) {}
  async find(primarySelector: string, timeoutMs = 5000) {
    const target = this.page.locator(primarySelector);
    try {
      await target.waitFor({ state: "visible", timeout: timeoutMs });
      return target;
    } catch (e) {
      if (!(e instanceof errors.TimeoutError)) throw e;
    }
    // Only expose explicit test IDs, never page contents, inputs or hidden fields.
    const ids = await this.page.locator("[data-testid]").evaluateAll((nodes) =>
      nodes
        .map((n) => n.getAttribute("data-testid")!)
        .filter((id) => /^[\w-]{1,64}$/.test(id))
        .slice(0, 80),
    );
    const choices = ids.map((id) => '[data-testid="' + id + '"]');
    if (!choices.length) throw Error("No eligible controls");
    const { suggestedSelector } = await this.suggest({
      brokenSelector: primarySelector,
      elementDescription: this.description,
      domSnippet: JSON.stringify(choices),
    });
    if (!choices.includes(suggestedSelector)) throw Error("Unknown control");
    const replacement = this.page.locator(suggestedSelector);
    if ((await replacement.count()) !== 1 || !(await replacement.isVisible()))
      throw Error("Ambiguous or hidden control");
    return replacement;
  }
}
