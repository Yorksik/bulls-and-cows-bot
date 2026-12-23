import { z } from "zod";

// Telegram's production Ed25519 key for validating Mini App data without the bot token.
const TELEGRAM_PUBLIC_KEY = "e7bf03a2fa4602af4580703d88dda5bb59f32ed8b02a56c187fe7d34caed242d";
const MAX_AGE_SECONDS = 24 * 60 * 60;

const userSchema = z.object({
  id: z.number().int(),
  first_name: z.string().optional(),
  last_name: z.string().optional(),
  username: z.string().optional(),
  photo_url: z.string().optional(),
});
export type TelegramUser = z.infer<typeof userSchema>;

function fromHex(hex: string) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}
function fromBase64Url(text: string) {
  const bin = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
const bytes = (text: string) => new TextEncoder().encode(text);
const hmacKey = (key: Uint8Array<ArrayBuffer>, usage: "sign" | "verify") =>
  crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, [usage]);

// Returns the Telegram user only when the launch data is genuinely signed for this bot and fresh.
// With a bot token (self-hosting) the token hash is checked; otherwise Telegram's public signature.
export async function verifyInitData(
  initData: string,
  opts: { botToken?: string; botId?: string; publicKey?: string; now?: number },
): Promise<TelegramUser | null> {
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get("hash");
    const signature = params.get("signature");
    const check = [...params.entries()]
      .filter(([k]) => k !== "hash" && k !== "signature")
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([k, v]) => `${k}=${v}`)
      .join("\n");
    let valid = false;
    if (opts.botToken) {
      if (!hash || !/^[0-9a-f]{64}$/.test(hash)) return null;
      const secret = await crypto.subtle.sign("HMAC", await hmacKey(bytes("WebAppData"), "sign"), bytes(opts.botToken));
      valid = await crypto.subtle.verify("HMAC", await hmacKey(new Uint8Array(secret), "verify"), fromHex(hash), bytes(check));
    } else if (opts.botId) {
      if (!signature) return null;
      const key = await crypto.subtle.importKey("raw", fromHex(opts.publicKey ?? TELEGRAM_PUBLIC_KEY), { name: "Ed25519" }, false, ["verify"]);
      valid = await crypto.subtle.verify({ name: "Ed25519" }, key, fromBase64Url(signature), bytes(`${opts.botId}:WebAppData\n${check}`));
    }
    if (!valid) return null;
    const age = (opts.now ?? Date.now()) / 1000 - Number(params.get("auth_date"));
    if (!(age >= -300 && age <= MAX_AGE_SECONDS)) return null;
    const user = userSchema.safeParse(JSON.parse(params.get("user") ?? "null"));
    return user.success ? user.data : null;
  } catch {
    return null;
  }
}
