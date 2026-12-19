import { describe, expect, it } from "vitest";
import { parseEntry, parseGame } from "./parse";

const good = {
  id: "g", createdAt: 1, updatedAt: 2, target: 200,
  players: [{ id: "a", name: "A", color: 0 }, { id: "b", name: "B", color: 1 }],
  rounds: [{ a: { kind: "bust" }, b: { kind: "total", points: 12 } }],
  draft: { a: { kind: "cards", numbers: [5], mods: ["x2"] } },
};

describe("saved data", () => {
  it("round-trips a valid game", () => expect(parseGame(JSON.parse(JSON.stringify(good)))).toEqual(good));
  it("remembers which names were made up", () => {
    const players = [{ ...good.players[0], alias: true }, good.players[1]];
    expect(parseGame({ ...good, players })).toEqual({ ...good, players });
  });
  it.each([
    ["nothing", null],
    ["one player", { ...good, players: good.players.slice(0, 1) }],
    ["a finished round with a missing player", { ...good, rounds: [{ a: { kind: "bust" } }] }],
    ["duplicate player ids", { ...good, players: [good.players[0], good.players[0]] }],
  ])("rejects %s", (_, v) => expect(parseGame(v)).toBeNull());
  it("keeps the finished rounds when only the draft is broken", () =>
    expect(parseGame({ ...good, draft: { a: { kind: "total", points: 999 } } })).toEqual({ ...good, draft: {} }));
  it("reads busts with and without the cards they cost", () => {
    const held = { kind: "total", points: 40 };
    expect(parseEntry({ kind: "bust" })).toEqual({ kind: "bust" });
    expect(parseEntry({ kind: "bust", held })).toEqual({ kind: "bust", held });
    expect(parseEntry({ kind: "bust", held: { kind: "total", points: 999 } })).toEqual({ kind: "bust" });
  });
  it.each([
    [{ kind: "cards", numbers: [5, 5], mods: [] }],
    [{ kind: "cards", numbers: [13], mods: [] }],
    [{ kind: "cards", numbers: [], mods: ["+3"] }],
    [{ kind: "total", points: 172 }],
  ])("rejects the impossible entry %j", (v) => expect(parseEntry(v)).toBeNull());
});
