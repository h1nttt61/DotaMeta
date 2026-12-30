import { lazy } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import Home from "./pages/Home";

const Heroes = lazy(() => import("./pages/Heroes"));
const Meta = lazy(() => import("./pages/Meta"));
const Matches = lazy(() => import("./pages/Matches"));
const MatchDetails = lazy(() => import("./pages/MatchDetails"));
const Draft = lazy(() => import("./pages/Draft"));
const DraftLab = lazy(() => import("./pages/DraftLab"));
const DailyQuiz = lazy(() => import("./pages/DailyQuiz"));
const Register = lazy(() => import("./pages/Register"));
const Login = lazy(() => import("./pages/Login"));
const Profile = lazy(() => import("./pages/Profile"));
const Leaderboard = lazy(() => import("./pages/Leaderboard"));
const PlayerProfile = lazy(() => import("./pages/PlayerProfile"));
const PlayerCompare = lazy(() => import("./pages/PlayerCompare"));
const TeamProfile = lazy(() => import("./pages/TeamProfile"));
const RegionalPlayerProfile = lazy(() => import("./pages/RegionalPlayerProfile"));

export default function App() {
    return <BrowserRouter>
        <Routes>
            <Route element={<MainLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/heroes" element={<Heroes />} />
                <Route path="/meta" element={<Meta />} />
                <Route path="/matches" element={<Matches />} />
                <Route path="/matches/:matchId" element={<MatchDetails />} />
                <Route path="/draft" element={<Draft />} />
                <Route path="/draft-lab" element={<DraftLab />} />
                <Route path="/daily-quiz" element={<DailyQuiz />} />
                <Route path="/compare" element={<PlayerCompare />} />
                <Route path="/register" element={<Register />} />
                <Route path="/login" element={<Login />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/leaderboard" element={<Leaderboard />} />
                <Route path="/leaderboard/:accountId" element={<PlayerProfile />} />
                <Route path="/teams/:teamId" element={<TeamProfile />} />
                <Route path="/regional-players/:playerKey" element={<RegionalPlayerProfile />} />
            </Route>
        </Routes>
    </BrowserRouter>;
}
