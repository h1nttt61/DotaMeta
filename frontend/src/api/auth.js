export async function getCsrfToken() {
    const response = await fetch("/api/csrf", {
        credentials: "include", headers: { Accept: "application/json" }
    });
    if (!response.ok) throw new Error("Не удалось получить CSRF-токен");
    return (await response.json()).csrf_token;
}

export async function apiRequest(url, options = {}) {
    const token = await getCsrfToken();
    const response = await fetch(url, {
        ...options, credentials: "include",
        headers: { Accept: "application/json", "Content-Type": "application/json", "X-CSRF-Token": token, ...options.headers }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.errors?.join(", ") || data.error || "Произошла ошибка");
    return data;
}

export async function getAuthStatus() {
    const response = await fetch("/api/auth/status", { credentials: "include" });
    if (!response.ok) throw new Error("Не удалось получить статус авторизации");
    return response.json();
}

export const registerUser = data => apiRequest("/api/auth/register", { method: "POST", body: JSON.stringify(data) });
export const loginUser = data => apiRequest("/api/auth/login", { method: "POST", body: JSON.stringify(data) });
export const logoutUser = () => apiRequest("/api/auth/logout", { method: "DELETE" });
export const updateProfile = data => apiRequest("/api/auth/profile", { method: "PATCH", body: JSON.stringify(data) });
