import { describe, expect, it } from "vitest";
import { careers } from "./career";
import type { Game } from "./game";
import type { Entry } from "./score";

const total = (points: number): Entry => ({ kind: "total", points });
const bust: Entry = { kind: "bust" };
const flip: Entry = { kind: "cards", numbers: [0, 1, 2, 3, 4, 5, 6], mods: [] };

const game = (names: string[], ...rounds: Entry[][]): Game => ({
  id: names.join(), createdAt: 0, updatedAt: 0, target: 200, draft: {},
  players: names.map((name, i) => ({ id: `p${i}`, name, color: i })),
  rounds: rounds.map((r) => Object.fromEntries(r.map((e, i) => [`p${i}`, e]))),
});

describe("careers", () => {
  it("adds up finished games per name, ignoring capitals and spaces", () => {
    const [leo, mia] = careers([
      game(["Mia", "Leo"], [bust, total(150)], [flip, total(50)]),
      game([" leo ", "MIA"], [total(150), total(10)], [total(60), bust]),
    ]);
    expect(leo).toMatchObject({ name: "Leo", games: 2, wins: 2, rounds: 4, points: 410, busts: 0, best: 150 });
    expect(mia).toMatchObject({ name: "Mia", games: 2, wins: 0, points: 46, busts: 2, flips: 1, best: 36 });
    expect(leo!.rivals).toEqual([expect.objectContaining({ name: "Mia", ahead: 2, behind: 0 })]);
  });
  it("leaves out games that are still open", () => expect(careers([game(["Mia", "Leo"], [total(150), bust])])).toEqual([]));
  it("leaves out default names and names used twice in one game", () => {
    const names = careers([game(["Mia", "Player 2", "Leo", "leo"], [total(171), bust, bust, bust], [total(40), bust, bust, bust])]).map((c) => c.name);
    expect(names).toEqual(["Mia"]);
  });
  it("leaves out made-up names, but not someone who typed the same one", () => {
    const g = game(["Disco Potato", "Leo"], [total(171), bust], [total(40), bust]);
    expect(careers([g]).map((c) => c.name)).toEqual(["Disco Potato", "Leo"]);
    g.players[0]!.alias = true;
    expect(careers([g]).map((c) => c.name)).toEqual(["Leo"]);
  });
  it("counts a draw as neither ahead nor behind", () => {
    const list = careers([game(["Mia", "Leo", "Zoë"], [total(171), total(20), total(20)], [total(40), bust, bust])]);
    expect(list.find((c) => c.name === "Leo")!.rivals.find((r) => r.name === "Zoë")).toMatchObject({ ahead: 0, behind: 0 });
  });
});
