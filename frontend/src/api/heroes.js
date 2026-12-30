export async function getHeroes(role = "ALL") {
    const response = await fetch("/api/heroes?" + new URLSearchParams({ role }));
    if (!response.ok) throw new Error("Не удалось загрузить статистику героев");
    return response.json();
}
