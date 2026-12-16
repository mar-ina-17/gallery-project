# MyGallery

MyGallery is a collaborative photo-album application built with Next.js. Users can create albums, upload and organize photos, share albums with collaborators, manage their profile, and delete photos or albums when they have permission.

For step-by-step instructions, see the [user guide](docs/USAGE.md). For request formats and permissions, see the [API reference](docs/API.md).

## Main features

- User registration, login, logout, and stored sessions
- Profile, avatar, and password management
- Account deletion with album and collaboration cleanup
- Private, public, and shared album visibility
- Album creation and owner-only album deletion
- Collaborator search by username and avatar
- Multiple photo upload with previews
- Single and multiple photo selection and deletion
- A **My Photos** view containing the current user's photos from albums

## Requirements

- [Node.js](https://nodejs.org/)
- [pnpm](https://pnpm.io/) 10.x (the project uses pnpm 10.12.1)

## Getting started

1. Install the dependencies:

   ```bash
   pnpm install
   ```

2. Optionally set the JSON Server address in `.env.local` (the default is already `http://localhost:3001`):

   ```env
   JSON_SERVER_URL=http://localhost:3001
   ```

3. Start the local JSON database in the first terminal:

   ```bash
   pnpm db
   ```

4. Start the Next.js development server in a second terminal:

   ```bash
   pnpm dev
   ```

5. Open [http://localhost:3000](http://localhost:3000).

Both processes must remain running while using the application. JSON Server runs on port `3001`, while the web application runs on port `3000`.

## Demo users

These accounts are intended for local development and demonstration only.

| Username        | Password  |
| --------------- | --------- |
| `admin`         | `test1`   |
| `adorable_cat1` | `test1234`   |
| `doger2`        | `test3`   |
| `goofy_moose1`  | `test123` |

Passwords are stored as bcrypt hashes in the database. The plain-text values above are listed only so the seeded demo accounts can be used.

## How the application works

The browser never communicates with JSON Server directly. Pages and client components call the application's `/api` route handlers. The route handlers validate input, resolve the current session, enforce album and photo permissions, and then read from or write to JSON Server.

```text
Browser UI
   |
   | fetch /api/...
   v
Next.js route handlers
   |-- authentication and validation
   |-- ownership and collaborator checks
   |-- uploaded-file management
   |
   | HTTP requests
   v
JSON Server (data/db.json)
```

### Authentication and sessions

- Login passwords are compared with bcrypt hashes.
- A successful login creates a random session token.
- Only a SHA-256 hash of the token is stored in the `sessions` collection.
- The raw token is sent in an HTTP-only `gallery_session` cookie.
- Sessions remain valid for seven days unless the user logs out, changes their password, or deletes their account.
- Protected pages request `/api/session` and redirect unauthenticated visitors to the login page.

### Albums and photos

- Album records and photo metadata are stored in `data/db.json`.
- Uploaded avatars are stored in `public/uploads/avatars`.
- Uploaded album photos are stored in `public/uploads/photos`.
- Album owners can delete their albums, including their photos. Collaborators then lose access to that album.
- Owners and collaborators can add photos to a shared album.
- Only the user who uploaded a photo can delete that photo individually.
- The albums list shows albums you own and shared albums where you are a collaborator. Signed-in users can also open a public album by its direct URL.
- **My Photos** shows album photos uploaded by the current user; it does not create or display standalone private photos.

## Project architecture

MyGallery uses the Next.js App Router and keeps pages, API handlers, reusable UI, domain helpers, and persisted development data separate.

```text
gallery-project/
├── app/
│   ├── (protected)/          # Authenticated albums, photos, and settings pages
│   ├── api/                  # Application API and permission boundaries
│   ├── components/           # Auth, album-photo, navigation, and shared UI
│   ├── lib/                  # Sessions, database URL, uploads, locks, and errors
│   ├── types/                # Shared TypeScript domain types
│   ├── uploads/              # Controlled photo-serving route
│   ├── layout.tsx            # Root application layout
│   └── page.tsx              # Login and registration entry page
├── data/
│   └── db.json               # JSON Server users, sessions, and albums
├── public/
│   └── uploads/              # Locally stored avatars and photos
├── next.config.ts            # Next.js and Turbopack configuration
└── package.json              # Dependencies and development commands
```

### Main layers

1. **Pages and components** render the interface and call `/api` endpoints using `fetch`.
2. **Protected layout and session context** load the active user and make that profile available to the navigation and protected screens.
3. **Route handlers** act as the server-side application layer. They validate requests and enforce authentication, ownership, and collaboration rules.
4. **Library modules** provide session storage, file handling, database configuration, album locking, and shared error handling.
5. **JSON Server** provides local persistence for the `users`, `sessions`, and `album` collections.

## API overview

| Area           | Routes                                                         | Purpose                                         |
| -------------- | -------------------------------------------------------------- | ----------------------------------------------- |
| Authentication | `/api/login`, `/api/logout`, `/api/register`, `/api/session`   | Account access and session lifecycle            |
| Users          | `/api/users`, `/api/users/me`, `/api/users/me/password`        | Collaborator lookup and profile settings        |
| Albums         | `/api/albums`, `/api/albums/[id]`                              | List, create, read, and delete albums           |
| Album photos   | `/api/albums/[id]/photos`, `/api/albums/[id]/photos/[photoId]` | Upload and delete album photos                  |
| My Photos      | `/api/photos`                                                  | Return album photos uploaded by the active user |

## Available commands

```bash
pnpm dev       # Start the Next.js development server
pnpm db        # Start JSON Server on port 3001
pnpm build     # Create a production build
pnpm start     # Run the production build
pnpm lint      # Run ESLint
```

## Future improvement

Role-based authorization is not implemented yet. Roles will be added in a future improvement so permissions can be assigned and enforced beyond the current owner, collaborator, and uploader rules.

## Development note

The JSON database and uploaded files are local development storage. A production deployment should replace JSON Server and filesystem uploads with a persistent database and object storage, and should not publish demo credentials.
