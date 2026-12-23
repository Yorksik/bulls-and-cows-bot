// @vitest-environment node
import { createHmac, generateKeyPairSync, sign } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyInitData } from "./telegram-auth.server";

const now = 1_800_000_000_000;
const fields = { auth_date: String(now / 1000 - 60), query_id: "q1", user: JSON.stringify({ id: 42, first_name: "Rov" }) };
const check = Object.entries(fields).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join("\n");
const token = "123456:test-token";
const hash = createHmac("sha256", createHmac("sha256", "WebAppData").update(token).digest()).update(check).digest("hex");
const withHash = new URLSearchParams({ ...fields, hash }).toString();

describe("Telegram sign-in", () => {
  it("accepts launch data signed with the bot token", async () => {
    expect(await verifyInitData(withHash, { botToken: token, now })).toMatchObject({ id: 42, first_name: "Rov" });
  });
  it("rejects forged, foreign and stale launch data", async () => {
    const forged = new URLSearchParams({ ...fields, user: JSON.stringify({ id: 7 }), hash }).toString();
    expect(await verifyInitData(forged, { botToken: token, now })).toBeNull();
    expect(await verifyInitData(withHash, { botToken: "999:other", now })).toBeNull();
    expect(await verifyInitData(withHash, { botToken: token, now: now + 25 * 3600 * 1000 })).toBeNull();
    expect(await verifyInitData(withHash, { now })).toBeNull();
    expect(await verifyInitData("", { botToken: token, now })).toBeNull();
  });
  it("accepts Telegram's public signature only for this bot", async () => {
    const { publicKey, privateKey } = generateKeyPairSync("ed25519");
    const publicHex = Buffer.from(publicKey.export({ format: "jwk" }).x ?? "", "base64url").toString("hex");
    const signature = sign(null, Buffer.from(`123456:WebAppData\n${check}`), privateKey).toString("base64url");
    const data = new URLSearchParams({ ...fields, signature, hash: "0" }).toString();
    expect(await verifyInitData(data, { botId: "123456", publicKey: publicHex, now })).toMatchObject({ id: 42 });
    expect(await verifyInitData(data, { botId: "654321", publicKey: publicHex, now })).toBeNull();
    expect(await verifyInitData(data, { botId: "123456", now })).toBeNull();
  });
});
