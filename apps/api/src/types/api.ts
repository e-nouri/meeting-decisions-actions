import type { EnumOf } from "./enum.ts";

export const ApiRoute = { Health: "/health", Users: "/users" } as const;
export type ApiRoute = EnumOf<typeof ApiRoute>;
