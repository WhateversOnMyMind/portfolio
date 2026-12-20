import { api } from "../api";

export async function uploadToR2(key, body, type = "image/jpeg") {
    const { upload, url } = await api("admin/upload", "POST", { key, type });
    if (upload === null) {
        await api("admin/media/" + key, "PUT", body);
        return url;
    }
    const headers = { "Content-Type": type };
    const result = await fetch(upload, { method: "PUT", headers, body, redirect: "error" });
    if (!result.ok) throw new Error("Upload failed (" + result.status + ")");
    return url;
}
