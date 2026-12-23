import { describe, it, expect } from "vitest";
import { botCommand, duelInvite, telegramUpdateSchema } from "./telegram-bot";
import { verifyWebhook, webhookSecret } from "./telegram-bot.server";

describe("Telegram bot", () => {
  it("accepts bot commands and parameters", () => {
    expect(botCommand("/start invite_123")).toBe("start");
    expect(botCommand("/help@Korovu_bot")).toBe("help");
    expect(botCommand("/play")).toBe("play");
    expect(botCommand("hello")).toBe("other");
  });
  it("reads duel invitations from the start command", () => {
    expect(duelInvite("/start d_abc234")).toBe("ABC234");
    expect(duelInvite("/start@Korovu_bot d_QWERTY")).toBe("QWERTY");
    expect(duelInvite("/start")).toBeNull();
    expect(duelInvite("/start d_toolongcode")).toBeNull();
    expect(duelInvite("/play d_ABC234")).toBeNull();
  });
  it("rejects forged webhook callers", () => {
    expect(verifyWebhook(webhookSecret("test-connection"), "test-connection")).toBe(true);
    expect(verifyWebhook(webhookSecret("different-connection"), "test-connection")).toBe(false);
    expect(verifyWebhook("", "test-connection")).toBe(false);
  });
  it("rejects malformed updates", () => {
    expect(telegramUpdateSchema.safeParse({ update_id: -1 }).success).toBe(false);
    expect(telegramUpdateSchema.safeParse({ update_id: 12, message: { chat: { id: "12", type: "private" } } }).success).toBe(false);
  });
});