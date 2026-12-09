import { createFileRoute } from "@tanstack/react-router";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "EGF Advocacia" }, { name: "description", content: "EGF Advocacia — compromisso com seus direitos." }, { property: "og:title", content: "EGF Advocacia" }, { property: "og:description", content: "EGF Advocacia — compromisso com seus direitos." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  server: { handlers: { GET: async () => (await import("@/lib/egf.server")).renderHome() } },
  component: Index,
});

// IMPORTANT: Replace this placeholder. See ./README.md for routing conventions.
function Index() {
  return <a href="/index.html">EGF Advocacia</a>;
}
