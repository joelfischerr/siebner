import { describe, expect, it } from "vitest";
import { MAX_PLAYERS, NAME_LENGTH } from "@/domain/game";
import { de } from "./de";
import { en } from "./en";

describe.each([["English", en], ["German", de]])("%s pseudonyms", (_, t) => {
  const names = t.setup.pseudonyms;
  it("has more than enough for the biggest game, without repeats", () => {
    expect(new Set(names.map((n) => n.toLowerCase())).size).toBe(names.length);
    expect(names.length).toBeGreaterThan(MAX_PLAYERS);
  });
  it.each(names)("%s fits the name field", (name) => expect(name.length).toBeLessThanOrEqual(NAME_LENGTH));
});
