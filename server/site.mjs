import { timingSafeEqual, createHash } from "node:crypto";
import { cleanProject } from "./content.mjs";
import { validId, mediaKey, contentType } from "./fields.mjs";
import { render } from "./generated.mjs";

function authorized(request, password) {
  if (!password) return false;
  const digest = value => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(request.headers.get("authorization") || ""),
    digest("Bearer " + encodeURIComponent(password)));
}

function json(data, status = 200) {
  return Response.json(data, {status, headers: {"Cache-Control": "private, no-store"}});
}

const invalid = () => json({error: "Invalid request"}, 400);
const missing = () => json({error: "Not found"}, 404);

async function projects(store, admin = false) {
  const rows = await store.list("projects", admin);
  return rows.filter(p => (admin || p.status === "published") && validId(Number(p.id))).map(cleanProject);
}

async function admin(request, path, store) {
  const method = request.method;
  if (path === "/api/admin/projects" && method === "GET") return json(await projects(store, true));
  if (method === "PUT" && path.startsWith("/api/admin/media/") && store.put) {
    const key = path.slice("/api/admin/media/".length);
    if (!mediaKey.test(key) || !request.body) return invalid();
    await store.put(key, request.body, contentType(key));
    return json({ok:true});
  }
  if (!["DELETE", "PATCH", "POST"].includes(method)) return missing();
  let data;
  if (method !== "DELETE") {
    try { data = await request.json(); } catch { return invalid(); }
    if (!data || typeof data !== "object") return invalid();
  }
  if (path === "/api/admin/upload" && method === "POST") {
    if (typeof data.key !== "string" || !mediaKey.test(data.key)) return invalid();
    return json(await store.upload(data.key, contentType(data.key)));
  }
  const match = /^\/api\/admin\/(projects|gallery)(?:\/(\d+))?$/.exec(path);
  if (!match) return missing();
  const table = match[1];
  const id = Number(match[2]);
  if (method === "POST" ? match[2] : !validId(id)) return invalid();
  if (method === "DELETE") {
    await store.remove(table, id);
  } else if (table === "gallery") {
    if (method !== "POST" || !Array.isArray(data) || !data.length || data.length > 100 ||
        !data.every(row => validId(row?.id) && typeof row.caption === "string" && store.galleryKey(row.url))) return invalid();
    await store.insert(table, data.map(({id, url, caption}) => ({id, url, caption, created:id})));
  } else {
    if (!["published", "draft"].includes(data.status)) return invalid();
    const fields = {status:data.status, updated:Date.now()};
    if (method === "POST" || data.title !== undefined) {
      if (typeof data.title !== "string" || !data.title.trim() || typeof data.body !== "string") return invalid();
      const {title, date, body, flairs} = cleanProject(data);
      Object.assign(fields, {title, date, body, flairs});
    }
    if (method === "PATCH") await store.update(id, fields);
    else {
      if (!validId(data.id)) return invalid();
      await store.insert(table, [{...fields, id:data.id, created:data.id}]);
    }
  }
  return json({ok:true});
}

export async function serve(request, store, password) {
  const path = new URL(request.url).pathname.replace(/\/$/, "") || "/";
  try {
    if (path.startsWith("/api/admin/")) {
      if (!authorized(request, password)) return json({error:"Unauthorized"}, 401);
      return await admin(request, path, store);
    }
    if (!["GET","HEAD"].includes(request.method)) return json({error:"Method not allowed"}, 405);
    if (path === "/api/projects") return json(await projects(store));
    if (path === "/api/gallery") return json(await store.list("gallery"));
    if (path.startsWith("/api/")) return missing();

    const [rows, gallery] = await Promise.all([
      projects(store), path === "/gallery" ? store.list("gallery") : [],
    ]);
    const {body, status, type} = render(path, rows, gallery);
    return new Response(request.method === "HEAD" ? null : body, {
      status, headers: {"Content-Type": type + "; charset=utf-8", "Cache-Control":"no-cache",
        "X-Content-Type-Options":"nosniff", "Referrer-Policy":"strict-origin-when-cross-origin"},
    });
  } catch {
    console.error("Portfolio request failed", request.method, path);
    return json({error:"Content unavailable"}, 503);
  }
}
