import { PAGES } from "./constants";

export const YUT_ID = 1797724800000;
export const pagePath = page => page === "home" ? "/" : "/" + page;
export const projectPath = id => "/projects/" + (Number(id) === YUT_ID ? "yut" : id);

export function route(path) {
    const name = path.replace(/^\/|\/$/g, "") || "home";
    if (PAGES.includes(name) || name === "osci-art") return { page: name };
    const match = /^projects\/(yut|[1-9]\d*)$/.exec(name);
    if (match) return { page: "projects", id: match[1] === "yut" ? YUT_ID : Number(match[1]) };
    return { page: "missing" };
}

export function pageTitle(page, project) {
    const label = project?.title || (page === "home" ? "Portfolio" : page === "missing" ? "Page not found" :
        page.charAt(0).toUpperCase() + page.slice(1));
    return label + " | Dongjae Ko";
}

// Leave modified clicks and "open in new tab" to the browser.
export const follow = action => event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    action();
};
