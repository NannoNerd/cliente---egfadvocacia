import { createFileRoute } from "@tanstack/react-router";
import type { Session } from "@supabase/supabase-js";
import { BookOpen, ChevronLeft, LockKeyhole, LogOut, Plus } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { formatNewsDate, type NewsEditor, type NewsSummary } from "@/lib/egf-admin";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import "@/components/egf-admin.css";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Administração de notícias | EGF Advocacia" }, { name: "robots", content: "noindex" }] }),
  component: Administration,
});

async function newsRequest<T>(token: string, path?: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  const query = path ? `?${new URLSearchParams({ path })}` : "";
  const response = await fetch(`/api/admin/noticias${query}`, { ...init, headers, cache: "no-store" });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error ?? "Não foi possível acessar as notícias.");
  return result as T;
}

function Administration() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let active = true;
    try {
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
        if (active) setSession(next);
      });
      void supabase.auth.getSession().then(({ data, error }) => {
        if (!active) return;
        setSession(data.session);
        if (error) setAuthError("Não foi possível validar a sessão. Solicite um novo link.");
      }).catch(() => {
        if (!active) return;
        setAuthError("A autenticação está indisponível. Tente novamente.");
        setSession(null);
      });
      return () => { active = false; subscription.unsubscribe(); };
    } catch {
      setAuthError("A autenticação está indisponível. Tente novamente.");
      setSession(null);
      return undefined;
    }
  }, []);

  async function signOut() {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) setAuthError("Não foi possível encerrar a sessão. Tente novamente.");
  }

  return (
    <div className="egf-admin">
      <header className="egf-admin-header">
        <div className="egf-admin-header-inner">
          <a href="/" className="egf-admin-brand" aria-label="EGF Advocacia – início">
            <img src="/img/logo.png" alt="EGF Advocacia" />
          </a>
          {session && (
            <button className="egf-admin-button egf-admin-light" type="button" onClick={() => void signOut()}>
              <LogOut size={16} aria-hidden="true" /> Sair
            </button>
          )}
        </div>
      </header>
      <main className={session ? "egf-admin-section" : "egf-admin-login-area"}>
        {authError && <p className="egf-admin-error" role="alert">{authError}</p>}
        {session === undefined ? <p role="status">Verificando sessão…</p> :
          session ? <Dashboard key={session.user.id} token={session.access_token} /> : <AdminLogin />}
      </main>
    </div>
  );
}

function AdminLogin() {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setSending(true);
    setError("");
    setSent(false);
    try {
      const response = await fetch("/api/admin/entrar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Não foi possível solicitar o link.");
      setSent(true);
    } catch (reason) {
      setError((reason as Error).message || "Não foi possível solicitar o link. Tente novamente.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="egf-admin-card egf-admin-login">
      <span className="egf-admin-emblem"><LockKeyhole size={24} aria-hidden="true" /></span>
      <h1>Área administrativa</h1>
      <p>Use o e-mail autorizado para receber o link de acesso.</p>
      <form onSubmit={(event) => void login(event)} className="egf-admin-form">
        <label>E-mail <input type="email" name="email" autoComplete="email" required /></label>
        <button className="egf-admin-button egf-admin-primary" disabled={sending} type="submit">
          {sending ? "Solicitando…" : "Receber link de acesso"}
        </button>
      </form>
      {sent && <p className="egf-admin-notice" role="status">Se a conta estiver autorizada, você receberá o link por e-mail.</p>}
      {error && <p className="egf-admin-error" role="alert">{error}</p>}
    </section>
  );
}

function Dashboard({ token }: { token: string }) {
  const [items, setItems] = useState<NewsSummary[] | null>(null);
  const [editing, setEditing] = useState<NewsEditor | "new" | null>(null);
  const [opening, setOpening] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    void newsRequest<{ news: NewsSummary[] }>(token, undefined, { signal: controller.signal })
      .then(({ news }) => { if (!controller.signal.aborted) setItems(news); })
      .catch((reason: Error) => { if (!controller.signal.aborted) setError(reason.message); });
    return () => controller.abort();
  }, [token, refresh]);

  async function open(path: string) {
    setOpening(true);
    setError("");
    setNotice("");
    try {
      const { news } = await newsRequest<{ news: NewsEditor }>(token, path);
      setEditing(news);
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setOpening(false);
    }
  }

  function finish(message: string) {
    setEditing(null);
    setNotice(message);
    setRefresh((value) => value + 1);
  }

  if (editing) {
    return <NewsForm key={editing === "new" ? "new" : editing.path}
      token={token} news={editing === "new" ? undefined : editing}
      onFinish={finish} onBack={() => setEditing(null)} />;
  }

  return (
    <>
      <div className="egf-admin-section-heading">
        <div><h1>Notícias</h1>{items && <p>{items.length} {items.length === 1 ? "notícia" : "notícias"}</p>}</div>
        {items && <button className="egf-admin-button egf-admin-primary" type="button" disabled={opening}
          onClick={() => { setNotice(""); setEditing("new"); }}>
          <Plus size={18} aria-hidden="true" /> Nova notícia
        </button>}
      </div>
      {error && <p className="egf-admin-error" role="alert">{error}</p>}
      {notice && <p className="egf-admin-notice" role="status">{notice}</p>}
      {!items && !error && <p role="status">Carregando notícias…</p>}
      {items?.length === 0 && <p className="egf-admin-card">Nenhuma notícia cadastrada.</p>}
      {items && items.length > 0 && (
        <ul className="egf-admin-list">
          {items.map((item) => (
            <li key={item.path} className="egf-admin-card egf-admin-row">
              <div>
                <h2>{item.listing_title}</h2>
                <p className="egf-admin-meta"><time dateTime={item.listing_date}>{formatNewsDate(item.listing_date)}</time>
                  <span className={item.published ? "egf-admin-status egf-admin-published" : "egf-admin-status"}>
                    {item.published ? "Publicada" : "Rascunho"}
                  </span>
                </p>
              </div>
              <div className="egf-admin-row-actions">
                {item.published && <a className="egf-admin-button egf-admin-text" href={item.path}>
                  <BookOpen size={16} aria-hidden="true" /> Ver
                </a>}
                <button className="egf-admin-button egf-admin-light" type="button" disabled={opening}
                  aria-label={`Editar ${item.listing_title}`} onClick={() => void open(item.path)}>Editar</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function dateToday() {
  const parts = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts();
  return ["year", "month", "day"].map((type) => parts.find((part) => part.type === type)?.value).join("-");
}

function NewsForm({ token, news, onFinish, onBack }: {
  token: string;
  news: NewsEditor | undefined;
  onFinish: (message: string) => void;
  onBack: () => void;
}) {
  const body = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (body.current) body.current.innerHTML = news?.body ?? "";
  }, [news]);

  function format(command: string, value?: string) {
    body.current?.focus();
    document.execCommand(command, false, value);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const published = button ? button.value === "true" : Boolean(news?.published);
    const form = new FormData(event.currentTarget);
    form.set("body", body.current?.innerHTML ?? "");
    form.set("published", String(published));
    setBusy(true);
    setError("");
    try {
      await newsRequest<{ news: NewsEditor }>(token, news?.path, {
        method: news ? "PATCH" : "POST",
        body: form,
        ...(news ? { headers: { "If-Match": `"${news.revision}"` } } : {}),
      });
      onFinish(published ? "Notícia publicada." : "Rascunho salvo.");
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!news || busy) return;
    setBusy(true);
    setError("");
    try {
      await newsRequest(token, news.path, { method: "DELETE", headers: { "If-Match": `"${news.revision}"` } });
      onFinish("Notícia excluída.");
    } catch (reason) {
      setError((reason as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button className="egf-admin-button egf-admin-text egf-admin-back" type="button" onClick={onBack} disabled={busy}>
        <ChevronLeft size={18} aria-hidden="true" /> Voltar às notícias
      </button>
      <section className="egf-admin-card egf-admin-editor">
        <h1>{news ? "Editar notícia" : "Nova notícia"}</h1>
        <form className="egf-admin-form" onSubmit={(event) => void save(event)}>
          <label>Título <input name="title" maxLength={250} required defaultValue={news?.title} /></label>
          <div className="egf-admin-form-columns">
            <label>Data de publicação <input name="date" type="date" required defaultValue={news?.date ?? dateToday()} /></label>
            <label>Imagem de capa <input name="cover" type="file" accept="image/jpeg,image/png,image/webp" />
              <small>JPG, PNG ou WebP, até 5 MB.</small>
              {news?.cover && <small>Capa atual {news.cover.split("/").at(-1)}</small>}
            </label>
          </div>
          <label>Resumo <textarea name="summary" rows={3} maxLength={1200} defaultValue={news?.summary} /></label>
          <div className="egf-admin-content">
            <span id="egf-editor-label">Conteúdo</span>
            <div className="egf-admin-toolbar" role="toolbar" aria-label="Formatação do texto">
              <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => format("bold")}><b>Negrito</b></button>
              <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => format("italic")}><i>Itálico</i></button>
              <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => format("formatBlock", "h3")}>Subtítulo</button>
              <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => format("insertUnorderedList")}>Lista</button>
            </div>
            <div ref={body} className="egf-admin-editable" role="textbox" aria-multiline="true"
              aria-labelledby="egf-editor-label" contentEditable suppressContentEditableWarning
              onPaste={(event) => {
                event.preventDefault();
                document.execCommand("insertText", false, event.clipboardData.getData("text/plain"));
              }}
              onDrop={(event) => event.preventDefault()} />
          </div>
          {error && <p className="egf-admin-error" role="alert">{error}</p>}
          <div className="egf-admin-form-actions">
            {news && (
              <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
                <AlertDialogTrigger asChild>
                  <button className="egf-admin-button egf-admin-danger" type="button" disabled={busy}>Excluir notícia</button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Excluir notícia?</AlertDialogTitle>
                    <AlertDialogDescription>“{news.title}” será excluída do blog e do painel.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={() => void remove()}>Excluir</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            <button className="egf-admin-button egf-admin-light" type="submit" name="published" value="false" disabled={busy}>
              Salvar rascunho
            </button>
            <button className="egf-admin-button egf-admin-primary" type="submit" name="published" value="true" disabled={busy}>
              {busy ? "Salvando…" : news?.published ? "Salvar publicação" : "Publicar"}
            </button>
          </div>
        </form>
      </section>
    </>
  );
}
