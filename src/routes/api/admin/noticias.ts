import { createFileRoute } from "@tanstack/react-router";

async function handle({ request }: { request: Request }) {
  return (await import("@/lib/egf-admin.server")).adminNews(request);
}

export const Route = createFileRoute("/api/admin/noticias")({
  server: { handlers: { GET: handle, POST: handle, PATCH: handle, DELETE: handle } },
});
