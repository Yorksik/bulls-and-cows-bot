import { describe, expect, it } from "vitest";
import { chatBody, unreadCount, type ChatMessage } from "./chat";

const message = (id: number, mine: boolean, kind: ChatMessage["kind"] = "text"): ChatMessage => ({ id, mine, kind, body: "x", at: "" });

describe("chat messages", () => {
  it("accepts text up to 500 characters and trims it", () => {
    expect(chatBody("text", "  Привет  ")).toBe("Привет");
    expect(chatBody("text", "a".repeat(500))).toHaveLength(500);
  });
  it("rejects empty text and text over 500 characters", () => {
    expect(chatBody("text", "   ")).toBeNull();
    expect(chatBody("text", "a".repeat(501))).toBeNull();
  });
  it("allows exactly four stickers: bull, cow, thumb up and thumb down", () => {
    for (const s of ["bull", "cow", "up", "down"]) expect(chatBody("sticker", s)).toBe(s);
    expect(chatBody("sticker", "heart")).toBeNull();
  });
  it("allows only the ready-made phrases and never lets a player send a game event", () => {
    expect(chatBody("phrase", "rematch")).toBe("rematch");
    expect(chatBody("phrase", "Реванш?")).toBeNull();
    expect(chatBody("event", "start")).toBeNull();
  });
});

describe("unread chat messages", () => {
  it("counts only the opponent's messages newer than the last seen one", () => {
    const messages = [message(1, false), message(2, true), message(3, false), message(4, false, "event"), message(5, false, "sticker")];
    expect(unreadCount(messages, 1)).toBe(2);
    expect(unreadCount(messages, 5)).toBe(0);
  });
});
