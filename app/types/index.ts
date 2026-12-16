export type User = {
  id: number | string;
  username: string;
  password: string;
  role: string;
  avatar?: string | null;
  sessionVersion?: string;
};

export type ActiveUser = {
  id: string | number;
  username: string;
  avatar?: string | null;
  role?: string;
};

export type RegisterForm = {
  username: string;
  password: string;
  password_confirmation: string;
  avatar: File;
};

export type Visibility = "public" | "private" | "shared";

export type Photo = {
  id: number | string;
  visibility: Visibility;
  added_at: string;
  size: number;
  format?: string;
  location: string;
  owner: number | string;
};

export type Album = {
  id: number | string;
  collection_id: string;
  description: string;
  visibility: Visibility;
  collaborators: (number | string)[];
  created_at: string;
  owner: number | string;
  size: number;
  photos: Photo[];
};

export type AlbumPerson = {
  id: number | string;
  username: string;
  avatar: string | null;
};

export type AlbumDetails = Album & {
  ownerProfile: AlbumPerson | null;
  collaboratorProfiles: AlbumPerson[];
};

export type AlbumPhoto = Photo & { album_id: number | string };

export type VisibilityFilter = "all" | "public" | "private" | "shared";
export type CollaboratorOption = Pick<ActiveUser, "id" | "username" | "avatar">;

export type PendingPhoto = {
  id: string;
  file: File;
  preview: string;
};
