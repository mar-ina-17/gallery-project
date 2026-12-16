# User guide

## Sign in

Open `http://localhost:3000` after starting both services in the [README](../README.md). Use a demo account or create an account. Registration needs a unique username of 3–30 characters, a password of at least 5 characters, and matching password confirmation. An avatar is optional; JPG, PNG, and WebP files up to 5 MB are supported.

## Work with albums

From **Albums**, create an album with a name of 1–80 characters and an optional description of up to 500 characters. Choose its visibility:

| Visibility | Who can open it | Who can add photos |
| --- | --- | --- |
| Private | Owner | Owner |
| Public | Any signed-in user with the album URL | Owner |
| Shared | Owner and selected collaborators | Owner and collaborators |

Search albums by name or description and filter by visibility. **All Albums** contains albums you own, shared albums where you are a collaborator, and every public album. The **Public** filter shows all public albums. Private albums owned by other people and shared albums where you are not a collaborator remain hidden. Each album card and album page identifies the owner. Shared albums also list the users with whom the album is shared.

When creating a shared album, search for collaborators by username and select them. If you own an album, open its actions menu and select **Rename Album** to change its name. Names must contain 1–80 characters. Collaborators can see the owner and shared-user list but cannot rename or delete the album. Deleting an owned album also deletes its photos.

## Add and remove photos

Open an album and use **Add photos** to select one or more files. Each photo must be JPG, PNG, or WebP and no larger than 10 MB. The page previews the files before upload. Uploaded photos appear in the album and, for the uploader, in **My Photos**.

The uploader can delete their own photos one at a time or select several for deletion. Removing a photo from **My Photos** also removes it from the album. Collaborators cannot delete another person's individual uploads, even when they can add photos to that album.

## Manage your account

In **Settings**, change your username or avatar, change your password, or delete your account. A new password must be at least 8 characters. Changing it signs out all sessions. Account deletion requires your current password and the text `DELETE`; it removes your owned albums, your uploads in other albums, and your collaborator memberships.

## Local data

The application stores accounts, sessions, and album metadata in `data/db.json`. It stores avatars and photo files under `public/uploads/`. Keep both the Next.js server and JSON Server running during local use. Back up these locations if you need to keep local data.
