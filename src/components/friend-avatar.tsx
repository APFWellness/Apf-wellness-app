export function FriendAvatar({ name, avatarId }: { name: string; avatarId?: string | null }) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  if (avatarId) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`/api/media/${avatarId}`} alt="" className="h-11 w-11 rounded-full object-cover" />
    );
  }
  return (
    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blush text-sm font-bold text-charcoal">
      {initials || "A"}
    </span>
  );
}
