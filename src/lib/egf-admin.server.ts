import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { User } from "@supabase/supabase-js";
import type { News } from "./egf-news";
import type { NewsEditor } from "./egf-admin";
import { publicClient } from "./egf-supabase.server";
import {
  DEFAULT_NEWS_COVER,
  editableBody,
  newNews,
  newNewsPath,
  newsChanges,
  sanitizeNewsBody,
  type NewsFields,
} from "./egf-admin-content.server";

const bucket = "egf-news-covers";
const mediaPrefix = "midia/noticias/";
const maximumCoverBytes = 5 * 1024 * 1024;
const coverTypes = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
} as const;
const privateHeaders = { "cache-control": "private, no-store", vary: "Authorization" };

class AdminError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

function authorizedEmail() {
  return process.env["EGF_NEWS_ADMIN_EMAIL"]?.trim().toLowerCase() || undefined;
}

export function isNewsAdmin(user: Pick<User, "email" | "email_confirmed_at"> | null, allowed = authorizedEmail()) {
  return Boolean(allowed && user?.email_confirmed_at && user.email?.trim().toLowerCase() === allowed);
}

async function requireNewsAdmin(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer ([A-Za-z0-9_.-]+)$/)?.[1];
  if (!token) throw new AdminError(401, "Entre para acessar as notícias.");

  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) throw new AdminError(401, "Sua sessão expirou. Entre novamente.");
  if (!isNewsAdmin(data.user)) throw new AdminError(403, "Esta conta não tem acesso à administração.");
}

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: privateHeaders });
}

export async function requestNewsAdminLink(request: Request) {
  const origin = new URL(request.url).origin;
  if (request.headers.get("Origin") !== origin) return json({ error: "Origem inválida." }, 403);
  const allowed = authorizedEmail();
  if (!allowed) return json({ error: "O e-mail de administração ainda precisa ser configurado." }, 503);
  if (Number(request.headers.get("content-length") ?? 0) > 2048) return json({ error: "Solicitação inválida." }, 400);

  const input: { email?: unknown } = await request.json().catch(() => ({}));
  const email = typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
  if (!email || email.length > 254) return json({ error: "Informe um e-mail válido." }, 400);
  if (email !== allowed) return json({ ok: true });

  try {
    const { error } = await publicClient().auth.signInWithOtp({
      email: allowed,
      options: { shouldCreateUser: true, emailRedirectTo: new URL("/admin", origin).href },
    });
    if (error?.status === 429) return json({ error: "Aguarde um momento antes de solicitar outro link." }, 429);
    if (error) throw error;
    return json({ ok: true });
  } catch {
    return json({ error: "Não foi possível solicitar o link. Tente novamente." }, 503);
  }
}

function formText(form: FormData, name: keyof NewsFields) {
  const value = form.get(name);
  if (typeof value !== "string") throw new AdminError(400, "Preencha os campos da notícia.");
  return value.trim();
}

function readFields(form: FormData): NewsFields {
  const title = formText(form, "title");
  const date = formText(form, "date");
  const summary = formText(form, "summary");
  const rawBody = formText(form, "body");
  const status = formText(form, "published");

  if (!title || title.length > 250) throw new AdminError(400, "Informe um título de até 250 caracteres.");
  const day = new Date(`${date}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== date) {
    throw new AdminError(400, "Informe uma data de publicação válida.");
  }
  if (summary.length > 1200) throw new AdminError(400, "O resumo pode ter até 1.200 caracteres.");
  if (rawBody.length > 200000) throw new AdminError(400, "O texto da notícia é muito longo.");
  if (status !== "true" && status !== "false") throw new AdminError(400, "Escolha entre rascunho e publicação.");
  return { title, date, summary, body: sanitizeNewsBody(rawBody), published: status === "true" };
}

function coverMatchesType(type: string, bytes: Uint8Array) {
  if (type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/png") return [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value);
  return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
}

async function uploadCover(file: FormDataEntryValue | null) {
  if (file === null || (file instanceof File && file.size === 0 && file.name === "")) return;
  if (!(file instanceof File)) throw new AdminError(400, "Selecione um arquivo para a capa.");
  const extension = coverTypes[file.type as keyof typeof coverTypes];
  if (!extension || !file.size || file.size > maximumCoverBytes) {
    throw new AdminError(400, "Envie uma capa JPG, PNG ou WebP de até 5 MB.");
  }
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (!coverMatchesType(file.type, bytes)) throw new AdminError(400, "O arquivo da capa não corresponde ao formato selecionado.");

  const storage = supabaseAdmin.storage;
  const { data: existing, error: bucketError } = await storage.getBucket(bucket);
  if (!existing && bucketError) {
    const { error } = await storage.createBucket(bucket, {
      public: false,
      allowedMimeTypes: Object.keys(coverTypes),
      fileSizeLimit: maximumCoverBytes,
    });
    if (error) {
      const found = await storage.getBucket(bucket);
      if (!found.data || found.data.public) throw error;
    }
  } else if (!existing || existing.public) {
    throw new AdminError(503, "O armazenamento de capas está indisponível.");
  }

  const name = `${crypto.randomUUID()}.${extension}`;
  const { error } = await storage.from(bucket).upload(name, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  return name;
}

async function revisionFor(news: News) {
  const stable = Object.entries(news).sort(([left], [right]) => left.localeCompare(right));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(stable)));
  return Array.from(new Uint8Array(digest), (part) => part.toString(16).padStart(2, "0")).join("");
}

async function editorFor(news: News): Promise<NewsEditor> {
  return {
    path: news.path,
    title: news.listing_title,
    date: news.listing_date,
    summary: news.listing_summary,
    body: editableBody(news),
    cover: news.image_path,
    published: news.published,
    revision: await revisionFor(news),
  };
}

async function lookup(path: string | null) {
  if (!path || path.length > 350 || !/^\/posts\/\d{4}\/\d{2}\/[^/]+\.html$/.test(path)) {
    throw new AdminError(400, "Informe o endereço da notícia.");
  }
  const { data, error } = await supabaseAdmin.from("news").select("*").eq("path", path).maybeSingle();
  if (error) throw error;
  if (!data) throw new AdminError(404, "Notícia não encontrada.");
  return data;
}

async function verifyRevision(request: Request, news: News) {
  if (request.headers.get("if-match") !== `"${await revisionFor(news)}"`) {
    throw new AdminError(409, "A notícia foi alterada. Reabra a versão atual antes de continuar.");
  }
}

async function readForm(request: Request) {
  const size = Number(request.headers.get("content-length") ?? 0);
  if (size > maximumCoverBytes + 500000) throw new AdminError(413, "O envio excede o tamanho permitido.");
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data;")) throw new AdminError(400, "Formulário inválido.");
  try {
    return await request.formData();
  } catch {
    throw new AdminError(400, "Formulário inválido.");
  }
}

async function save(request: Request, previous: News | null) {
  const form = await readForm(request);
  const fields = readFields(form);
  const uploaded = await uploadCover(form.get("cover"));
  const image = uploaded ? mediaPrefix + uploaded : previous?.image_path ?? DEFAULT_NEWS_COVER;
  try {
    if (previous) {
      const update = newsChanges(previous, fields, image);
      if (!Object.keys(update).length) return json({ news: await editorFor(previous) });
      const { data, error } = await supabaseAdmin.from("news").update(update).eq("path", previous.path).select("*").single();
      if (error) throw error;
      return json({ news: await editorFor(data) });
    }

    const path = newNewsPath(fields.title, fields.date);
    const first = await supabaseAdmin.from("news").insert(newNews(path, fields, image)).select("*").single();
    if (!first.error) return json({ news: await editorFor(first.data) }, 201);
    if (first.error.code !== "23505") throw first.error;

    const unique = newNewsPath(fields.title, fields.date, `-${crypto.randomUUID().slice(0, 8)}`);
    const { data, error } = await supabaseAdmin.from("news").insert(newNews(unique, fields, image)).select("*").single();
    if (error) throw error;
    return json({ news: await editorFor(data) }, 201);
  } catch (error) {
    if (uploaded) {
      // The write may have succeeded if the database connection dropped before returning its result.
      // An unreferenced cover stays private while its write status is uncertain.
      try {
        const referenced = await supabaseAdmin.from("news").select("path").eq("image_path", image).limit(1);
        if (!referenced.error && !referenced.data.length) await supabaseAdmin.storage.from(bucket).remove([uploaded]);
      } catch {
        // Keep the original write error.
      }
    }
    throw error;
  }
}

export async function adminNews(request: Request) {
  try {
    await requireNewsAdmin(request);
    const path = new URL(request.url).searchParams.get("path");
    switch (request.method) {
      case "GET": {
        if (path) return json({ news: await editorFor(await lookup(path)) });
        const { data, error } = await supabaseAdmin.from("news").select("path,listing_title,listing_date,published")
          .order("listing_date", { ascending: false }).order("path");
        if (error) throw error;
        return json({ news: data });
      }
      case "POST":
        return await save(request, null);
      case "PATCH": {
        const previous = await lookup(path);
        await verifyRevision(request, previous);
        return await save(request, previous);
      }
      case "DELETE": {
        const previous = await lookup(path);
        await verifyRevision(request, previous);
        const { data, error } = await supabaseAdmin.from("news").delete().eq("path", previous.path).select("path").maybeSingle();
        if (error) throw error;
        if (!data) throw new AdminError(409, "A notícia já foi removida. Volte à lista para atualizar.");
        return json({ deleted: true });
      }
      default:
        return json({ error: "Método inválido." }, 405);
    }
  } catch (error) {
    if (error instanceof AdminError) return json({ error: error.message }, error.status);
    console.error("Falha na administração de notícias.", error instanceof Error ? error.name : "Lovable Cloud");
    return json({ error: "Não foi possível concluir a operação. Tente novamente." }, 503);
  }
}

export async function publishedNewsCover(name: string) {
  const extension = /^[0-9a-f-]{36}\.(jpg|png|webp)$/.exec(name)?.[1];
  if (!extension) return new Response(null, { status: 404 });
  const { data, error } = await supabaseAdmin.from("news").select("path")
    .eq("published", true).eq("image_path", mediaPrefix + name).limit(1);
  if (error) return new Response(null, { status: 503 });
  if (!data.length) return new Response(null, { status: 404 });

  const download = await supabaseAdmin.storage.from(bucket).download(name);
  if (download.error || !download.data) return new Response(null, { status: 404 });
  return new Response(download.data, {
    headers: {
      "content-type": extension === "jpg" ? "image/jpeg" : "image/" + extension,
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
