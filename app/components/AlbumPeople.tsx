import type { AlbumDetails, AlbumPerson } from "@/app/types";

function PersonAvatar({ person, compact }: { person: AlbumPerson; compact: boolean }) {
  const size = compact ? 24 : 32;

  if (person.avatar) {
    return (
      // Avatar paths are user-managed JSON Server assets, so their dimensions
      // and loader metadata are not available to next/image.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={person.avatar}
        alt={person.username}
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${compact ? "size-6 text-[10px]" : "size-8 text-xs"} flex shrink-0 items-center justify-center rounded-full bg-primary/15 font-bold uppercase text-primary`}
    >
      {person.username.slice(0, 1).toUpperCase()}
    </span>
  );
}

function Person({ person, compact }: { person: AlbumPerson; compact: boolean }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <PersonAvatar person={person} compact={compact} />
      <span className="truncate font-medium">{person.username}</span>
    </span>
  );
}

export default function AlbumPeople({
  album,
  compact = false,
}: {
  album: AlbumDetails;
  compact?: boolean;
}) {
  const showCollaborators =
    album.visibility === "shared" && album.collaboratorProfiles.length > 0;

  return (
    <div
      aria-label="Album ownership and sharing"
      className={compact ? "space-y-2 text-xs" : "flex flex-wrap gap-x-8 gap-y-3 text-sm"}
    >
      <div className="flex min-w-0 items-center gap-2 text-base-content/70">
        <span className="shrink-0 font-semibold">Owner</span>
        {album.ownerProfile ? (
          <Person person={album.ownerProfile} compact={compact} />
        ) : (
          <span className="italic">Owner unavailable</span>
        )}
      </div>

      {showCollaborators && (
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-base-content/70">
          <span className="shrink-0 font-semibold">Shared with</span>
          {album.collaboratorProfiles.map((person) => (
            <Person key={person.id} person={person} compact={compact} />
          ))}
        </div>
      )}
    </div>
  );
}
