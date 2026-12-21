import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { AppLayout } from "@/app/app-layout";
import { Path } from "@/app/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { LoginForm } from "@/login/login-form";
import { LoginPage } from "@/login/login-page";
import { useCurrentUser } from "@/login/use-current-user";
import { useUsers } from "@/login/users";
import { UsersError } from "@/login/users-error";
import { ActionsPage } from "@/pages/actions-page";
import { DecisionsPage } from "@/pages/decisions-page";
import { MeetingPage } from "@/pages/meeting-page";
import { MeetingsPage } from "@/pages/meetings-page";

export function App() {
  const { data: users, isError, refetch } = useUsers();
  const { user, login, logout } = useCurrentUser(users);

  if (!user) {
    return (
      <LoginPage>
        {users ? (
          <LoginForm users={users} onLogin={login} />
        ) : isError ? (
          <UsersError onRetry={() => void refetch()} />
        ) : (
          <Skeleton className="h-52" aria-label="The users load" />
        )}
      </LoginPage>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout user={user} onChangeUser={logout} />}>
          <Route path={Path.Actions} element={<ActionsPage />} />
          <Route path={Path.Decisions} element={<DecisionsPage />} />
          <Route path={Path.Meetings} element={<MeetingsPage />} />
          <Route path={`${Path.Meetings}/:meetingId`} element={<MeetingPage />} />
          <Route path="*" element={<Navigate to={Path.Actions} replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
