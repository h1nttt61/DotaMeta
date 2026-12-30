import { Outlet } from "react-router-dom";
import { Suspense } from "react";
import Navbar from "../components/Navbar";

function MainLayout() {
    return (
        <div className="app">
            <Navbar />

            <main>
                <Suspense fallback={<p className="page">Загрузка страницы...</p>}><Outlet /></Suspense>
            </main>
        </div>
    );
}

export default MainLayout;
