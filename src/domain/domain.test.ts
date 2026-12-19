import { describe, expect, it } from "vitest";
import { dealer, draftComplete, type Game, highlights, nextMissing, standings, tiedLeaders, winner } from "./game";
import { breakdown, type Entry, eraseDigit, isBlank, MAX_ROUND, type Modifier, points, toggleBust, toggleModifier, toggleNumber, typeDigit } from "./score";

const cards = (numbers: number[], mods: Modifier[] = []): Entry => ({ kind: "cards", numbers, mods });
const total = (n: number): Entry => ({ kind: "total", points: n });
const bust: Entry = { kind: "bust" };

describe("rulebook examples", () => {
  const hand = [3, 11, 5, 7, 10];
  it.each([
    ["number cards", cards(hand), 36],
    ["x2", cards(hand, ["x2"]), 72],
    ["+10", cards(hand, ["+10"]), 46],
    ["Flip 7", cards([3, 11, 5, 7, 10, 9, 4]), 64],
    ["+4 with three cards", cards([11, 5, 12], ["+4"]), 32],
  ])("%s", (_, entry, expected) => expect(points(entry)).toBe(expected));
});

describe("scoring edges", () => {
  it("doubles before adding modifiers", () => expect(points(cards([10], ["+10", "x2"]))).toBe(30));
  it("never doubles the bonus", () => expect(points(cards([0, 1, 2, 3, 4, 5, 6], ["x2"]))).toBe(57));
  it("counts 0 towards the seven", () => expect(breakdown(cards([0, 1, 2, 3, 4, 5, 6])).flip).toBe(true));
  it("scores modifiers without number cards", () => expect(points(cards([], ["+8"]))).toBe(8));
  it("scores x2 alone as 0", () => expect(points(cards([], ["x2"]))).toBe(0));
  it("scores a bust as 0", () => expect(points(bust)).toBe(0));
  it("has the right maximum", () =>
    expect(points(cards([6, 7, 8, 9, 10, 11, 12], ["+2", "+4", "+6", "+8", "+10", "x2"]))).toBe(MAX_ROUND));
});

describe("entry editing", () => {
  it("refuses an eighth number but still lets one go", () => {
    const seven = cards([0, 1, 2, 3, 4, 5, 6]);
    expect(toggleNumber(seven, 12)).toEqual(seven);
    expect(toggleNumber(seven, 3)).toEqual(cards([0, 1, 2, 4, 5, 6]));
  });
  it("replaces a bust or typed total when a card is tapped", () => {
    expect(toggleNumber(bust, 5)).toEqual(cards([5]));
    expect(toggleModifier(total(40), "x2")).toEqual(cards([], ["x2"]));
  });
  it("is blank again after everything is deselected", () => expect(isBlank(toggleNumber(cards([5]), 5))).toBe(true));
  it("treats a typed 0 and a bust as entered", () => {
    expect(isBlank(total(0))).toBe(false);
    expect(isBlank(bust)).toBe(false);
  });
  it("types, caps and erases totals", () => {
    expect(typeDigit(total(17), 1)).toEqual(total(171));
    expect(typeDigit(total(17), 2)).toBeNull();
    expect(typeDigit(cards([5]), 4)).toEqual(total(4));
    expect(eraseDigit(total(45))).toEqual(total(4));
    expect(eraseDigit(total(4))).toBeUndefined();
  });
});

const game = (...rounds: [Entry, Entry, Entry][]): Game => ({
  id: "g", createdAt: 0, updatedAt: 0, target: 200, draft: {},
  players: ["a", "b", "c"].map((id, color) => ({ id, name: id, color })),
  rounds: rounds.map(([a, b, c]) => ({ a, b, c })),
});

describe("game", () => {
  it("stays open below the target", () => expect(winner(game([total(150), total(49), bust]))).toBeNull());
  it("ends at exactly the target", () =>
    expect(winner(game([total(150), bust, bust], [total(50), bust, bust]))?.id).toBe("a"));
  it("gives the win to the highest total, not the first past the target", () =>
    expect(winner(game([total(150), total(140), bust], [total(50), total(70), bust]))?.id).toBe("b"));
  it("plays on when the lead is tied", () => {
    const g = game([total(150), total(150), bust], [total(60), total(60), bust]);
    expect(winner(g)).toBeNull();
    expect(tiedLeaders(g).map((p) => p.id)).toEqual(["a", "b"]);
  });
  it("reopens when a correction drops the winner below the target", () => {
    const g = game([total(150), bust, bust], [total(50), bust, bust]);
    expect(winner({ ...g, rounds: [{ ...g.rounds[0]!, a: total(149) }, g.rounds[1]!] })).toBeNull();
  });
  it("shares ranks and keeps seating order on equal totals", () =>
    expect(standings(game([total(10), total(30), total(10)])).map((s) => [s.player.id, s.rank])).toEqual([["b", 1], ["a", 2], ["c", 2]]));
  it("passes the deal left and wraps", () => {
    expect(dealer(game()).id).toBe("a");
    expect(dealer(game([bust, bust, bust])).id).toBe("b");
    expect(dealer(game([bust, bust, bust], [bust, bust, bust], [bust, bust, bust])).id).toBe("a");
  });
  it("finds the next missing player and wraps", () => {
    const { players } = game();
    expect(nextMissing(players, {}, undefined)?.id).toBe("a");
    expect(nextMissing(players, { b: bust }, "a")?.id).toBe("c");
    expect(nextMissing(players, { c: bust }, "b")?.id).toBe("a");
    expect(nextMissing(players, { a: bust, b: total(0) }, "c")).toBeUndefined();
  });
  it("needs every player before a round is complete", () => {
    expect(draftComplete({ ...game(), draft: { a: bust, b: total(0) } })).toBe(false);
    expect(draftComplete({ ...game(), draft: { a: bust, b: total(0), c: cards([1]) } })).toBe(true);
  });
  it("finds the best round, and leaves out tied counts", () => {
    const h = highlights(game([bust, bust, cards([0, 1, 2, 3, 4, 5, 6])], [total(80), total(3), bust]));
    expect(h.best).toMatchObject({ points: 80, round: 2, player: { id: "a" } });
    expect(h.busts).toBeNull();
    expect(h.flips).toMatchObject({ count: 1, player: { id: "c" } });
  });
  it("measures a comeback from the worst gap to the leader", () => {
    // b trails by 60, then by 10, then leads: 60 made up. c only ever falls back.
    const h = highlights(game([total(60), bust, total(50)], [bust, total(50), bust], [bust, total(20), bust]));
    expect(h.comeback).toMatchObject({ points: 60, player: { id: "b" } });
  });
  it("has no comeback while gaps only grow", () =>
    expect(highlights(game([total(20), total(10), total(5)], [total(20), total(10), total(5)])).comeback).toBeNull());
  it("finds the costliest bust, and none when the cards are unknown", () => {
    const held = toggleBust(cards([12, 10], ["x2"]))!;
    expect(highlights(game([bust, held, total(90)])).bustLoss).toMatchObject({ points: 44, round: 1, player: { id: "b" } });
    expect(highlights(game([bust, total(5), total(90)])).bustLoss).toBeNull();
  });
  it("has nothing to show before the first round", () =>
    expect(Object.values(highlights(game())).every((v) => v === null)).toBe(true));
});

describe("busting", () => {
  it("scores 0 but gives the cards back when undone", () => {
    const hand = cards([12, 9]);
    const busted = toggleBust(hand);
    expect(points(busted)).toBe(0);
    expect(toggleBust(busted)).toEqual(hand);
    expect(toggleBust(toggleBust(undefined))).toBeUndefined();
  });
});
