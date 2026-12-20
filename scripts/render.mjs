import { build } from "esbuild";
import { readFile, writeFile, mkdir } from "node:fs/promises";

// Bundle the public React tree once for both the static fallback and live requests.
await build({
  entryPoints: ["server/render.jsx"], outfile: "server/generated.mjs",
  bundle: true, minify: true, format: "esm", platform: "browser", jsx: "automatic",
  loader: { ".js": "jsx", ".html": "text" },
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [{
    name: "omit-browser-editor",
    setup(ctx) {
      ctx.onResolve({ filter: /components\/AdminPanel$/ }, () => ({ path: "editor", namespace: "stub" }));
      ctx.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ contents: "export default null" }));
    },
  }],
});
const { render } = await import("../server/generated.mjs");
const yut = JSON.parse(await readFile("src/yut.json", "utf8"));
for (const name of ["", "projects", "projects/yut", "about", "gallery", "resume", "contact", "osci-art", "sitemap.xml", "404"]) {
  const path = "/" + name;
  const { body } = render(path, [yut]);
  const file = name === "404" ? "404.html" : name === "sitemap.xml" ? name : (name && name + "/") + "index.html";
  if (!file.endsWith(".xml") && !body.includes('id="initial-data"')) throw Error("Missing HTML mount");
  await mkdir("build/" + file.split("/").slice(0,-1).join("/"), {recursive:true});
  await writeFile("build/" + file, body);
}
