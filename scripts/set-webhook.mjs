// Registers the bot webhook with Telegram. Run inside the app container:
//   docker compose exec bulls node scripts/set-webhook.mjs
// Needs TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET and PUBLIC_URL. The token is never printed.
const token = process.env.TELEGRAM_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
const publicUrl = process.env.PUBLIC_URL;

const missing = Object.entries({ TELEGRAM_BOT_TOKEN: token, TELEGRAM_WEBHOOK_SECRET: secret, PUBLIC_URL: publicUrl })
  .filter(([, value]) => !value)
  .map(([name]) => name);
if (missing.length) {
  console.error(`missing environment variables: ${missing.join(", ")}`);
  process.exit(1);
}
if (!publicUrl.startsWith("https://")) {
  console.error("PUBLIC_URL must start with https://");
  process.exit(1);
}
if (!/^[A-Za-z0-9_-]{1,256}$/.test(secret)) {
  console.error("TELEGRAM_WEBHOOK_SECRET may contain only A-Z, a-z, 0-9, _ and -, up to 256 characters");
  process.exit(1);
}

const url = `${publicUrl.replace(/\/+$/, "")}/api/public/telegram/webhook`;
const hide = (text) => String(text).split(token).join("<token>");

try {
  const response = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, secret_token: secret, allowed_updates: ["message"] }),
  });
  const result = await response.json().catch(() => ({}));
  console.log(`webhook url: ${url}`);
  console.log(`telegram: ${response.status} ok=${result.ok === true}${result.description ? ` (${hide(result.description)})` : ""}`);
  process.exit(response.ok && result.ok === true ? 0 : 1);
} catch (error) {
  console.error(`request failed: ${hide(error instanceof Error ? error.message : error)}`);
  process.exit(1);
}
