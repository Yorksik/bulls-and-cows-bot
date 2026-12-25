import { useQuery } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { getChat } from "@/lib/chat.functions";
import { duelAuth } from "@/lib/duel-auth";

export const CHAT_KEY = ["chat"];

// One shared, polled copy of the duel chat: the chat screen reads it often,
// other screens only often enough to show the "new message" dot.
export function useChat() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const get = useServerFn(getChat);
  const [auth, setAuth] = useState<string | null>();
  useEffect(() => setAuth(duelAuth()), []);
  const query = useQuery({
    queryKey: CHAT_KEY,
    enabled: !!auth,
    queryFn: async () => {
      const r = await get({ data: { auth: auth ?? "" } });
      if ("error" in r) throw new Error(r.error);
      return r;
    },
    refetchInterval: path === "/chat" ? 2000 : path.startsWith("/duel/") ? 4000 : 20000,
  });
  return { auth, query };
}
