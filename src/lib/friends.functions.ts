import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { DUEL_CODE } from "./duel";
import { safe } from "./duel.server";
import { FRIEND_INVITE } from "./friends";
import * as friends from "./friends.server";

// `auth` is Telegram's signed launch data; the server verifies it on every call.
const auth = z.string().min(1).max(8192);
const friend = z.object({ auth, friendId: z.string().uuid() });

export const getFriends = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ auth }).parse(d))
  .handler(({ data }) => safe(() => friends.getFriends(data.auth)));

export const addFriend = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ auth, token: z.string().regex(FRIEND_INVITE) }).parse(d))
  .handler(({ data }) => safe(() => friends.addFriend(data.auth, data.token)));

export const challengeFriend = createServerFn({ method: "POST" })
  .inputValidator((d) => friend.parse(d))
  .handler(({ data }) => safe(() => friends.challengeFriend(data.auth, data.friendId)));

export const declineChallenge = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ auth, code: z.string().trim().toUpperCase().regex(DUEL_CODE) }).parse(d))
  .handler(({ data }) => safe(() => friends.declineChallenge(data.auth, data.code)));

export const removeFriend = createServerFn({ method: "POST" })
  .inputValidator((d) => friend.parse(d))
  .handler(({ data }) => safe(() => friends.removeFriend(data.auth, data.friendId)));

export const getFriendStatistics = createServerFn({ method: "POST" })
  .inputValidator((d) => friend.parse(d))
  .handler(({ data }) => safe(() => friends.getFriendStatistics(data.auth, data.friendId)));
