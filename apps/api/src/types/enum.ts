/**
 * Node runs this code without a build and cannot run a TypeScript "enum".
 * So an enum here is a constant object and a type with the same name, as Prisma does.
 */
export type EnumOf<T> = T[keyof T];
