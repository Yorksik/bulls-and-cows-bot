import { describe, expect, it } from "vitest";
import { testPlayer, testPlayerFromSearch, TEST_PLAYERS } from "./test-players";

describe("fictional test players", () => {
  it("resolves each of the four separate test identities", () => {
    expect(TEST_PLAYERS.map((p) => testPlayer(p.id)?.name)).toEqual(["Тестовый игрок", "Анна", "Максим", "Саша"]);
  });
  it("rejects identities outside the test group", () => {
    expect(testPlayer("5")).toBeUndefined();
    expect(testPlayer(null)).toBeUndefined();
    expect(testPlayer("-1")).toBeUndefined();
  });
  it("opens the same player from a router link and a handwritten URL", () => {
    expect(testPlayerFromSearch('"2"')?.id).toBe("2");
    expect(testPlayerFromSearch("2")?.id).toBe("2");
    expect(testPlayerFromSearch('"5"')).toBeUndefined();
  });
});