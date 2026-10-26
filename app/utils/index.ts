import { User } from "../types";

export const getUserNameById = async (id: number) => {
  const response = await fetch(
    `http://localhost:3001/users/${encodeURIComponent(id)}`,
    { cache: "no-store" },
  );
  const user: User = await response.json();

  return user.username;
};
