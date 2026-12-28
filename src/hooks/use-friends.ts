import { useQuery } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { duelAuth } from "@/lib/duel-auth";
import { getFriends } from "@/lib/friends.functions";

export const FRIENDS_KEY = ["friends"];

// One shared, polled copy of the friends list: the friends screen reads it often,
// other screens only often enough to show the "new call" dot.
export function useFriends() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const get = useServerFn(getFriends);
  const [auth, setAuth] = useState<string | null>();
  useEffect(() => setAuth(duelAuth()), []);
  const query = useQuery({
    queryKey: [...FRIENDS_KEY, auth],
    enabled: !!auth,
    queryFn: async () => {
      const r = await get({ data: { auth: auth ?? "" } });
      if ("error" in r) throw new Error(r.error);
      return r;
    },
    refetchInterval: path === "/friends" ? 4000 : 20000,
  });
  return { auth, query };
}
