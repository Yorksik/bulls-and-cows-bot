import { createHash, timingSafeEqual } from "node:crypto";

export function webhookSecret(key: string) {
  return createHash("sha256").update(`telegram-webhook:${key}`).digest("base64url");
}

export function verifyWebhook(actual: string, key: string) {
  const left = Buffer.from(actual);
  const right = Buffer.from(webhookSecret(key));
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function telegramCall(method: string, body: Record<string, unknown>) {
  const key = process.env["TELEGRAM_API_KEY"];
  const auth = process.env["LOVABLE_API_KEY"];
  if (!key || !auth) throw new Error("Telegram connection is not configured");
  const response = await fetch(`https://connector-gateway.lovable.dev/telegram/${method}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${auth}`, "X-Connection-Api-Key": key, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const error = await response.text();
    console.error(`Telegram [${response.status}]: ${error}`);
    throw new Error(`Telegram [${response.status}]: ${error}`);
  }
  const result = await response.json() as { ok: boolean; description?: string };
  if (!result.ok) throw new Error(`Telegram: ${result.description ?? "Request failed"}`);
  return result;
}