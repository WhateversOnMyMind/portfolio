// One-time copy into an empty D1. No credentials or exported rows belong in Git.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { validId } from "../server/fields.mjs";

const folder = ".migration";
await mkdir(folder, {recursive:true, mode:0o700});
const yut = JSON.parse(await readFile("src/yut.json", "utf8"));
const {SUPABASE_URL:root, SUPABASE_SERVICE_ROLE_KEY:key} = process.env;
const source = process.argv[2];
const columns = {
  projects:["id","title","body","date","flairs","status","created","updated"],
  gallery:["id","url","caption","created"],
};

async function exportRows(table) {
  if (!root?.startsWith("https://") || !key) throw Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY privately");
  const rows = [];
  while (true) {
    const url = new URL("/rest/v1/" + table, root);
    url.search = new URLSearchParams({select:columns[table].join(","),order:"id.asc",limit:"500",offset:rows.length});
    const headers = {apikey:key, ...(key.startsWith("ey") ? {Authorization:"Bearer " + key} : {})};
    const res = await fetch(url, {headers, redirect:"error"});
    if (!res.ok) throw Error(table + " read failed (" + res.status + ")");
    const batch = await res.json();
    if (!Array.isArray(batch)) throw Error("Invalid export");
    if (!batch.length) return rows;
    rows.push(...batch);
  }
}

function literal(value) {
  if (value == null) return "NULL";
  if (typeof value === "number" && Number.isSafeInteger(value)) return String(value);
  if (typeof value !== "string" || value.includes("\0")) throw Error("Invalid column");
  return "'" + value.replaceAll("'", "''") + "'";
}

const local = source === "--seed-only";
const input = local ? {projects:[],gallery:[]} : source ? JSON.parse(await readFile(source, "utf8")) :
  {projects:await exportRows("projects"),gallery:await exportRows("gallery")};
// Supabase SQL Editor wraps the single result row in an array on JSON download.
const data = Array.isArray(input) && input.length === 1 ? input[0] : input;
if (!Array.isArray(data?.projects) || !Array.isArray(data?.gallery)) throw Error("Expected projects and gallery arrays");
if (!local) await writeFile(folder + "/backup.json", JSON.stringify(data), {flag:"wx",mode:0o600});
data.projects.push(yut);
const sql = [];
for (const [table, fields] of Object.entries(columns)) {
  const seen = new Set();
  for (const row of data[table]) {
    const id = Number(row.id);
    if (!validId(id) || seen.has(id)) throw Error("Invalid or duplicate ID in " + table);
    seen.add(id);
    if (table === "projects" && !["draft","published"].includes(row.status)) throw Error("Unrecognized status");
    const record = { ...row, flairs:row.flairs ?? "[]", date:row.date ?? "", caption:row.caption ?? "", body:row.body ?? "" };
    const values = fields.map(k => literal(record[k]));
    const stmt = "INSERT INTO " + table + "(" + fields.join(",") + ") VALUES (" + values.join(",") + ");";
    if (Buffer.byteLength(stmt) >= 100000) throw Error("Row exceeds D1 statement limit: " + id);
    sql.push(stmt);
  }
  console.log(table, seen.size);
}
await writeFile(folder + (local ? "/seed.sql" : "/import.sql"), sql.join("\n") + "\n", {flag:local?"w":"wx",mode:0o600});
