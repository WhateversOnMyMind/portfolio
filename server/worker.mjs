import { serve } from "./site.mjs";
import { mediaKey } from "./fields.mjs";

function cloudflare({DB, MEDIA, R2_PUBLIC_URL}) {
  return {
    async list(table, admin) {
      const where = table === "projects" && !admin ? " WHERE status='published'" : "";
      const { results } = await DB.prepare("SELECT * FROM " + table + where + " ORDER BY created DESC").all();
      return results;
    },
    insert(table, rows) {
      const keys = Object.keys(rows[0]);
      const stmt = DB.prepare("INSERT INTO " + table + " (" + keys.join(",") + ") VALUES (" +
        keys.map(() => "?").join(",") + ")");
      return DB.batch(rows.map(row => stmt.bind(...keys.map(k => row[k]))));
    },
    async update(id, fields) {
      const sql = "UPDATE projects SET " + Object.keys(fields).map(k => k + "=?").join(",") + " WHERE id=?";
      const res = await DB.prepare(sql).bind(...Object.values(fields), id).run();
      if (!res.meta.changes) throw Error("Missing project");
    },
    async remove(table, id) {
      const row = await DB.prepare("DELETE FROM " + table + " WHERE id=? RETURNING *").bind(id).first();
      const key = table === "gallery" && this.galleryKey(row?.url);
      if (key) await MEDIA.delete(key);
    },
    galleryKey(url) {
      if (typeof url !== "string") return null;
      const prefix = ["/media", R2_PUBLIC_URL?.replace(/\/$/, "")].find(base => base && url.startsWith(base + "/gallery/"));
      if (!prefix) return null;
      const key = url.slice(prefix.length + 1);
      return mediaKey.test(key) && key;
    },
    upload(key) { return {upload:null, url:"/media/" + key}; },
    put(key, body, type) { return MEDIA.put(key, body, {httpMetadata:{contentType:type}}); },
  };
}

async function media(request, bucket, key) {
  if (!mediaKey.test(key) || !["GET","HEAD"].includes(request.method)) return new Response(null,{status:404});
  const wantsRange = request.method === "GET" && request.headers.has("Range");
  const object = request.method === "HEAD" ? await bucket.head(key) :
    await bucket.get(key, wantsRange ? {range:request.headers} : undefined);
  if (!object) return new Response(null, {status:404});
  const headers = new Headers({"Accept-Ranges":"bytes", ETag:object.httpEtag, "X-Content-Type-Options":"nosniff"});
  object.writeHttpMetadata(headers);
  // R2 may include range metadata even when the entire object was requested.
  const {size} = object;
  const range = wantsRange ? object.range : undefined;
  headers.set("Content-Length", range?.length ?? size);
  if (range) headers.set("Content-Range", "bytes " + range.offset + "-" + (range.offset + range.length - 1) + "/" + size);
  return new Response(object.body, {headers, status: range ? 206 : 200});
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (path.startsWith("/media/")) return media(request, env.MEDIA, path.slice(7));
    if (path.endsWith("/index.html")) {
      url.pathname = path.slice(0, -10);
      return Response.redirect(url, 301);
    }
    if (path === "/" || /^\/(projects|api|gallery)(\/|$)/.test(path) || path === "/sitemap.xml") {
      return serve(request, cloudflare(env), env.ADMIN_PASSWORD);
    }
    return env.ASSETS.fetch(request);
  },
};
