"use client";

import { ListChecks, Menu, SquarePen, X } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

const iconButton = "grid size-9 place-items-center rounded-lg hover:bg-hover md:hidden";

/** Fixed sidebar on wide screens, slide-in drawer on small ones. */
export function AppShell({
  projects,
  children,
}: {
  projects: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className="flex h-dvh flex-col md:flex-row"
      onKeyDown={(event) => event.key === "Escape" && setOpen(false)}
    >
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3 md:hidden">
        <button
          type="button"
          aria-label="Open projects"
          aria-expanded={open}
          className={iconButton}
          onClick={() => setOpen(true)}
        >
          <Menu aria-hidden className="size-5" />
        </button>
        <span className="font-semibold">Meeting Tasks</span>
      </header>

      {open && (
        <div
          aria-hidden
          className="fixed inset-0 z-10 bg-black/40 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        aria-label="Projects"
        className={`fixed inset-y-0 left-0 z-20 flex w-72 flex-col border-r border-border bg-sidebar transition-[translate,visibility] duration-200 md:visible md:static md:w-64 md:shrink-0 md:translate-x-0 ${
          open ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
        onClick={(event) => {
          if ((event.target as Element).closest("a")) setOpen(false);
        }}
      >
        <div className="flex h-14 shrink-0 items-center justify-between px-4">
          <span className="flex items-center gap-2 font-semibold">
            <ListChecks aria-hidden className="size-5 text-accent" />
            Meeting Tasks
          </span>
          <button
            type="button"
            aria-label="Close projects"
            className={iconButton}
            onClick={() => setOpen(false)}
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
        <div className="px-2 pb-3">
          <Link
            href="/"
            className="flex h-10 items-center gap-2.5 rounded-lg border border-border bg-surface px-3 text-sm font-medium transition-colors hover:bg-hover"
          >
            <SquarePen aria-hidden className="size-4 text-muted" />
            New project
          </Link>
        </div>
        <nav aria-label="Projects" className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
          {projects}
        </nav>
      </aside>

      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
