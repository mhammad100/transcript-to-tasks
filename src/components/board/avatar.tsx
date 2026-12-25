import { UserRound } from "lucide-react";

function initials(name: string) {
  const words = name.trim().split(/\s+/);
  const letters = words.length > 1 ? [words[0], words.at(-1)!] : [words[0]];
  return letters.map((word) => [...word][0].toUpperCase()).join("");
}

/** Decorative: always show or announce the name next to it. */
export function Avatar({ name }: { name?: string }) {
  return (
    <span
      aria-hidden
      className={`grid size-6 shrink-0 place-items-center rounded-full text-caption font-semibold ${
        name
          ? "bg-person text-on-person"
          : "border border-dashed border-muted text-muted"
      }`}
    >
      {name ? initials(name) : <UserRound className="size-4 p-px" />}
    </span>
  );
}
