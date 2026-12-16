# Public Albums in All Albums Design

## Goal

Show every public album to every signed-in user inside the existing **All Albums** tab.

## Behavior

- **All Albums** contains albums the signed-in user owns, shared albums where they are a collaborator, and every public album.
- The **Public** filter contains every public album.
- The **Private** filter contains only private albums owned by the signed-in user.
- The **Shared** filter contains shared albums the user owns or collaborates on.
- Rename and delete actions remain visible only to an album's owner.
- Signed-out visitors remain unable to open the protected Albums gallery.

## Architecture

A pure access helper defines whether a signed-in user may see an album in the list. The albums API uses it before enriching responses. The client trusts that authorized response and applies only search and visibility filters, preventing a second client-side access filter from accidentally hiding public albums.

## Verification

Automated tests cover unrelated users viewing public albums, owner-only private albums, shared membership, malformed collaborator data, and mixed string/number IDs. The full test, lint, and production-build checks remain required.
