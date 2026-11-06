import { User } from "../types";
import { DB_URL } from "../lib/db";

export const getUserNameById = async (id: number) => {
  const response = await fetch(
    `${DB_URL}/users/${encodeURIComponent(id)}`,
    { cache: "no-store" },
  );
  const user: User = await response.json();

  return user.username;
};
