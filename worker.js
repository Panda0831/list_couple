/* P’tits Pas — Worker + assets statiques
   Remplace l’ancienne Pages Function : sert l’app et l’API de synchro KV.
   Le KV est lié sous le nom PETITS_PAS_SYNC dans wrangler.toml. */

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

function sanitizeItem(raw, now) {
  if (!raw || typeof raw !== "object" || typeof raw.title !== "string") return null;
  const title = raw.title.trim().slice(0, 90);
  if (!title) return null;
  const createdAt = Number.isFinite(raw.createdAt) ? raw.createdAt : now;
  return {
    id: typeof raw.id === "string" && raw.id ? raw.id.slice(0, 120) : `envie-${now}-${Math.random().toString(36).slice(2, 9)}`,
    title,
    owner: ["nous", "a", "b"].includes(raw.owner) ? raw.owner : "nous",
    category: ["sortie", "cocooning", "voyage", "surprise"].includes(raw.category) ? raw.category : "sortie",
    done: raw.done === true,
    createdAt,
    doneAt: raw.done === true && Number.isFinite(raw.doneAt) ? raw.doneAt : null,
    updatedAt: Number.isFinite(raw.updatedAt) ? raw.updatedAt : createdAt
  };
}

function sanitizeState(raw, now) {
  const source = raw && typeof raw === "object" ? raw : {};
  const names = source.names && typeof source.names === "object" ? source.names : {};
  const items = Array.isArray(source.items)
    ? source.items.slice(0, MAX_ITEMS).map((item) => sanitizeItem(item, now)).filter(Boolean)
    : [];
  const deletions = Array.isArray(source.deletions)
    ? source.deletions.slice(0, MAX_ITEMS)
      .filter((entry) => entry && typeof entry.id === "string" && entry.id && Number.isFinite(entry.at))
      .map((entry) => ({ id: entry.id.slice(0, 120), at: entry.at }))
    : [];
  return {
    names: {
      a: typeof names.a === "string" && names.a.trim() ? names.a.trim().slice(0, 18) : "Moi",
      b: typeof names.b === "string" && names.b.trim() ? names.b.trim().slice(0, 18) : "Ma copine"
    },
    namesUpdatedAt: Number.isFinite(source.namesUpdatedAt) ? source.namesUpdatedAt : 0,
    items,
    deletions,
    updatedAt: Number.isFinite(source.updatedAt) ? source.updatedAt : now
  };
}

function mergeStates(local, remote, now) {
  const items = new Map();
  [remote.items, local.items].forEach((list) => {
    list.forEach((item) => {
      const existing = items.get(item.id);
      if (!existing || item.updatedAt > existing.updatedAt ||
          (item.updatedAt === existing.updatedAt && JSON.stringify(item) > JSON.stringify(existing))) {
        items.set(item.id, item);
      }
    });
  });

  const deletions = new Map();
  [remote.deletions, local.deletions].forEach((list) => {
    list.forEach((entry) => {
      const existing = deletions.get(entry.id);
      if (!existing || entry.at > existing.at) deletions.set(entry.id, entry);
    });
  });

  const kept = Array.from(items.values()).filter((item) => {
    const deleted = deletions.get(item.id);
    return !deleted || item.updatedAt > deleted.at;
  });

  const names = remote.namesUpdatedAt > local.namesUpdatedAt ? remote.names : local.names;
  return sanitizeState({
    names,
    namesUpdatedAt: Math.max(remote.namesUpdatedAt, local.namesUpdatedAt),
    items: kept,
    deletions: Array.from(deletions.values()).filter((entry) => now - entry.at < KEEP_DELETIONS_MS),
    updatedAt: now
  }, now);
}

async function readState(env, code, now) {
  const kv = env[KV_BINDING];
  if (!kv) return null;
  const raw = await kv.get(`room:${code}`, "text");
  if (!raw) return sanitizeState(null, now);
  try {
    return sanitizeState(JSON.parse(raw), now);
  } catch (error) {
    return sanitizeState(null, now);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const match = url.pathname.match(/^\/api\/sync\/([^/]+)\/?$/);
    if (!match) {
      if (request.method !== "GET" && request.method !== "HEAD") {
        return json({ error: "Route inconnue." }, 404);
      }
      return env.ASSETS.fetch(request);
    }

    const code = cleanCode(decodeURIComponent(match[1]));
    if (!code) return json({ error: "Code invalide." }, 400);
    if (!env[KV_BINDING]) {
      return json({ error: "La synchro n’est pas configurée sur ce déploiement (KV manquant)." }, 503);
    }

    const now = Date.now();
    const remote = await readState(env, code, now);

    if (request.method === "GET") {
      return json({ ok: true, state: remote || sanitizeState(null, now) });
    }

    if (request.method === "PUT" || request.method === "POST") {
      let body;
      try {
        body = await request.json();
      } catch (error) {
        return json({ error: "Requête invalide." }, 400);
      }
      const local = sanitizeState(body && body.state, now);
      const merged = mergeStates(local, remote || sanitizeState(null, now), now);
      await env[KV_BINDING].put(`room:${code}`, JSON.stringify(merged));
      return json({ ok: true, state: merged });
    }

    return json({ error: "Méthode non autorisée." }, 405);
  }
};
