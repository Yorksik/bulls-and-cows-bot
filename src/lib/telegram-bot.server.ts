import { createHash, timingSafeEqual } from "node:crypto";
import { isSelfHosted } from "./app-mode.server";

export function webhookSecret(key: string) {
  return createHash("sha256").update(`telegram-webhook:${key}`).digest("base64url");
}

export function verifyWebhook(actual: string, key: string) {
  const left = Buffer.from(actual);
  const right = Buffer.from(webhookSecret(key));
  return left.length === right.length && timingSafeEqual(left, right);
}

// The shared secret Telegram echoes back in every webhook call of a self-hosted server.
export function verifyWebhookSecret(actual: string, expected: string | undefined) {
  if (!expected) return false;
  const left = Buffer.from(actual);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

async function send(method: string, body: Record<string, unknown>) {
  if (isSelfHosted()) {
    // A self-hosted server talks to Telegram itself and never falls back to the Lovable gateway.
    const token = process.env["TELEGRAM_BOT_TOKEN"];
    if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not set: APP_MODE=selfhosted calls Telegram directly");
    return fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }
  const key = process.env["TELEGRAM_API_KEY"];
  const auth = process.env["LOVABLE_API_KEY"];
  if (!key || !auth) throw new Error("Telegram connection is not configured");
  return fetch(`https://connector-gateway.lovable.dev/telegram/${method}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${auth}`, "X-Connection-Api-Key": key, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function telegramCall(method: string, body: Record<string, unknown>) {
  const response = await send(method, body);
  if (!response.ok) {
    const error = await response.text();
    console.error(`Telegram [${response.status}]: ${error}`);
    throw new Error(`Telegram [${response.status}]: ${error}`);
  }
  const result = await response.json() as { ok: boolean; description?: string };
  if (!result.ok) throw new Error(`Telegram: ${result.description ?? "Request failed"}`);
  return result;
}
