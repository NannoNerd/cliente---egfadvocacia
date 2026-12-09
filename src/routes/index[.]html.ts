import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/index.html")({
  server: { handlers: { GET: async () => (await import("@/lib/egf.server")).renderHome() } },
});
