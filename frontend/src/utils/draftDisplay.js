export const POSITION_LABELS = {
    1: "Carry",
    2: "Mid",
    3: "Offlane",
    4: "Soft Support",
    5: "Hard Support"
};

export function getHeroImg(hero) {
        if (!hero || !hero.name) return null;

        const cleanName = hero.name.replace("npc_dota_hero_", "");

        return `https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/heroes/${cleanName}.png`;
}
