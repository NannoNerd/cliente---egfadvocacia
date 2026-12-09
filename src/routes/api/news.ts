import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/api/news")({
  server: { handlers: { GET: async ({ request }) => {
    const raw = Number(new URL(request.url).searchParams.get("page") ?? 1);
    if (!Number.isSafeInteger(raw) || raw < 1) return new Response("Página inválida", { status: 400 });
    const result = await (await import("@/lib/egf.server")).newsPage(raw);
    return Response.json(result, { headers: { "cache-control": "no-store" } });
  } } },
});
