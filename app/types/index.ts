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

export type Visibility = "public" | "private" | "shared";

export type Photo = {
  id: number;
  visibility: Visibility;
  added_at: string;
  size: number;
  format?: string;
  location: string;
  owner: number;
};

export type Album = {
  id: number;
  collection_id: string;
  description: string;
  visibility: Visibility;
  collaborators: number[];
  created_at: string;
  owner: number;
  size: number;
  photos: Photo[];
};
