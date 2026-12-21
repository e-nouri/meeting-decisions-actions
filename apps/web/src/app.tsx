import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { AppLayout } from "@/app/app-layout";
import { Path } from "@/app/navigation";
import { LoginPage } from "@/login/login-page";
import { useCurrentUser } from "@/login/use-current-user";
import { EmptyPage } from "@/pages/empty-page";

export function App() {
  const { user, login, logout } = useCurrentUser();
  if (!user) return <LoginPage onLogin={login} />;

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout user={user} onChangeUser={logout} />}>
          <Route path={Path.Actions} element={<EmptyPage />} />
          <Route path={Path.Decisions} element={<EmptyPage />} />
          <Route path={Path.Meetings} element={<EmptyPage />} />
          <Route path="*" element={<Navigate to={Path.Actions} replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
