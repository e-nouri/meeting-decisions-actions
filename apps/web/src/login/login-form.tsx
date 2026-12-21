import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { User } from "@/login/fake-users";

type LoginFormProps = { users: User[]; onLogin: (user: User) => void };

// From the shadcn block "login-01". The user selector replaces the email and the password.
export function LoginForm({ users, onLogin }: LoginFormProps) {
  const [userId, setUserId] = useState("");
  const user = users.find(({ id }) => id === userId);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Choose a user</CardTitle>
        <CardDescription>You see the meetings that this person can see.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (user) onLogin(user);
          }}
        >
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="user">User</FieldLabel>
              <Select value={userId} onValueChange={setUserId}>
                <SelectTrigger id="user" className="w-full">
                  <SelectValue placeholder="Select a user" />
                </SelectTrigger>
                <SelectContent>
                  {[...Map.groupBy(users, ({ organization }) => organization)].map(([organization, members]) => (
                    <SelectGroup key={organization}>
                      <SelectLabel>{organization}</SelectLabel>
                      {members.map(({ id, name }) => (
                        <SelectItem key={id} value={id}>
                          {name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
              {user && <FieldDescription>{user.title}</FieldDescription>}
            </Field>
            <Field>
              <Button type="submit" disabled={!user}>
                Continue
              </Button>
              <FieldDescription className="text-center">This demo has no password.</FieldDescription>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
