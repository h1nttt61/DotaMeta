export async function fetchProfileData(path, signal) {
    const response = await fetch(path, { credentials: "include", signal });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Данные временно недоступны");
    return data;
}

export function steamAccountId(steamId) {
    if (!/^\d{17}$/.test(String(steamId || ""))) return null;
    const id = BigInt(steamId) - 76561197960265728n;
    return id > 0n && id < 4294967295n ? id.toString() : null;
}

export function formatGameTime(seconds) {
    if (seconds == null || !Number.isFinite(Number(seconds))) return "—";
    const value = Math.abs(Math.trunc(Number(seconds)));
    return `${Number(seconds) < 0 ? "−" : ""}${Math.floor(value / 60)}:${String(value % 60).padStart(2, "0")}`;
}

export function formatMatchDate(timestamp) {
    return timestamp ? new Date(timestamp * 1000).toLocaleString("ru-RU") : "Дата неизвестна";
}
