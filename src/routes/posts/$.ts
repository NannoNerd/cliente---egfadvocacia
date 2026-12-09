import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/posts/$")({
  server: { handlers: { GET: async ({ request }) => {
    const path = decodeURIComponent(new URL(request.url).pathname);
    return (await import("@/lib/egf.server")).renderArticle(path);
  } } },
});
