import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { serve } from "./site.mjs";
import { legacy } from "./legacy.mjs";

const yut = JSON.parse(await readFile("src/yut.json", "utf8"));
const draft = {...yut, id:2, status:"draft", title:"private entry"};
const example = {...yut, id:3, title:"Example </script>", body:'<h3>hello</h3><script>bad()</script>'};
const store = {list:async () => [yut,draft,example]};
const get = (path, db=store, options) => serve(new Request("https://dongjae.xyz" + path, options), db, "test-password");

test("no JavaScript needed to discover or read published entries", async () => {
  for (const path of ["/", "/projects", "/sitemap.xml"]) {
    const body = await (await get(path)).text();
    assert.match(body, /\/projects\/yut/);
    assert.match(body, /\/projects\/3/);
    assert.doesNotMatch(body, /private entry|\/projects\/2\b/);
  }
  const body = await (await get("/projects/yut")).text();
  assert.match(body, /<h1[^>]*>Our 윷 project after the science fair<\/h1>/);
  assert.match(body, /<h3>March 24<\/h3>/);
  assert.equal(body.match(/<img /g).length, 26);
  assert.equal((await get("/projects/2")).status,404);
  const other = await (await get("/projects/3")).text();
  assert.doesNotMatch(other, /bad\(\)|Example <\/script>/);
  assert.match(other, /<h3>hello<\/h3>/);
});

test("public JSON excludes drafts and management operations require a password", async () => {
  assert.deepEqual((await (await get("/api/projects")).json()).map(row => row.id), [yut.id,3]);
  for (const method of ["GET", "POST", "PATCH", "DELETE", "PUT"]) {
    assert.equal((await get("/api/admin/projects",store,{method})).status,401);
  }
  const opts = {headers:{Authorization:"Bearer test-password"}};
  assert.equal((await (await get("/api/admin/projects",store,opts)).json()).length, 3);
  assert.equal((await get("/api/admin/upload",store,{...opts,method:"POST",body:'{"key":"bad.html"}'})).status,400);
});

test("the Netlify adapter retains the published article without an active database", async () => {
  const db = legacy({});
  const home = await (await get("/",db)).text();
  assert.match(home, /href="\/projects\/yut"/);
  assert.equal((await get("/projects/yut",db)).status,200);
});
