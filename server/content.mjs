import sanitize from "sanitize-html";

const options = {
  allowedTags: [...sanitize.defaults.allowedTags, "img", "iframe", "video", "source", "s", "u", "mark"],
  allowedAttributes: {
    "*": ["style"],
    a: ["href", "title", "target", "rel"],
    img: ["src", "alt", "title", "width", "height", "data-float", "loading"],
    div: ["data-video-block", "data-youtube-video"],
    iframe: ["src", "title", "width", "height", "allowfullscreen", "frameborder"],
    code: ["class"], ol: ["start"],
    video: ["src", "preload", "controls", "playsinline", "poster"], source: ["src", "type"],
  },
  allowedIframeHostnames: ["www.youtube.com", "www.youtube-nocookie.com", "youtube.com"],
  allowIframeRelativeUrls: false,
  allowedSchemes: ["http", "https", "mailto"],
  allowedStyles: { "*": {
    "text-align": [/^(left|center|right|justify)$/], float: [/^(left|right|none)$/],
    width: [/^\d+(\.\d+)?(px|%)$/], "max-width": [/^\d+(px|%)$/],
    height: [/^(auto|\d+px)$/], margin: [/^((\d+(px|%)?|auto)\s*){1,4}$/],
    display: [/^(inline-block|block|inline)$/],
  }},
};

export function cleanProject(row) {
  let flairs;
  try { flairs = JSON.parse(row.flairs); } catch { flairs = []; }
  return {
    id: Number(row.id), created: Number(row.created), title: String(row.title || ""),
    date: String(row.date || ""), status: row.status,
    flairs: JSON.stringify(Array.isArray(flairs) ? flairs.filter(x => typeof x === "string") : []),
    body: sanitize(row.body || "", options),
    ...(row.managedInGit ? {managedInGit:true} : {}),
  };
}

export const validId = n => Number.isSafeInteger(n) && n > 0;
export const mediaKey = /^(?:(?:gallery\/)?\d+-[a-z0-9]+\.jpg|videos\/\d+-[a-z0-9]+\.(?:mp4|webm|mov|m4v|ogv))$/;
export function contentType(key) {
  return { jpg: "image/jpeg", mp4: "video/mp4", m4v: "video/mp4", webm: "video/webm",
    mov: "video/quicktime", ogv: "video/ogg" }[key.split(".").pop()];
}
