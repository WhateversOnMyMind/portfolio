import { renderToString } from "react-dom/server.edge";
import { encode } from "html-entities";
import App from "../src/App";
import { PAGES } from "../src/constants";
import { route, pageTitle, pagePath, projectPath } from "../src/routes";
import shell from "../build/index.html";

const site = "https://dongjae.xyz";
export function render(path, rows, gallery = []) {
    const { page, id } = route(path);
    const published = rows.filter(p => p.status === "published");
    if (path === "/sitemap.xml") {
        const urls = [...PAGES.map(pagePath), "/osci-art", ...published.map(p => projectPath(p.id))];
        const items = urls.map(url => "<url><loc>" + site + encode(url) + "</loc></url>");
        return { body: '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
            items.join("") + "</urlset>", status: 200, type: "application/xml" };
    }
    const project = published.find(p => Number(p.id) === id);
    const missing = page === "missing" || (id && !project);
    const title = encode(pageTitle(missing ? "missing" : page, project));
    const canonical = site + (project ? projectPath(project.id) : pagePath(page));
    const showList = ["home", "projects", "gallery"].includes(page);
    const initial = { initialProjects: id ? (project ? [project] : []) : showList ? published : [], gallery };
    const markup = renderToString(<App path={path} {...initial} />);
    const data = JSON.stringify(initial).replace(/</g, "\\u003c");
    const meta = missing ? '<meta name="robots" content="noindex">' :
        '<link rel="canonical" href="' + canonical + '"><meta property="og:title" content="' + title + '">';
    const body = shell.replace(/<title>.*?<\/title>/, () => "<title>" + title + "</title>" + meta)
        .replace('<div id="root"></div>', () => '<div id="root">' + markup +
            '</div><script type="application/json" id="initial-data">' + data + '</script>');
    return { body, status: missing ? 404 : 200, type: "text/html" };
}
