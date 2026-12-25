"use client";

import { Menu, Plus, X } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { IconButton } from "./button";

/** Fixed sidebar on wide screens, slide-in drawer on small ones. */
export function AppShell({
  projects,
  settings,
  children,
}: {
  projects: ReactNode;
  settings: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className="flex h-dvh flex-col bg-sidebar md:flex-row"
      onKeyDown={(event) => event.key === "Escape" && setOpen(false)}
    >
      <header className="flex h-12 shrink-0 items-center gap-1 px-2 text-sidebar-foreground md:hidden">
        <IconButton
          label="Open menu"
          aria-expanded={open}
          className="hover:bg-sidebar-active"
          onClick={() => setOpen(true)}
        >
          <Menu aria-hidden className="size-4" />
        </IconButton>
        <Logo />
      </header>

      {open && (
        <div
          aria-hidden
          className="fixed inset-0 z-10 bg-scrim md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        aria-label="Menu"
        className={`fixed inset-y-0 left-0 z-20 flex w-60 flex-col bg-sidebar text-sidebar-foreground transition-[translate,visibility] md:visible md:static md:shrink-0 md:translate-x-0 ${
          open ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
        onClick={(event) => {
          if ((event.target as Element).closest("a")) setOpen(false);
        }}
      >
        <div className="flex h-12 shrink-0 items-center justify-between pr-2 pl-4">
          <Logo />
          <IconButton
            label="Close menu"
            className="hover:bg-sidebar-active md:hidden"
            onClick={() => setOpen(false)}
          >
            <X aria-hidden className="size-4" />
          </IconButton>
        </div>
        <div className="px-2 pt-1 pb-4">
          <Link
            href="/"
            className="flex h-8 items-center gap-2 rounded-control px-2 ring-1 ring-sidebar-active ring-inset text-label font-semibold transition-colors hover:bg-sidebar-active pointer-coarse:h-10"
          >
            <Plus aria-hidden className="size-4" />
            New project
          </Link>
        </div>
        <h2 className="px-4 pb-1 text-caption font-semibold text-sidebar-muted">
          Projects
        </h2>
        <nav
          aria-label="Projects"
          className="min-h-0 flex-1 overflow-y-auto px-2 py-1"
        >
          {projects}
        </nav>
        <div className="min-h-12 p-2">{settings}</div>
      </aside>

      <main className="relative min-h-0 min-w-0 flex-1 overflow-y-auto bg-canvas">
        {children}
      </main>
    </div>
  );
}

function Logo() {
  return (
    <span className="flex items-center gap-2 text-heading">
      <svg aria-hidden viewBox="0 0 18 16" className="size-4">
        <rect width="18" height="4" rx="2" fill="var(--highlight)" />
        <rect y="6" width="12" height="4" rx="2" fill="currentColor" />
        <rect y="12" width="7" height="4" rx="2" fill="currentColor" />
      </svg>
      Meeting Tasks
    </span>
  );
}
