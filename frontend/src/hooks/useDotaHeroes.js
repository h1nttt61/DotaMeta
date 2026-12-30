import { useEffect, useState } from "react";
import { fetchProfileData } from "../api/matchProfiles";

let pending;
let cached;
let expires = 0;

function loadHeroes() {
    if (cached && Date.now() < expires) return Promise.resolve(cached);
    if (!pending) {
        pending = fetchProfileData("/api/heroes").then(data => {
            const list = Array.isArray(data) ? data : data.heroes || [];
            cached = Object.fromEntries(list.map(hero => [hero.id, hero]));
            expires = Date.now() + 300_000;
            return cached;
        }).finally(() => { pending = null; });
    }
    return pending;
}

export function useDotaHeroes() {
    const [heroes, setHeroes] = useState({});
    useEffect(() => {
        let active = true;
        loadHeroes().then(data => { if (active) setHeroes(data); }).catch(() => {});
        return () => { active = false; };
    }, []);
    return heroes;
}
