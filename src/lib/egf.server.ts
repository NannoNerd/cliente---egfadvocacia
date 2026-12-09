import homeTemplate from "../../source/egf/index.html?raw";
import blogTemplate from "../../source/egf/blog.html?raw";
import officesTemplate from "../../source/egf/escritorios.html?raw";
import detailTemplate from "../../source/egf/posts/2026/06/2026-06-09-bpc-loas-conheca-as-novas-regras-que-facilitam-o-acesso-ao-benefício.html?raw";
import { detailDocument, HOME_NEWS_COUNT, homeCard, newsRange, withAdminLink } from "./egf-news";
import { publicClient } from "./egf-supabase.server";

function html(document: string) {
  return new Response(withAdminLink(document), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

export async function renderHome() {
  const { data, error } = await publicClient().from("news")
    .select("*").eq("published", true).order("listing_date", { ascending: false }).order("path").limit(HOME_NEWS_COUNT);
  if (error) throw error;
  return html(homeTemplate.replace(/(<div id="blog-home-grid" class="blog-grid">)[\s\S]*?(<\/div>\s*<div class="text-center">)/,
    (_match, open: string, close: string) => open + (data ?? []).map(homeCard).join("\n") + close));
}

export async function newsPage(page: number) {
  const range = newsRange(page);
  const { data, error, count } = await publicClient().from("news")
    .select("path,listing_title,listing_date,listing_summary,image_path", { count: "exact" })
    .eq("published", true).order("listing_date", { ascending: false }).order("path").range(range.start, range.end);
  if (error) throw error;
  return { posts: (data ?? []).map((item) => ({ title: item.listing_title, date: item.listing_date, summary: item.listing_summary, image: item.image_path, url: item.path })), total: count ?? 0, page: range.page };
}

export function blogDocument(first: Awaited<ReturnType<typeof newsPage>>) {
  const json = JSON.stringify(first).replace(/</g, "\\u003c");
  let document = blogTemplate.replace(/const postsData = \[[\s\S]*?\n\s*\];/, () => `const initialNews = ${json};
            const postsData = initialNews.posts;
            let totalPosts = initialNews.total;
            const newsText = (value) => String(value).replace(/[&<>"']/g, (char) =>
                ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);`);
  document = document.replace(/\$\{post\.(image|title|date|summary|url)\}/g,
    (_token, field: string) => "${newsText(post." + field + ")}");
  document = document.replace("function renderPosts(page) {", `let newsRequestSequence = 0;
            async function renderPosts(page, shouldScroll = false) {
                const requestSequence = ++newsRequestSequence;
                try {
                    let result = initialNews;
                    if (page !== initialNews.page) {
                        const response = await fetch('/api/news?page=' + page);
                        if (!response.ok) throw new Error('Não foi possível carregar as notícias');
                        result = await response.json();
                    }
                    if (requestSequence !== newsRequestSequence) return;
                    if (result.page !== page || !Array.isArray(result.posts) || !Number.isFinite(result.total)) {
                        throw new Error('Resposta de notícias inválida');
                    }
                    posts = result.posts;
                    totalPosts = result.total;
                    currentPage = page;
                    drawPosts(page);
                    renderPagination();
                    if (shouldScroll) window.scrollTo({ top: blogGrid.offsetTop - 60, behavior: 'smooth' });
                } catch (error) {
                    if (requestSequence === newsRequestSequence) console.error('Não foi possível carregar as notícias', error);
                }
            }

            function drawPosts(page) {`)
    .replace("const pagePosts = posts.slice(start, end);", "const pagePosts = posts;")
    .replace("Math.ceil(posts.length / POSTS_PER_PAGE)", "Math.ceil(totalPosts / POSTS_PER_PAGE)")
    .replace(/currentPage = page;\s*renderPosts\(currentPage\);\s*renderPagination\(\);\s*window\.scrollTo\(\{ top: blogGrid\.offsetTop - 60, behavior: 'smooth' \}\);/, "renderPosts(page, true);");
  return document;
}

export async function renderBlog() {
  return html(blogDocument(await newsPage(1)));
}

export function renderOffices() { return html(officesTemplate); }

export async function renderArticle(path: string) {
  const { data, error } = await publicClient().from("news").select("*").eq("published", true).eq("path", path).maybeSingle();
  if (error) throw error;
  if (!data) return new Response("Notícia não encontrada", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  const template = detailTemplate.replace(/(<article\b[^>]*>)[\s\S]*?(<\/article>)/, "$1{{EGF_CONTENT}}$2");
  return html(detailDocument(data, template));
}
