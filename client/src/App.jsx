import { Navigate, Route, Routes } from "react-router-dom";
import LandingPage from "./pages/LandingPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import VideoPage from "./pages/VideoPage.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/video" element={<VideoPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
