import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/midia/noticias/$file")({
  server: { handlers: { GET: async ({ params }) =>
    (await import("@/lib/egf-admin.server")).publishedNewsCover(params.file),
  } },
});
