import type { Database } from "@/integrations/supabase/types";

export type News = Database["public"]["Tables"]["news"]["Row"];
export const NEWS_PAGE_SIZE = 9;
export const HOME_NEWS_COUNT = 3;

export function withAdminLink(document: string) {
  if (document.includes('href="/admin-link.css"')) return document;
  const icon = '<span class="egf-admin-lock-shape" aria-hidden="true"></span>';
  const link = (className: string) => `<a class="${className}" href="/admin" aria-label="Área administrativa" title="Área administrativa">${icon}</a>`;
  const contact = /<li>(\s*<a\b(?=[^>]*\bbtn-contact-nav\b)[^>]*>\s*Encontre-nos\s*<\/a>\s*)<\/li>/i;
  const withLink = contact.test(document)
    ? document.replace(contact, (_item, anchor: string) => `<li class="egf-nav-actions">${anchor}${link("egf-admin-menu-link")}</li>`)
    : document.replace(/(<ul class="nav-links">[\s\S]*?<\/ul>)/i, (_, list: string) =>
      list + link("egf-admin-menu-link egf-admin-short-menu"));

  return withLink === document ? document
    : withLink.replace("</head>", '<link rel="stylesheet" href="/admin-link.css">\n</head>');
}

export function newsRange(page: number) {
  const safePage = Math.max(1, Math.floor(Number.isFinite(page) ? page : 1));
  return { page: safePage, start: (safePage - 1) * NEWS_PAGE_SIZE, end: safePage * NEWS_PAGE_SIZE - 1 };
}

export function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
}

export function homeCard(news: News) {
  if (news.home_card_html) return news.home_card_html;
  const title = escapeHtml(news.home_title ?? news.listing_title);
  const date = news.home_date_label ?? news.listing_date.split("-").reverse().join("/");
  return `<article class="blog-post-card">
    <img src="/${escapeHtml(news.image_path.replace(/^\//, ""))}" alt="${title}" class="blog-post-image">
    <div class="blog-post-content"><h3>${title}</h3>
    <p class="post-meta">Publicado em <time datetime="${escapeHtml(news.listing_date)}">${escapeHtml(date)}</time></p>
    <p>${escapeHtml(news.home_summary ?? news.listing_summary)}</p>
    <a href="${escapeHtml(news.path)}" class="read-more">Leia Mais</a></div></article>`;
}

export function detailDocument(news: News, template: string) {
  // The original zero-byte document remains zero-byte: no invented article.
  if (news.document_html !== null) return news.document_html.replace("{{EGF_CONTENT}}", () => news.content_html);
  const title = escapeHtml(news.detail_title ?? news.listing_title);
  const date = news.detail_date ?? news.listing_date;
  const label = news.detail_date_label ?? date.split("-").reverse().join("/");
  const article = `<img src="/${escapeHtml(news.image_path.replace(/^\//, ""))}" alt="${title}" class="blog-post-image" style="height:260px; object-fit:cover;">
    <div class="blog-post-content"><h1>${title}</h1><div class="post-meta">Publicado em <time datetime="${escapeHtml(date)}">${escapeHtml(label)}</time></div>${news.content_html}</div>`;
  return template.replace("{{EGF_CONTENT}}", () => article).replace(/<title>[\s\S]*?<\/title>/,
    () => `<title>${title} - EGF Advocacia</title>`);
}
