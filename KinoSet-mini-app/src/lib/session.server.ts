import { useSession } from "@tanstack/react-start/server";

export type AdminSession = { isAdmin?: boolean };

function sessionConfig() {
  const password = process.env.SESSION_SECRET;
  if (!password || password.length < 32) throw new Error("SESSION_SECRET sozlanmagan");
  return {
    password,
    cookie: {
      name: "kinoset-admin",
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      sameSite: "lax" as const,
      path: "/",
    },
    maxAge: 60 * 60 * 24 * 7,
  };
}

export function getAdminSession() {
  return useSession<AdminSession>(sessionConfig());
}
