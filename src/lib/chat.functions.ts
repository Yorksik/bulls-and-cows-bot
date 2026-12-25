import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { CHAT_MAX } from "./chat";
import * as chat from "./chat.server";
import { safe } from "./duel.server";

// `auth` is Telegram's signed launch data; the server verifies it on every call.
const auth = z.string().min(1).max(8192);

export const getChat = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ auth }).parse(d))
  .handler(({ data }) => safe(() => chat.getChat(data.auth)));

export const sendChat = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ auth, kind: z.enum(["text", "phrase", "sticker"]), body: z.string().min(1).max(CHAT_MAX * 2) }).parse(d))
  .handler(({ data }) => safe(() => chat.sendChat(data.auth, data.kind, data.body)));
