import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { expect, test } from "@playwright/test";

test("offers a new version on the home screen and switches to it", async ({ page, baseURL, browserName }) => {
  test.skip(browserName === "webkit", "Playwright's WebKit does not support updating service workers");
  // Passes the real site through, and can pretend that a new version was published.
  let published = false;
  const server = createServer(async (req, res) => {
    const real = await fetch(new URL(req.url!, baseURL));
    let body = Buffer.from(await real.arrayBuffer());
    if (published && req.url!.endsWith("/sw.js")) body = Buffer.from(body.toString().replace(/siebner-[0-9a-f]{12}/, "siebner-newversion00"));
    res.writeHead(real.status, { "content-type": real.headers.get("content-type") ?? "", "cache-control": "no-cache" }).end(body);
  });
  await new Promise<void>((done) => server.listen(0, "localhost", done));
  const home = `http://localhost:${(server.address() as AddressInfo).port}${new URL(baseURL!).pathname}`;
  const button = page.getByRole("button", { name: "Load new version" });
  const caches = () => page.evaluate(() => window.caches.keys());
  const comeBack = () => page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));

  try {
    await page.clock.install();
    await page.goto(home);
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    const before = await caches();
    expect(before).toHaveLength(1);
    await expect(button).toBeHidden();

    published = true;
    await page.clock.fastForward("01:01:00");
    await comeBack();
    await expect(button).toBeVisible();

    const reloaded = page.waitForEvent("load");
    await button.click();
    await reloaded;
    await expect(page.getByTestId("new")).toBeVisible();
    await expect(button).toBeHidden();
    await expect.poll(caches).toEqual(["siebner-newversion00"]);
    expect(before).not.toEqual(["siebner-newversion00"]);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
