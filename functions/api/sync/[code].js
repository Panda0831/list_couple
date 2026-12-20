/* P’tits Pas — API de synchronisation (Cloudflare Pages Functions + KV)
   Une "salle" est identifiée par un code simple, partagé entre deux appareils.
   Les envies sont fusionnées par id avec un horodatage, les suppressions sont
   gardées un moment pour éviter qu’une envie supprimée revienne. */

const KV_BINDING = "PETITS_PAS_SYNC";
const CODE_RE = /^[A-Z0-9]{6}$/;
const KEEP_DELETIONS_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_ITEMS = 2000;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

function cleanCode(raw) {
  const code = String(raw || "").trim().toUpperCase();
  return CODE_RE.test(code) ? code : null;
}

function finiteNumber(value, fallback) {
  return Number.isFinite(value) ? value : fallback;
}

function sanitizeItem(raw, now) {
  if (!raw || typeof raw !== "object" || typeof raw.title !== "string") return null;
  const title = raw.title.trim().slice(0, 90);
  if (!title) return null;
  const createdAt = finiteNumber(raw.createdAt, now);
  return {
    id: typeof raw.id === "string" && raw.id ? raw.id.slice(0, 120) : `envie-${now}-${Math.random().toString(36).slice(2, 9)}`,
    title,
    owner: ["nous", "a", "b"].includes(raw.owner) ? raw.owner : "nous",
    category: ["sortie", "cocooning", "voyage", "surprise"].includes(raw.category) ? raw.category : "sortie",
    done: raw.done === true,
    createdAt,
    doneAt: raw.done === true && Number.isFinite(raw.doneAt) ? raw.doneAt : null,
    updatedAt: finiteNumber(raw.updatedAt, createdAt)
  };
}

function sanitizeDeletion(raw) {
  if (!raw || typeof raw !== "object" || typeof raw.id !== "string" || !raw.id) return null;
  const at = Number.isFinite(raw.at) ? raw.at : null;
  return at ? { id: raw.id.slice(0, 120), at } : null;
}

function sanitizeState(raw, now) {
  const source = raw && typeof raw === "object" ? raw : {};
  const names = source.names && typeof source.names === "object" ? source.names : {};
  const cleanNames = {
    a: typeof names.a === "string" && names.a.trim() ? names.a.trim().slice(0, 18) : "Moi",
    b: typeof names.b === "string" && names.b.trim() ? names.b.trim().slice(0, 18) : "Ma copine"
  };
  const items = Array.isArray(source.items)
    ? source.items.slice(0, MAX_ITEMS).map((item) => sanitizeItem(item, now)).filter(Boolean)
    : [];
  const deletions = Array.isArray(source.deletions)
    ? source.deletions.slice(0, MAX_ITEMS).map(sanitizeDeletion).filter(Boolean)
    : [];
  return {
    names: cleanNames,
    namesUpdatedAt: finiteNumber(source.namesUpdatedAt, 0),
    items,
    deletions,
    updatedAt: finiteNumber(source.updatedAt, now)
  };
}

function mergeStates(local, remote, now) {
  const items = new Map();
  const addItems = (list) => {
    list.forEach((item) => {
      const existing = items.get(item.id);
      if (!existing || item.updatedAt > existing.updatedAt ||
          (item.updatedAt === existing.updatedAt && JSON.stringify(item) > JSON.stringify(existing))) {
        items.set(item.id, item);
      }
    });
  };
  addItems(remote.items);
  addItems(local.items);

  const deletions = new Map();
  [remote.deletions, local.deletions].forEach((list) => {
    list.forEach((entry) => {
      if (!deletions.has(entry.id) || entry.at > deletions.get(entry.id).at) {
        deletions.set(entry.id, entry);
      }
    });
  });

  const kept = Array.from(items.values()).filter((item) => {
    const deleted = deletions.get(item.id);
    return !deleted || item.updatedAt > deleted.at;
  });

  const names = remote.namesUpdatedAt > local.namesUpdatedAt ? remote.names : local.names;
  const namesUpdatedAt = Math.max(remote.namesUpdatedAt, local.namesUpdatedAt);

  return sanitizeState({
    names,
    namesUpdatedAt,
    items: kept,
    deletions: Array.from(deletions.values()).filter((entry) => now - entry.at < KEEP_DELETIONS_MS),
    updatedAt: now
  }, now);
}

async function readState(kv, code, now) {
  const raw = await kv.get(`room:${code}`, "text");
  if (!raw) return sanitizeState(null, now);
  try {
    return sanitizeState(JSON.parse(raw), now);
  } catch (error) {
    return sanitizeState(null, now);
  }
}

export async function onRequest(context) {
  const code = cleanCode(context.params && context.params.code);
  if (!code) return json({ error: "Code invalide." }, 400);

  const kv = context.env && context.env[KV_BINDING];
  if (!kv) {
    return json({ error: "La synchro n’est pas configurée sur ce déploiement (KV manquant)." }, 503);
  }

  const now = Date.now();

  if (context.request.method === "GET") {
    const state = await readState(kv, code, now);
    return json({ ok: true, state });
  }

  if (context.request.method === "PUT" || context.request.method === "POST") {
    let body;
    try {
      body = await context.request.json();
    } catch (error) {
      return json({ error: "Requête invalide." }, 400);
    }

    const local = sanitizeState(body && body.state, now);
    const remote = await readState(kv, code, now);
    const merged = mergeStates(local, remote, now);
    await kv.put(`room:${code}`, JSON.stringify(merged));
    return json({ ok: true, state: merged });
  }

  return json({ error: "Méthode non autorisée." }, 405);
}
