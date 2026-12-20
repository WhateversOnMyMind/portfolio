// Keep the admin credential in memory for this tab only.
let token;

export async function api(path, method = "GET", body, password = token) {
    const headers = {};
    if (password && path.startsWith("admin/")) headers.Authorization = "Bearer " + encodeURIComponent(password);
    const binary = body instanceof Blob;
    if (body) headers["Content-Type"] = binary ? body.type : "application/json";
    const response = await fetch("/api/" + path, {
        method, headers, body: binary ? body : body && JSON.stringify(body), cache: "no-store", redirect: "error",
    });
    if (!response.ok) {
        if (response.status === 401) token = undefined;
        throw new Error(response.status === 401 ? "Admin login required" : "Request failed (" + response.status + ")");
    }
    return response.json();
}

export async function login(password) {
    const data = await api("admin/projects", "GET", undefined, password);
    if (!Array.isArray(data)) throw new Error("Invalid response");
    token = password;
    return data;
}
