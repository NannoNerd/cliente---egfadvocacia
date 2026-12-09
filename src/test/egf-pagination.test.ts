import { describe, expect, it, vi } from "vitest";
import { blogDocument } from "@/lib/egf.server";

function payload(page: number) {
  return { page, total: 37, posts: Array.from({ length: page === 5 ? 1 : 9 }, (_, index) => ({
    title: `Página ${page} artigo ${index}`, date: "2026-06-09", summary: "Resumo",
    image: "posts/imgs/post2026-06-09.jpg", url: `/posts/page-${page}-${index}.html`,
  })) };
}

function setup() {
  const requests: { page: number; resolve: (response: Response) => void; reject: (error: Error) => void }[] = [];
  const fetch = vi.fn((url: string) => new Promise<Response>((resolve, reject) => {
    requests.push({ page: Number(new URL(url, "http://localhost").searchParams.get("page")), resolve, reject });
  }));
  const scroll = vi.fn();
  const error = vi.fn();
  const generated = blogDocument(payload(1));
  document.body.innerHTML = generated;
  const script = [...generated.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)?.[1];
  if (!script) throw new Error("Generated blog script missing");
  let render!: (page: number, shouldScroll?: boolean) => Promise<void>;
  const instrumented = script.replace("console.log('Blog carregado com', posts.length, 'posts');", "capture(renderPosts);");
  new Function("document", "fetch", "window", "console", "capture", instrumented)(
    { body: document.body, querySelector: (selector: string) => document.querySelector(selector),
      getElementById: (id: string) => document.getElementById(id),
      addEventListener: (_event: string, callback: () => void) => callback() },
    fetch, { scrollTo: scroll }, { error }, (fn: typeof render) => { render = fn; },
  );
  const active = () => document.querySelector(".blog-page-btn.active")?.textContent;
  const titles = () => [...document.querySelectorAll("#blog-grid h3")].map((el) => el.textContent);
  const click = (page: number) => {
    const button = document.querySelector<HTMLButtonElement>(`#blog-pagination button[data-page="${page}"]`);
    if (!button) throw new Error(`Page ${page} button missing`);
    button.click();
  };
  const answer = (index: number, page: number, status = 200) => {
    const request = requests[index];
    if (!request) throw new Error("Expected pagination request missing");
    request.resolve(new Response(JSON.stringify(payload(page)), { status }));
  };
  return { requests, render, scroll, error, active, titles, click, answer };
}

describe("Integração da paginação EGF", () => {
  it("mantém primeira, intermediária e última páginas com 9/9/1 artigos", async () => {
    const app = setup();
    expect(app.active()).toBe("1");
    expect(app.titles()).toEqual(payload(1).posts.map((post) => post.title));
    for (const page of [3, 5]) {
      const pending = app.render(page, true);
      app.answer(app.requests.length - 1, page);
      await pending;
      expect(app.active()).toBe(String(page));
      expect(app.titles()).toEqual(payload(page).posts.map((post) => post.title));
    }
  });

  it("não altera artigos, indicador ou rolagem durante o carregamento", async () => {
    const app = setup();
    const pending = app.render(3, true);
    expect(app.active()).toBe("1");
    expect(app.titles()).toEqual(payload(1).posts.map((post) => post.title));
    expect(app.scroll).not.toHaveBeenCalled();
    app.answer(0, 3);
    await pending;
    expect(app.active()).toBe("3");
    expect(app.scroll).toHaveBeenCalledTimes(1);
  });

  it("ignora resposta antiga que chega depois da mais recente", async () => {
    const app = setup();
    const older = app.render(2, true);
    const latest = app.render(3, true);
    app.answer(1, 3);
    await latest;
    app.answer(0, 2);
    await older;
    expect(app.active()).toBe("3");
    expect(app.titles()).toEqual(payload(3).posts.map((post) => post.title));
    expect(app.scroll).toHaveBeenCalledTimes(1);
  });

  it("preserva resultado em erro HTTP e permite repetir o mesmo clique", async () => {
    const app = setup();
    app.click(3);
    app.answer(0, 3, 500);
    await vi.waitFor(() => expect(app.error).toHaveBeenCalledTimes(1));
    expect(app.active()).toBe("1");
    expect(app.titles()).toEqual(payload(1).posts.map((post) => post.title));
    expect(app.scroll).not.toHaveBeenCalled();
    app.click(3);
    expect(app.requests.map((request) => request.page)).toEqual([3, 3]);
    app.answer(1, 3);
    await vi.waitFor(() => expect(app.active()).toBe("3"));
    expect(app.titles()).toEqual(payload(3).posts.map((post) => post.title));
  });

  it("ignora sucesso antigo mesmo quando a requisição mais recente falha", async () => {
    const app = setup();
    const older = app.render(2, true);
    const latest = app.render(3, true);
    app.answer(1, 3, 500);
    await latest;
    app.answer(0, 2);
    await older;
    expect(app.active()).toBe("1");
    expect(app.titles()).toEqual(payload(1).posts.map((post) => post.title));
    expect(app.scroll).not.toHaveBeenCalled();
  });

  it("retorno à primeira página invalida uma resposta ainda pendente", async () => {
    const app = setup();
    const intermediate = app.render(3, true);
    app.answer(0, 3);
    await intermediate;
    const older = app.render(2, true);
    app.click(1);
    app.answer(1, 2);
    await older;
    expect(app.active()).toBe("1");
    expect(app.titles()).toEqual(payload(1).posts.map((post) => post.title));
    expect(app.scroll).toHaveBeenCalledTimes(2);
  });

  it.each(["network", "json", "wrong-page"])("preserva a página em falha %s", async (failure) => {
    const app = setup();
    const pending = app.render(3, true);
    const request = app.requests[0];
    if (!request) throw new Error("Expected request missing");
    if (failure === "network") request.reject(new Error("Network failure"));
    else if (failure === "json") request.resolve(new Response("invalid json"));
    else app.answer(0, 2);
    await pending;
    expect(app.active()).toBe("1");
    expect(app.titles()).toEqual(payload(1).posts.map((post) => post.title));
    expect(app.scroll).not.toHaveBeenCalled();
    expect(app.error).toHaveBeenCalledTimes(1);
  });
});
