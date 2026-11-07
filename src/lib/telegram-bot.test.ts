import { describe, it, expect } from "vitest";
import { botCommand, telegramUpdateSchema } from "./telegram-bot";
import { verifyWebhook, webhookSecret } from "./telegram-bot.server";

describe("Telegram bot", () => {
  it("accepts bot commands and parameters", () => {
    expect(botCommand("/start invite_123")).toBe("start");
    expect(botCommand("/help@Korovu_bot")).toBe("help");
    expect(botCommand("/play")).toBe("play");
    expect(botCommand("hello")).toBe("other");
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