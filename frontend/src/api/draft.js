export async function getDraftStats() {
    const response = await fetch("/api/draft/pro-stats");
    if (!response.ok) throw new Error("Не удалось загрузить статистику драфта");
    return response.json();
}
