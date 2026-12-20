// Transitional Netlify adapter. The Cloudflare Worker does not import this file.
import { AwsClient } from "aws4fetch";
import { mediaKey } from "./content.mjs";
import yut from "../src/yut.json" with {type:"json"};

export function legacy(env, {offline = false} = {}) {
  const setting = key => env[key] || env["REACT_APP_" + key];
  const root = setting("SUPABASE_URL")?.replace(/\/$/, "");
  const token = setting("SUPABASE_ANON_KEY");
  const base = setting("R2_PUBLIC_URL")?.replace(/\/$/, "");
  const bucket = setting("R2_BUCKET_NAME");
  const endpoint = key => "https://" + setting("R2_ACCOUNT_ID") + ".r2.cloudflarestorage.com/" + bucket + "/" + key;
  const client = () => new AwsClient({
    region:"auto", service:"s3", accessKeyId:setting("R2_ACCESS_KEY_ID"),
    secretAccessKey:setting("R2_SECRET_ACCESS_KEY"),
  });

  async function rest(path, method = "GET", body) {
    if (!root || !token) throw Error("Database unavailable");
    const response = await fetch(root + "/rest/v1/" + path, {
      method, body: JSON.stringify(body), signal: AbortSignal.timeout(5000),
      headers:{apikey:token, ...(token.startsWith("ey") ? {Authorization:"Bearer " + token} : {}),
        "Content-Type":"application/json", Prefer:"return=representation"},
    });
    if (!response.ok) throw Error("Database request failed");
    const rows = await response.json();
    if (method !== "GET" && !rows.length) throw Error("No rows changed");
    return rows;
  }

  return {
    async list(table, admin) {
      const isProject = table === "projects";
      if (offline) return isProject ? [yut] : [];
      const published = isProject && !admin ? "&status=eq.published" : "";
      const columns = isProject ? "id,title,body,date,created,flairs,status" : "id,url,caption,created";
      let rows;
      try { rows = await rest(table + "?select=" + columns + "&order=created.desc" + published); }
      catch (error) {
        if (admin) throw error;
        console.warn("Legacy content unavailable", table);
        rows = [];
      }
      // Keep the published article available even while the old service sleeps.
      if (isProject) rows.unshift({...yut, managedInGit:true});
      return rows;
    },
    insert: (table, rows) => rest(table, "POST", rows),
    update: (id, fields) => rest("projects?id=eq." + id, "PATCH", fields),
    async remove(table, id) {
      const [row] = await rest(table + "?id=eq." + id, "DELETE");
      const key = table === "gallery" && this.galleryKey(row.url);
      if (key) await client().fetch(endpoint(key), {method:"DELETE"});
    },
    galleryKey(url) {
      if (!base || typeof url !== "string" || !url.startsWith(base + "/gallery/")) return null;
      const key = url.slice(base.length + 1);
      return mediaKey.test(key) && key;
    },
    async upload(key, type) {
      if (!base || !bucket) throw Error("Storage unavailable");
      const signed = await client().sign(endpoint(key) + "?X-Amz-Expires=300", {
        method:"PUT", headers:{"Content-Type":type}, aws:{signQuery:true, allHeaders:true},
      });
      return {upload:signed.url, url:base + "/" + key};
    },
  };
}
