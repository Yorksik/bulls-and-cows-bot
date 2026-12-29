import { createFileRoute } from "@tanstack/react-router";

const headers = { "cache-control": "no-store" };

// Liveness for the self-hosted server: checks the database there, and only the app itself elsewhere.
export const Route = createFileRoute("/api/health")({
  server: { handlers: { GET: async () => {
    const { isSelfHosted } = await import("@/lib/app-mode.server");
    if (!isSelfHosted()) return Response.json({ status: "ok" }, { headers });
    try {
      const { pingDb } = await import("@/lib/pg-client.server");
      await pingDb();
      return Response.json({ status: "ok", db: "ok" }, { headers });
    } catch (error) {
      console.error(error);
      return Response.json({ status: "error", db: "error" }, { status: 503, headers });
    }
  } } },
});
