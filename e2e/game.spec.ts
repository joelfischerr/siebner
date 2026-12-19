import { expect, test } from "@playwright/test";
import { card, newGame, next, panel, round, saved, settle } from "./helpers";

test.beforeEach(({ page }) => {
  page.on("pageerror", (e) => { throw e; });
  page.on("console", (m) => { if (m.type() === "error") throw new Error(m.text()); });
});

test("scores a hand from cards, with x2 before modifiers", async ({ page }) => {
  await newGame(page, ["Mia", "Leo"]);
  await page.getByTestId("score").click();
  for (const n of [3, 11, 5, 7, 10]) await card(page, n).click();
  await expect(panel(page)).toContainText("Mia: 36 points");
  await page.getByRole("button", { name: "Double" }).click();
  await page.getByRole("button", { name: "Plus 10" }).click();
  await expect(panel(page)).toContainText("36 × 2 + 10");
  await expect(panel(page)).toContainText("Mia: 82 points");
});

test("celebrates a Flip 7, locks the rest and unlocks again", async ({ page }) => {
  await newGame(page, ["Mia", "Leo"]);
  await page.getByTestId("score").click();
  for (const n of [0, 1, 2, 3, 4, 5, 6]) await card(page, n).click();
  await expect(panel(page)).toContainText("Mia: 36 points");
  await expect(panel(page)).toContainText("Flip 7!");
  await expect(card(page, 12)).toBeDisabled();
  await card(page, 0).click();
  await expect(card(page, 12)).toBeEnabled();
  await expect(panel(page)).toContainText("Mia: 21 points");
});

test("plays to a winner, shows the tie rule, then a rematch", async ({ page }) => {
  await newGame(page, ["Mia", "Leo", "Zoë"]);
  await round(page, [150, 150, "bust"]);
  await round(page, [60, 60, 20]);
  await expect(page.getByText("Mia and Leo are tied")).toBeVisible();
  await round(page, ["bust", 10, 5]);
  await expect(page.getByTestId("winner")).toContainText("Leo wins!");
  await page.getByTestId("rematch").click();
  await expect(page.getByTestId("score")).toHaveText("Score round 1");
  await expect(page.getByText("Leo deals")).toBeVisible();
});

test("keeps a half-entered round after a reload", async ({ page }) => {
  await newGame(page, ["Mia", "Leo"]);
  await page.getByTestId("score").click();
  await card(page, 12).click();
  await card(page, 9).click();
  await page.reload();
  await page.getByRole("button", { name: /^Mia, 21 points/ }).click();
  await expect(card(page, 12)).toHaveAttribute("aria-pressed", "true");
  await page.goto("./");
  await page.getByTestId("resume").click();
  await expect(page.getByTestId("score")).toHaveText("Continue round 1");
});

test("counts every tap in a fast burst", async ({ page }) => {
  await newGame(page, ["Mia", "Leo"]);
  await page.getByTestId("score").click();
  await expect(card(page, 12)).toBeVisible();
  const boxes = await Promise.all([12, 11, 10, 9, 8, 7].map((n) => card(page, n).boundingBox()));
  for (let i = 0; i < 5; i++) for (const b of boxes) await page.touchscreen.tap(b!.x + b!.width / 2, b!.y + b!.height / 2);
  await expect(panel(page)).toContainText("Mia: 57 points");
});

test("a double tap on Bust never busts the next player", async ({ page }) => {
  await newGame(page, ["Mia", "Leo", "Zoë"]);
  await page.getByTestId("score").click();
  await page.getByTestId("bust").dblclick();
  await expect(page.getByRole("button", { name: "Mia, Bust" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Leo, no score yet" })).toHaveAttribute("aria-current", "true");
});

test("shows highlights between rounds and gives cards back after a mistaken bust", async ({ page }) => {
  await newGame(page, ["Mia", "Leo"]);
  await page.getByTestId("score").click();
  await card(page, 12).click();
  await card(page, 10).click();
  await page.getByTestId("bust").click();
  await page.getByRole("button", { name: "Mia, Bust" }).click();
  await expect(panel(page)).toContainText("22 points gone");
  await settle(page);
  await page.getByTestId("bust").click();
  await expect(panel(page)).toContainText("Mia: 22 points");
  await page.getByTestId("bust").click();
  await card(page, 9).click();
  await settle(page);
  await next(page).click();
  const stats = page.getByTestId("highlights");
  await expect(stats).toContainText(/Best round9.*Leo/);
  await expect(stats).toContainText(/Costliest bust−22.*Mia/);
});

test("adds finished games up into player stats", async ({ page }) => {
  await newGame(page, ["Mia", "Leo"]);
  await round(page, [150, "bust"]);
  await round(page, [60, 20]);
  await page.goto("./");
  await page.getByRole("link", { name: "Player stats" }).click();
  await page.getByRole("link", { name: /Mia.*1 game, 105.0 per round.*1 win/ }).click();
  await expect(page.getByRole("heading", { name: "Mia" })).toBeVisible();
  await expect(page.getByText("1 ahead, 0 behind")).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("link", { name: /Leo/ }).click();
  await expect(page.getByText("1 of 2 rounds")).toBeVisible();
});

test("shares the result as a picture, or saves it when sharing isn't possible", async ({ page }) => {
  await newGame(page, ["Mia", "Leo"]);
  await round(page, [150, "bust"]);
  await round(page, [60, 20]);
  await page.evaluate(() => {
    const w = window as unknown as { shared: string[] };
    w.shared = [];
    Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true });
    Object.defineProperty(navigator, "share", { configurable: true, value: async (d: ShareData) => void w.shared.push(`${d.files![0]!.type} ${d.files![0]!.size > 10_000}`) });
  });
  await page.getByTestId("share").click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { shared: string[] }).shared)).toEqual(["image/png true"]);
  await page.evaluate(() => Object.defineProperty(navigator, "canShare", { configurable: true, value: () => false }));
  const download = page.waitForEvent("download");
  await page.getByTestId("share").click();
  expect((await download).suggestedFilename()).toMatch(/^siebner-\d{4}-\d\d-\d\d\.png$/);
});

test("gives nameless players a pseudonym that stays out of the stats", async ({ page }) => {
  await page.goto("./new/");
  await page.getByLabel("Player 1", { exact: true }).fill("Mia");
  const fields = page.getByRole("listitem").getByRole("textbox");
  const made = await Promise.all([1, 2].map(async (i) => (await fields.nth(i).getAttribute("placeholder"))!));
  expect(new Set(made).size).toBe(2);
  await page.getByTestId("start").click();
  for (const name of made) await expect(page.getByText(name, { exact: true })).toBeVisible();
  await round(page, [171, 10, 10]);
  await round(page, [40, 10, 10]);
  await page.goto("./stats/");
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await page.goto("./new/");
  await expect(fields.nth(0)).toHaveValue("Mia");
  await expect(fields.nth(1)).toHaveValue("");
});

test("links the version in the settings to its commit", async ({ page }) => {
  await page.goto("./settings/");
  await expect(page.getByText(/Last updated: \d+ \w+ \d{4}(,| at) \d\d:\d\d/)).toBeVisible();
  await expect(page.getByRole("link", { name: /^Version [0-9a-f]{7}$/ })).toHaveAttribute("href", /^https:\/\/github\.com\/joelfischerr\/siebner\/commit\/[0-9a-f]{40,64}$/);
});

test("won't finish a round while someone is missing", async ({ page }) => {
  await newGame(page, ["Mia", "Leo"]);
  await page.getByTestId("score").click();
  await expect(next(page)).toHaveText("Skip to Leo");
  await next(page).click();
  await card(page, 5).click();
  await settle(page);
  await expect(next(page)).toHaveText("Next: Mia");
  await next(page).click();
  await expect(next(page)).toBeDisabled();
});

test("caps typed totals at the highest possible round", async ({ page }) => {
  await newGame(page, ["Mia", "Leo"]);
  await page.getByTestId("score").click();
  await page.getByRole("button", { name: "Type the total" }).click();
  for (const d of ["1", "7", "2"]) await page.getByRole("button", { name: d, exact: true }).click();
  await expect(panel(page)).toContainText("Mia: 17 points");
  await page.getByRole("button", { name: "1", exact: true }).click();
  await expect(panel(page)).toContainText("Mia: 171 points");
});

test("corrects an old round, reopens the game, and undoes it", async ({ page }) => {
  await newGame(page, ["Mia", "Leo"]);
  await round(page, [150, 20]);
  await round(page, [60, 20]);
  await expect(page.getByTestId("winner")).toContainText("Mia wins!");
  await page.getByRole("link", { name: "Score sheet" }).click();
  await page.getByRole("link", { name: /^Mia, round 1: 150/ }).click();
  await page.getByTestId("bust").click();
  await next(page).click();
  await expect(page.getByRole("link", { name: /^Mia, round 1: bust/ })).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByTestId("score")).toHaveText("Score round 3");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByTestId("winner")).toContainText("Mia wins!");
});

test("asks before deleting a game, then can bring it back", async ({ page }) => {
  await newGame(page, ["Mia", "Leo"]);
  await page.goto("./history/");
  const bin = page.getByRole("button", { name: /^Delete the game/ });
  const dialog = page.getByRole("dialog", { name: "Delete this game?" });
  await bin.click();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  await bin.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await bin.click();
  await page.mouse.click(10, 10);
  await expect(dialog).toBeHidden();
  expect(await saved(page)).toHaveLength(1);
  await bin.click();
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("No games yet.")).toBeVisible();
  expect(await saved(page)).toHaveLength(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("Still open")).toBeVisible();
  expect(await saved(page)).toHaveLength(1);
});

test("reorders players by dragging and by keyboard", async ({ page }) => {
  await page.goto("./new/");
  for (const [i, n] of ["Mia", "Leo", "Zoë"].entries()) await page.getByLabel(`Player ${i + 1}`, { exact: true }).fill(n);
  const names = () => page.locator("li input").evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
  const grip = (await page.getByRole("button", { name: /^Move Mia/ }).boundingBox())!;
  await page.mouse.move(grip.x + 20, grip.y + 20);
  await page.mouse.down();
  await page.mouse.move(grip.x + 20, grip.y + 80, { steps: 5 });
  await page.mouse.move(grip.x + 20, grip.y + 145, { steps: 5 });
  await expect(page.locator("li[data-drag]")).toHaveAttribute("style", /1(19|2\d)/);
  await page.mouse.up();
  await expect.poll(names).toEqual(["Leo", "Zoë", "Mia"]);
  await page.getByRole("button", { name: /^Move Mia/ }).press("ArrowUp");
  await expect.poll(names).toEqual(["Leo", "Mia", "Zoë"]);
});

test("back steps through our own pages", async ({ page }) => {
  await newGame(page, ["Mia", "Leo"]);
  await page.getByTestId("score").click();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByTestId("score")).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId("new")).toBeVisible();
});

test("ignores damaged saved data", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("siebner:1:game:x", "{broken");
    localStorage.setItem("siebner:1:game:y", JSON.stringify({ id: "y", players: [] }));
    localStorage.setItem("siebner:1:meta", "[]");
  });
  await page.goto("./");
  await expect(page.getByTestId("new")).toBeVisible();
});

test.describe("German phone", () => {
  test.use({ locale: "de-CH" });
  test("starts in German and can switch to English", async ({ page }) => {
    await page.goto("./");
    await expect(page.getByTestId("new")).toHaveText("Neues Spiel");
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await page.getByRole("link", { name: "Einstellungen" }).click();
    await page.getByRole("button", { name: "English" }).click();
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByTestId("new")).toHaveText("New game");
  });
});

test("works offline after the first visit", async ({ page, context, browserName }) => {
  test.skip(browserName === "webkit", "Playwright's WebKit does not run service workers offline");
  await page.goto("./");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await newGame(page, ["Mia", "Leo"]);
  await page.getByTestId("score").click();
  await card(page, 8).click();
  await page.reload();
  await expect(page.getByRole("button", { name: /^Mia, 8 points/ })).toBeVisible();
  await page.goto("./settings");
  await expect(page.getByRole("switch").first()).toBeVisible();
});
