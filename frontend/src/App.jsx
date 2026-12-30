import DraftLab from "./pages/DraftLab";
import DailyQuiz from "./pages/DailyQuiz";
import "./pages/DraftLab.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import MainLayout from "./layouts/MainLayout";

import Home from "./pages/Home";
import Heroes from "./pages/Heroes";
import Meta from "./pages/Meta";
import Matches from "./pages/Matches";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
import Draft from "./pages/Draft.jsx";
import Leaderboard from "./pages/Leaderboard";
import PlayerProfile from "./pages/PlayerProfile";
import MatchDetails from "./pages/MatchDetails";
import TeamProfile from "./pages/TeamProfile";
import RegionalPlayerProfile from "./pages/RegionalPlayerProfile";

function App() {
    return (
        <BrowserRouter>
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
                    <Route path="/register" element={<Register />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/leaderboard" element={<Leaderboard />} />
                    <Route path="/leaderboard/:accountId" element={<PlayerProfile />} />
                    <Route path="/teams/:teamId" element={<TeamProfile />} />
                    <Route path="/regional-players/:playerKey" element={<RegionalPlayerProfile />}/>
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
