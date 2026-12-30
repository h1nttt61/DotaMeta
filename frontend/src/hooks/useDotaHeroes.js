import { useEffect, useState } from "react";
import { fetchProfileData } from "../api/matchProfiles";

export function useDotaHeroes() {
    const [heroes, setHeroes] = useState({});
    useEffect(() => {
        const controller = new AbortController();
        fetchProfileData("/api/heroes", controller.signal)
            .then(data => {
                const list = Array.isArray(data) ? data : data.heroes || [];
                setHeroes(Object.fromEntries(list.map(hero => [hero.id, hero])));
            }).catch(() => {});
        return () => controller.abort();
    }, []);
    return heroes;
}
