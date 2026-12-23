import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { DUEL_CODE } from "./duel";
import { isValidGuess } from "./game";
import * as duels from "./duel.server";

// `auth` is Telegram's signed launch data; the server verifies it on every call.
const auth = z.string().min(1).max(8192);
const code = z.string().trim().toUpperCase().regex(DUEL_CODE);
const digits = z.string().refine(isValidGuess);
const member = z.object({ auth, code });

export const createDuel = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ auth }).parse(d))
  .handler(({ data }) => duels.safe(() => duels.createDuel(data.auth)));

export const joinDuel = createServerFn({ method: "POST" })
  .inputValidator((d) => member.parse(d))
  .handler(({ data }) => duels.safe(() => duels.joinDuel(data.auth, data.code)));

export const getDuel = createServerFn({ method: "POST" })
  .inputValidator((d) => member.parse(d))
  .handler(({ data }) => duels.safe(() => duels.getDuel(data.auth, data.code)));

export const setDuelSecret = createServerFn({ method: "POST" })
  .inputValidator((d) => member.extend({ secret: digits }).parse(d))
  .handler(({ data }) => duels.safe(() => duels.setDuelSecret(data.auth, data.code, data.secret)));

export const guessDuel = createServerFn({ method: "POST" })
  .inputValidator((d) => member.extend({ digits }).parse(d))
  .handler(({ data }) => duels.safe(() => duels.guessDuel(data.auth, data.code, data.digits)));

export const giveUpDuel = createServerFn({ method: "POST" })
  .inputValidator((d) => member.parse(d))
  .handler(({ data }) => duels.safe(() => duels.giveUpDuel(data.auth, data.code)));

export const rematchDuel = createServerFn({ method: "POST" })
  .inputValidator((d) => member.parse(d))
  .handler(({ data }) => duels.safe(() => duels.rematchDuel(data.auth, data.code)));
