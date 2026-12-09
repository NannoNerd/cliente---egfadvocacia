import { describe, expect, it } from "vitest";
import { withAdminLink, type News } from "@/lib/egf-news";
import { editableBody, newsChanges, sanitizeNewsBody } from "@/lib/egf-admin-content.server";
import { isNewsAdmin } from "@/lib/egf-admin.server";

const shortArticle: News = {
  path: "/posts/2026/05/2026-05-04-teste.html",
  listing_title: "Título no blog",
  listing_date: "2026-05-04",
  listing_summary: "Resumo",
  image_path: "posts/imgs/teste.png",
  home_title: null,
  home_date_label: null,
  home_summary: "Resumo na capa do site",
  home_card_html: null,
  detail_title: "Título no artigo",
  detail_date: "2026-05-03",
  detail_date_label: "03/05/2026",
  content_html: '<h1>Título no artigo</h1><p class="post-meta"><time datetime="2026-05-03">03/05/2026</time></p>' +
    '<img src="/posts/imgs/teste.png" alt="Capa"><p>Texto original.</p><p><a href="/blog.html" class="btn-secondary">Voltar ao Blog</a></p>',
  document_html: '<title>Título no artigo</title><article class="post-article">{{EGF_CONTENT}}</article>',
  source_complete: true,
  published: true,
};

const original = {
  title: shortArticle.listing_title,
  date: shortArticle.listing_date,
  summary: shortArticle.listing_summary,
  body: "<p>Texto original.</p>",
  published: true,
};

describe("Administração de notícias", () => {
  it("coloca o cadeado logo após Encontre-nos e evita duplicá-lo", () => {
    const page = '<head></head><nav><ul class="nav-links"><li><a class="btn btn-contact-nav">Encontre-nos</a></li></ul></nav>';
    const result = withAdminLink(page);
    expect(result).toMatch(/Encontre-nos<\/a><a[^>]*href="\/admin"[^>]*aria-label="Área administrativa"/);
    expect(withAdminLink(result)).toBe(result);
    expect(withAdminLink("")).toBe("");
  });

  it("exige a sessão confirmada do endereço configurado", () => {
    const email = "titular@example.test";
    expect(isNewsAdmin({ email: "Titular@example.test", email_confirmed_at: "2026-12-09" }, email)).toBe(true);
    expect(isNewsAdmin({ email }, email)).toBe(false);
    expect(isNewsAdmin({ email: "outra@example.test", email_confirmed_at: "2026-12-09" }, email)).toBe(false);
  });

  it("edita o texto do artigo compacto sem desmontar a capa ou a navegação", () => {
    expect(editableBody(shortArticle)).toBe(original.body);
    expect(newsChanges(shortArticle, original, shortArticle.image_path)).toEqual({});
    const update = newsChanges(shortArticle, { ...original, body: "<p>Texto revisto.</p>" }, shortArticle.image_path);
    expect(update.document_html).toBeUndefined();
    expect(update.content_html).toContain("<h1>Título no artigo</h1>");
    expect(update.content_html).toContain('datetime="2026-05-03"');
    expect(update.content_html).toContain('src="/posts/imgs/teste.png"');
    expect(update.content_html).toContain("<p>Texto revisto.</p>");
    expect(update.content_html).toContain("Voltar ao Blog");
  });

  it("preenche a notícia originalmente vazia quando o administrador adiciona texto", () => {
    const blank = { ...shortArticle, document_html: "", content_html: "", source_complete: false };
    expect(newsChanges(blank, { ...original, body: "" }, blank.image_path)).toEqual({});
    const update = newsChanges(blank, { ...original, body: "<p>Texto autorizado.</p>" }, blank.image_path);
    expect(update).toMatchObject({ document_html: null, content_html: "<p>Texto autorizado.</p>", source_complete: true });
  });

  it("mantém a formatação e descarta elementos ativos do texto recebido", () => {
    const html = '<p style="color:red"><b>Direito</b> &amp; serviço</p><script>remover</script>';
    expect(sanitizeNewsBody(html)).toBe("<p><strong>Direito</strong> &amp; serviço</p>");
  });
});
