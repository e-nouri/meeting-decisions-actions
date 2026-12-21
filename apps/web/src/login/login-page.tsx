import { type User, fakeUsers } from "@/login/fake-users";
import { LoginForm } from "@/login/login-form";

export function LoginPage({ onLogin }: { onLogin: (user: User) => void }) {
  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <LoginForm users={fakeUsers} onLogin={onLogin} />
      </div>
    </div>
  );
}
