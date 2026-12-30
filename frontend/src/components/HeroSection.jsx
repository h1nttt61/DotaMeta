import Button from "./Button";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useTheme } from "../context/ThemeContext";
import shadowFiendDark from "../assets/sf.jpg";
import shadowFiendLight from "../assets/sf-light.jpg";


function HeroSection() {
    const [patch, setPatch] = useState(null);
    useEffect(() => {
        const controller = new AbortController();
        fetch("/api/meta/patch", { signal: controller.signal })
            .then(response => response.ok ? response.json() : null)
            .then(data => { if (data?.patch) setPatch(data.patch); })
            .catch(() => {});
        return () => controller.abort();
    }, []);
    const {
        theme,
        isTransitioning,
    } = useTheme();


    return (
        <section
            className={`hero ${
                isTransitioning
                    ? "hero--transitioning"
                    : ""
            }`}
        >


            <div
                className={`requiem-effect ${
                    isTransitioning
                        ? "requiem-effect--active"
                        : ""
                }`}
            >

                <div className="requiem-effect__ring" />

                <div
                    className="
                        requiem-effect__ring
                        requiem-effect__ring--two
                    "
                />

                <div className="requiem-effect__flash" />


                <div className="requiem-effect__particles">

                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />

                </div>

            </div>



            <div className="hero__glow" />


            <div className="hero__content">

                <span className="hero__eyebrow">
                    DOTA 2 META ANALYTICS
                </span>


                <h1>
                    Начни уже играть в доту!
                    <br />
                    <span>
                        Бери метовых персонажей
                    </span>
                </h1>


                <p>
                    Анализируй героев, винрейты и
                    текущую мету Dota 2
                    в одном месте.
                </p>


                <div className="hero__actions">

                    <Link to="/meta">
                        <Button>
                            Смотреть мету
                        </Button>
                    </Link>


                    <Link to="/heroes">
                        <Button variant="secondary">
                            Герои
                        </Button>
                    </Link>

                </div>


                {patch && <div className="hero__patch">

                    <span>
                        CURRENT PATCH
                    </span>

                    <strong>
                        {patch}
                    </strong>

                </div>}

            </div>



            <div className="hero__visual">

                <div className="hero__image-glow" />


                <img
                    src={shadowFiendDark}
                    alt="Shadow Fiend Dark"
                    className={`
                        hero__image
                        hero__image--dark
                        ${
                        theme === "dark"
                            ? "hero__image--visible"
                            : ""
                    }
                    `}
                />

                <img
                    src={shadowFiendLight}
                    alt="Shadow Fiend Light"
                    className={`
                        hero__image
                        hero__image--light
                        ${
                        theme === "light"
                            ? "hero__image--visible"
                            : ""
                    }
                    `}
                />

            </div>

        </section>
    );
}


export default HeroSection;
