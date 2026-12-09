import { parseFragment, type DefaultTreeAdapterTypes } from "parse5";
import { escapeHtml, type News } from "./egf-news";
import { formatNewsDate, type NewsEditor } from "./egf-admin";
import type { Database } from "@/integrations/supabase/types";

type Node = DefaultTreeAdapterTypes.ChildNode;
type Element = DefaultTreeAdapterTypes.Element;
type Location = DefaultTreeAdapterTypes.Element["sourceCodeLocation"];
type NewsInsert = Database["public"]["Tables"]["news"]["Insert"];
type NewsUpdate = Database["public"]["Tables"]["news"]["Update"];

export type NewsFields = Pick<NewsEditor, "title" | "date" | "summary" | "body" | "published">;

export const DEFAULT_NEWS_COVER = "img/logo.png";

const blockTags = new Set(["p", "div", "h2", "h3", "blockquote", "ul", "ol", "li"]);
const inlineTags = new Set(["strong", "em", "u", "a"]);
const discardTags = new Set(["script", "style", "iframe", "object", "embed", "svg", "math", "template"]);
const aliases: Record<string, string> = { b: "strong", i: "em", h1: "h2", h4: "h3", h5: "h3", h6: "h3" };

function isElement(node: Node): node is Element {
  return "tagName" in node;
}

function findElement(nodes: Node[], match: (node: Element) => boolean): Element | undefined {
  for (const node of nodes) {
    if (!isElement(node)) continue;
    if (match(node)) return node;
    const child = findElement(node.childNodes, match);
    if (child) return child;
  }
  return undefined;
}

function hasClass(element: Element, name: string) {
  return element.attrs.some((attr) => attr.name === "class" && attr.value.split(/\s+/).includes(name));
}

function renderSafe(node: Node): string {
  if (node.nodeName === "#text" && "value" in node) return escapeHtml(node.value);
  if (!isElement(node) || discardTags.has(node.tagName)) return "";
  if (node.tagName === "br") return "<br>";

  const contents = node.childNodes.map(renderSafe).join("");
  const tag = aliases[node.tagName] ?? node.tagName;
  if (tag === "a") {
    const href = node.attrs.find((attr) => attr.name === "href")?.value.trim();
    if (!href || !/^(?:https?:\/\/|\/(?![\/\\])|mailto:|#)/i.test(href) || /[\u0000-\u001f\u007f\\]/.test(href)) return contents;
    return `<a href="${escapeHtml(href)}" rel="noopener noreferrer">${contents}</a>`;
  }
  if (!blockTags.has(tag) && !inlineTags.has(tag)) return contents;
  return `<${tag}>${contents}</${tag}>`;
}

export function sanitizeNewsBody(value: string) {
  return parseFragment(value).childNodes.map(renderSafe).join("").trim();
}

export function hasNewsBody(value: string) {
  function readable(nodes: Node[]): boolean {
    return nodes.some((node) =>
      node.nodeName === "#text" && "value" in node
        ? node.value.trim().length > 0
        : isElement(node) && readable(node.childNodes),
    );
  }
  return readable(parseFragment(value).childNodes);
}

function legacyArticle(news: News) {
  const article = parseFragment(news.content_html, { sourceCodeLocationInfo: true });
  const content = findElement(article.childNodes, (node) => hasClass(node, "blog-post-content"));
  const children = content?.childNodes ?? article.childNodes;
  const heading = findElement(children, (node) => node.tagName === "h1");
  const metadata = findElement(children, (node) => hasClass(node, "post-meta"));
  const time = metadata && findElement(metadata.childNodes, (node) => node.tagName === "time");
  const cover = findElement(article.childNodes, (node) =>
    node.tagName === "img" && (!content || hasClass(node, "blog-post-image")));
  const metaEnd = metadata?.sourceCodeLocation?.endOffset;
  if (metaEnd === undefined || !heading) return;

  // In the shorter legacy layout, the cover follows the date and the blog link follows the body.
  const backLink = content ? undefined : article.childNodes.find((node) =>
    isElement(node) && node.tagName === "p" && node.childNodes.some((child) =>
      isElement(child) && child.tagName === "a" && hasClass(child, "btn-secondary") &&
      child.attrs.some((attr) => attr.name === "href" && attr.value === "/blog.html")));
  const start = content ? metaEnd : Math.max(metaEnd, cover?.sourceCodeLocation?.endOffset ?? 0);
  const end = content?.sourceCodeLocation?.endTag?.startOffset ??
    backLink?.sourceCodeLocation?.startOffset ?? news.content_html.length;
  if (end < start) return;
  return { start, end, heading: heading?.sourceCodeLocation, time: time?.sourceCodeLocation, cover: cover?.sourceCodeLocation };
}

export function editableBody(news: News) {
  if (news.document_html === null || news.document_html === "") return sanitizeNewsBody(news.content_html);
  const bounds = legacyArticle(news);
  return sanitizeNewsBody(news.content_html.slice(bounds?.start ?? 0, bounds?.end));
}

export function newNewsPath(title: string, date: string, suffix = "") {
  const slug = title.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").slice(0, 80).replace(/^-+|-+$/g, "") || "noticia";
  return `/posts/${date.slice(0, 4)}/${date.slice(5, 7)}/${date}-${slug}${suffix}.html`;
}

export function newNews(path: string, fields: NewsFields, cover: string): NewsInsert {
  return {
    path,
    listing_title: fields.title,
    listing_date: fields.date,
    listing_summary: fields.summary,
    image_path: cover,
    content_html: fields.body,
    source_complete: hasNewsBody(fields.body),
    published: fields.published,
  };
}

type Replace = { start: number; end: number; value: string };

function htmlAttribute(html: string, name: string, value: string) {
  const escaped = escapeHtml(value);
  const attribute = new RegExp(`\\b${name}\\s*=\\s*(?:"[^"]*"|'[^']*')`, "i");
  return attribute.test(html)
    ? html.replace(attribute, () => `${name}="${escaped}"`)
    : html.replace(/\s*\/?>$/, (end) => ` ${name}="${escaped}"${end}`);
}

function innerEdit(location: Location, value: string): Replace | undefined {
  if (!location?.startTag || !location.endTag) return;
  return { start: location.startTag.endOffset, end: location.endTag.startOffset, value };
}

export function newsChanges(previous: News, fields: NewsFields, cover: string): NewsUpdate {
  const originalBody = editableBody(previous);
  const titleChanged = fields.title !== previous.listing_title;
  const dateChanged = fields.date !== previous.listing_date;
  const summaryChanged = fields.summary !== previous.listing_summary;
  const bodyChanged = fields.body !== originalBody;
  const coverChanged = cover !== previous.image_path;
  const update: NewsUpdate = {};

  if (fields.published !== previous.published) update.published = fields.published;
  if (titleChanged) {
    update.listing_title = fields.title;
    update.detail_title = fields.title;
    update.home_title = null;
  }
  if (dateChanged) {
    update.listing_date = fields.date;
    update.detail_date = fields.date;
    update.detail_date_label = null;
    update.home_date_label = null;
  }
  if (summaryChanged) {
    update.listing_summary = fields.summary;
    update.home_summary = null;
  }
  if (coverChanged) update.image_path = cover;
  if (titleChanged || dateChanged || summaryChanged || coverChanged) update.home_card_html = null;
  if (bodyChanged) update.source_complete = hasNewsBody(fields.body);

  if (previous.document_html === null || (previous.document_html === "" && hasNewsBody(fields.body))) {
    if (bodyChanged) {
      update.content_html = fields.body;
      update.document_html = null;
    }
    return update;
  }

  if (previous.document_html === "") return update;
  if (titleChanged) {
    update.document_html = previous.document_html.replace(/<title>[\s\S]*?<\/title>/i,
      () => `<title>${escapeHtml(fields.title)} - EGF Advocacia</title>`);
  }
  if (!titleChanged && !dateChanged && !bodyChanged && !coverChanged) return update;

  const layout = legacyArticle(previous);
  if (!layout) {
    update.document_html = null;
    update.content_html = fields.body;
    return update;
  }

  const replacements: Replace[] = [];
  const heading = titleChanged && innerEdit(layout.heading, escapeHtml(fields.title));
  if (heading) replacements.push(heading);
  if (dateChanged && layout.time?.startTag && layout.time.endTag) {
    const { startTag, endTag } = layout.time;
    const tag = previous.content_html.slice(startTag.startOffset, startTag.endOffset);
    replacements.push({
      start: startTag.startOffset,
      end: endTag.startOffset,
      value: htmlAttribute(tag, "datetime", fields.date) + formatNewsDate(fields.date),
    });
  }
  if (coverChanged && layout.cover?.startTag) {
    const { startOffset, endOffset } = layout.cover.startTag;
    const tag = previous.content_html.slice(startOffset, endOffset);
    replacements.push({
      start: startOffset,
      end: endOffset,
      value: htmlAttribute(htmlAttribute(tag, "src", `/${cover}`), "alt", fields.title),
    });
  }
  if (bodyChanged) replacements.push({ start: layout.start, end: layout.end, value: `\n${fields.body}\n` });

  if (replacements.length) {
    update.content_html = replacements.sort((a, b) => b.start - a.start)
      .reduce((html, edit) => html.slice(0, edit.start) + edit.value + html.slice(edit.end), previous.content_html);
  }
  return update;
}
