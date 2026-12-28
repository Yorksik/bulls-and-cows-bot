// Fictional identities are accepted by the server only in development.
export const TEST_PLAYERS = [
  { id: "1", name: "Тестовый игрок" },
  { id: "2", name: "Анна" },
  { id: "3", name: "Максим" },
  { id: "4", name: "Саша" },
] as const;

export function testPlayer(id: string | null) {
  return TEST_PLAYERS.find((player) => player.id === id);
}

// TanStack serializes string search values as JSON, whereas hand-written URLs do not.
export function testPlayerFromSearch(value: string | null) {
  if (!value) return undefined;
  try {
    const parsed: unknown = JSON.parse(value);
    return testPlayer(typeof parsed === "string" ? parsed : value);
  } catch {
    return testPlayer(value);
  }
}