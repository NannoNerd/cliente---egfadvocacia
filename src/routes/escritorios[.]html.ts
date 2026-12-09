import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/escritorios.html")({
  server: { handlers: { GET: async () => (await import("@/lib/egf.server")).renderOffices() } },
});
