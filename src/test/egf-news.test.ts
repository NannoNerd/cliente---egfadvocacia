import { describe, expect, it } from "vitest";
import { detailDocument, HOME_NEWS_COUNT, homeCard, newsRange, type News } from "@/lib/egf-news";

const news: News = {
  path: "/posts/2026/06/notícia.html", listing_title: "Título da listagem", listing_date: "2026-06-09",
  listing_summary: "Resumo da listagem", image_path: "posts/imgs/post2026-06-09.jpg",
  home_title: "Título da home", home_date_label: "09/06/2026", home_summary: "Resumo diferente da home",
  home_card_html: null, detail_title: "Título do detalhe", detail_date: "2026-06-08", detail_date_label: "08/06/2026",
  content_html: "<p>Conteúdo integral original.</p>", document_html: null, published: true, source_complete: true,
};

describe("Regras das notícias EGF", () => {
  it("pagina exatamente nove notícias sem sobreposição", () => {
    expect(newsRange(1)).toEqual({ page: 1, start: 0, end: 8 });
    expect(newsRange(2)).toEqual({ page: 2, start: 9, end: 17 });
    expect(newsRange(5)).toEqual({ page: 5, start: 36, end: 44 });
  });
  it("limita os destaques da home a três", () => expect(HOME_NEWS_COUNT).toBe(3));
  it("preserva os dados próprios da home sem substituir pelo resumo da listagem", () => {
    const card = homeCard(news);
    expect(card).toContain(news.home_summary);
    expect(card).not.toContain(news.listing_summary);
    expect(card).toContain(news.home_title);
  });
  it("preserva diferenças de data e título do detalhe", () => {
    const result = detailDocument(news, "<title>Original</title><article>{{EGF_CONTENT}}</article>");
    expect(result).toContain(news.detail_title);
    expect(result).toContain('datetime="2026-06-08"');
    expect(result).toContain(news.content_html);
    expect(result).not.toContain(news.listing_title);
  });
  it("não inventa conteúdo para o artigo vazio da fonte", () => {
    expect(detailDocument({ ...news, document_html: "", content_html: "", source_complete: false }, "modelo")).toBe("");
  });
  it("reconstitui o documento original sem normalizar seu HTML", () => {
    expect(detailDocument({ ...news, document_html: "<article>\n{{EGF_CONTENT}}\n</article>" }, "modelo")).toBe("<article>\n<p>Conteúdo integral original.</p>\n</article>");
  });
});
