export const validId = n => Number.isSafeInteger(n) && n > 0;
export const mediaKey = /^(?:(?:gallery\/)?\d+-[a-z0-9]+\.jpg|videos\/\d+-[a-z0-9]+\.(?:mp4|webm|mov|m4v|ogv))$/;
export function contentType(key) {
  return { jpg: "image/jpeg", mp4: "video/mp4", m4v: "video/mp4", webm: "video/webm",
    mov: "video/quicktime", ogv: "video/ogg" }[key.split(".").pop()];
}
