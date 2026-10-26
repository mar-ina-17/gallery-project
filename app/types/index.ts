export type User = {
  id: number;
  username: string;
  password: string;
  role: string;
};

export type RegisterForm = {
  username: string;
  password: string;
  password_confirmation: string;
  avatar: File;
};
