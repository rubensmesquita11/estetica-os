import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { BottomNav, Spinner } from "./components/ui";
import { useAuth } from "./lib/auth";
import Home from "./pages/Home";
import Login from "./pages/Login";

const Chat = lazy(() => import("./pages/Chat"));
const Exam = lazy(() => import("./pages/Exam"));
const MaterialPage = lazy(() => import("./pages/Material"));
const Onboarding = lazy(() => import("./pages/Onboarding"));
const Privacy = lazy(() => import("./pages/Privacy"));
const ProfilePage = lazy(() => import("./pages/Profile"));
const Session = lazy(() => import("./pages/Session"));
const SubjectPage = lazy(() => import("./pages/Subject"));
const Subjects = lazy(() => import("./pages/Subjects"));

const NO_NAV = ["/sessao", "/simulado"];

export default function App() {
  const { session, profile, loading } = useAuth();
  const { pathname } = useLocation();

  if (pathname === "/privacidade") return <Suspense fallback={<Spinner />}><Privacy /></Suspense>;
  if (loading) return <Spinner label="Abrindo o Preceptor..." />;
  if (!session) return <Login />;
  if (!profile) return <Spinner />;
  if (!profile.onboarded || !profile.consent_at) return <Suspense fallback={<Spinner />}><Onboarding /></Suspense>;

  return (
    <>
      <Suspense fallback={<Spinner />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/materias" element={<Subjects />} />
        <Route path="/materias/:id" element={<SubjectPage />} />
        <Route path="/material/:id" element={<MaterialPage />} />
        <Route path="/sessao" element={<Session />} />
        <Route path="/simulado/:id" element={<Exam />} />
        <Route path="/tutor" element={<Chat />} />
        <Route path="/perfil" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
      {!NO_NAV.some((p) => pathname.startsWith(p)) && <BottomNav />}
    </>
  );
}
