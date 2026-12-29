// The only place where server code reads APP_MODE. Without APP_MODE=selfhosted the app
// behaves exactly as in the Lovable preview (Lovable Cloud database, connector gateway).
export function isSelfHosted() {
  return typeof process !== "undefined" && process.env["APP_MODE"] === "selfhosted";
}

// The bot credential differs by mode: the bot's own token when self-hosted, the connector key otherwise.
export function isTelegramConfigured() {
  return Boolean(process.env[isSelfHosted() ? "TELEGRAM_BOT_TOKEN" : "TELEGRAM_API_KEY"]);
}

const REQUIRED = ["DATABASE_URL", "TELEGRAM_BOT_TOKEN", "TELEGRAM_WEBHOOK_SECRET"] as const;

// Called once when the server starts, so a misconfigured server stops at once instead of failing on a request.
export function assertSelfHostedConfig() {
  if (!isSelfHosted()) return;
  const missing = REQUIRED.filter((name) => !process.env[name]);
  if (missing.length) {
    throw new Error(`APP_MODE=selfhosted: missing required environment variables: ${missing.join(", ")}`);
  }
}
