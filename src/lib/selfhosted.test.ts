import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { assertSelfHostedConfig, isSelfHosted, isTelegramConfigured } from "./app-mode.server";
import { getSql, pgDb, pingDb } from "./pg-client.server";
import { telegramCall, webhookSecret } from "./telegram-bot.server";
import { Route } from "@/routes/api/public/telegram/webhook";

const fetchMock = vi.fn();
beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  for (const name of ["APP_MODE", "DATABASE_URL", "TELEGRAM_BOT_TOKEN", "TELEGRAM_WEBHOOK_SECRET", "TELEGRAM_API_KEY", "LOVABLE_API_KEY", "TELEGRAM_GAME_URL"]) vi.stubEnv(name, "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("server mode", () => {
  it("is self-hosted only when APP_MODE is exactly selfhosted", () => {
    expect(isSelfHosted()).toBe(false);
    vi.stubEnv("APP_MODE", "production");
    expect(isSelfHosted()).toBe(false);
    vi.stubEnv("APP_MODE", "selfhosted");
    expect(isSelfHosted()).toBe(true);
  });
  it("looks for the bot token when self-hosted and for the connector key otherwise", () => {
    vi.stubEnv("TELEGRAM_API_KEY", "connector-key");
    expect(isTelegramConfigured()).toBe(true);
    vi.stubEnv("APP_MODE", "selfhosted");
    expect(isTelegramConfigured()).toBe(false);
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "123456:token");
    expect(isTelegramConfigured()).toBe(true);
    vi.stubEnv("APP_MODE", "");
    vi.stubEnv("TELEGRAM_API_KEY", "");
    expect(isTelegramConfigured()).toBe(false);
  });
  it("refuses to start a self-hosted server without its required settings", () => {
    expect(() => assertSelfHostedConfig()).not.toThrow();
    vi.stubEnv("APP_MODE", "selfhosted");
    expect(() => assertSelfHostedConfig()).toThrow("DATABASE_URL, TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET");
    vi.stubEnv("DATABASE_URL", "postgres://localhost/bulls");
    expect(() => assertSelfHostedConfig()).toThrow(/variables: TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET$/);
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "123456:token");
    expect(() => assertSelfHostedConfig()).toThrow(/variables: TELEGRAM_WEBHOOK_SECRET$/);
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "secret");
    expect(() => assertSelfHostedConfig()).not.toThrow();
  });
});

describe("Telegram transport", () => {
  it("never falls back to the Lovable gateway on a self-hosted server without a bot token", async () => {
    vi.stubEnv("APP_MODE", "selfhosted");
    vi.stubEnv("TELEGRAM_API_KEY", "connector-key");
    vi.stubEnv("LOVABLE_API_KEY", "lovable-key");
    await expect(telegramCall("getMe", {})).rejects.toThrow("TELEGRAM_BOT_TOKEN");
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("calls Telegram directly, without Lovable headers, on a self-hosted server", async () => {
    vi.stubEnv("APP_MODE", "selfhosted");
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "123456:token");
    vi.stubEnv("TELEGRAM_API_KEY", "connector-key");
    vi.stubEnv("LOVABLE_API_KEY", "lovable-key");
    await telegramCall("sendMessage", { chat_id: 1, text: "hi" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.telegram.org/bot123456:token/sendMessage");
    expect(Object.keys(init.headers as Record<string, string>)).toEqual(["Content-Type"]);
  });
  it("keeps using the Lovable gateway outside the self-hosted mode", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "123456:token");
    vi.stubEnv("TELEGRAM_API_KEY", "connector-key");
    vi.stubEnv("LOVABLE_API_KEY", "lovable-key");
    await telegramCall("getMe", {});
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://connector-gateway.lovable.dev/telegram/getMe");
    expect(init.headers).toMatchObject({ Authorization: "Bearer lovable-key", "X-Connection-Api-Key": "connector-key" });
  });
});

describe("self-hosted webhook", () => {
  type Handler = (ctx: { request: Request }) => Promise<Response>;
  const post = (secret: string | null, body: unknown = { update_id: 1 }) => {
    const handlers = Route.options.server?.handlers as unknown as { POST: Handler };
    const headers = new Headers({ "Content-Type": "application/json" });
    if (secret !== null) headers.set("X-Telegram-Bot-Api-Secret-Token", secret);
    return handlers.POST({ request: new Request("https://game.example/api/public/telegram/webhook", { method: "POST", headers, body: JSON.stringify(body) }) });
  };
  beforeEach(() => {
    vi.stubEnv("APP_MODE", "selfhosted");
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "123456:token");
  });

  it("rejects a wrong or missing secret", async () => {
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "right-secret");
    expect((await post("wrong-secret")).status).toBe(401);
    expect((await post(null)).status).toBe(401);
    // A secret derived from the bot token is not accepted either.
    expect((await post(webhookSecret("123456:token"))).status).toBe(401);
  });
  it("rejects every call while TELEGRAM_WEBHOOK_SECRET is not set", async () => {
    expect((await post("")).status).toBe(401);
    expect((await post(null)).status).toBe(401);
    expect((await post(webhookSecret("123456:token"))).status).toBe(401);
  });
  it("lets the right secret through to update validation", async () => {
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "right-secret");
    expect((await post("right-secret", { update_id: -1 })).status).toBe(400);
    expect(await (await post("right-secret", { update_id: 7 })).json()).toEqual({ ok: true, ignored: true });
  });
});

describe("PostgreSQL client", () => {
  it("explains that DATABASE_URL is missing", async () => {
    await expect(getSql()).rejects.toThrow("DATABASE_URL is not set");
    await expect(pingDb()).rejects.toThrow("DATABASE_URL is not set");
    const { data, error } = await pgDb().from("players").select("id").eq("telegram_id", 1);
    expect(data).toBeNull();
    expect(error?.message).toContain("DATABASE_URL is not set");
  });
  it("accepts only known tables and plain column names", async () => {
    expect(() => pgDb().from("pg_shadow")).toThrow("Unsupported table");
    const { error } = await pgDb().from("players").select('id"; DROP TABLE players; --');
    expect(error?.message).toContain("Unsupported identifier");
  });
});
