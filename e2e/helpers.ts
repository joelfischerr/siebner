import { expect, type Page } from "@playwright/test";

export const card = (page: Page, n: number) => page.getByRole("button", { name: `Number ${n}`, exact: true });
export const next = (page: Page) => page.getByTestId("next");
export const panel = (page: Page) => page.getByTestId("panel");

/** Buttons ignore a second tap within 350ms of changing player, so wait for that to pass like a person would. */
export const settle = (page: Page) => page.waitForTimeout(370);

export async function newGame(page: Page, names: string[]) {
  await page.goto("./");
  await page.getByTestId("new").click();
  for (let i = 3; i < names.length; i++) await page.getByRole("button", { name: "Add player" }).click();
  for (let i = names.length; i < 3; i++) await page.getByRole("listitem").nth(2).getByRole("button", { name: /^Remove/ }).click();
  for (const [i, name] of names.entries()) await page.getByLabel(`Player ${i + 1}`, { exact: true }).fill(name);
  await page.getByTestId("start").click();
  await expect(page.getByTestId("score")).toBeVisible();
}

/** Types one total per player and finishes the round. "bust" presses Bust. */
export async function round(page: Page, scores: (number | "bust")[]) {
  await page.getByTestId("score").click();
  for (const [i, score] of scores.entries()) {
    if (score === "bust") await page.getByTestId("bust").click();
    else {
      const typing = page.getByRole("button", { name: "Type the total" });
      if ((await typing.getAttribute("aria-pressed")) !== "true") await typing.click();
      for (const d of String(score)) await page.getByRole("button", { name: d, exact: true }).click();
    }
    if (score !== "bust" || i === scores.length - 1) await next(page).click();
    await settle(page);
  }
}

export const saved = (page: Page) =>
  page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(":game:")).map((k) => JSON.parse(localStorage.getItem(k)!)));
