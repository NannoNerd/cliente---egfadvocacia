import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/admin/entrar")({
  server: { handlers: { POST: async ({ request }) =>
    (await import("@/lib/egf-admin.server")).requestNewsAdminLink(request),
  } },
});
