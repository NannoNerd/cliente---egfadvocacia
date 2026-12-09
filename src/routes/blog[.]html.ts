import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/blog.html")({
  server: { handlers: { GET: async () => (await import("@/lib/egf.server")).renderBlog() } },
});
