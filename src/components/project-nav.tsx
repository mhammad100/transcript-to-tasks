"use client";

import { Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { deleteProject, renameProject } from "@/app/actions";

import { Button } from "./button";

type Project = { id: string; name: string };

export function ProjectNav({ projects }: { projects: Project[] }) {
  const pathname = usePathname();

  return (
    <ul className="space-y-0.5">
      {projects.map((project) => (
        <ProjectItem
          key={project.id}
          project={project}
          isActive={pathname === `/projects/${project.id}`}
        />
      ))}
    </ul>
  );
}

function ProjectItem({ project, isActive }: { project: Project; isActive: boolean }) {
  const router = useRouter();
  const [isRenaming, setIsRenaming] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);

  const rename = (value: string) => {
    const name = value.trim();
    setIsRenaming(false);
    setError(undefined);
    if (!name || name === project.name) return;
    startTransition(async () => {
      const result = await renameProject(project.id, name);
      setError(result.error);
    });
  };

  const remove = () => {
    setError(undefined);
    startTransition(async () => {
      const result = await deleteProject(project.id);
      if (result.error) return setError(result.error);
      dialog.current?.close();
      if (isActive) router.replace("/");
    });
  };

  return (
    <li className={isPending ? "opacity-60" : undefined}>
      {isRenaming ? (
        <input
          autoFocus
          aria-label="Project name"
          defaultValue={project.name}
          maxLength={80}
          className="h-9 w-full rounded-lg border border-accent bg-surface px-3 text-sm outline-none"
          onFocus={(event) => event.currentTarget.select()}
          onBlur={(event) => rename(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.currentTarget.blur();
            }
            if (event.key === "Escape") {
              event.stopPropagation();
              event.currentTarget.value = project.name;
              event.currentTarget.blur();
            }
          }}
        />
      ) : (
        <div
          className={`group flex h-9 items-center rounded-lg pr-1 transition-colors hover:bg-hover ${
            isActive ? "bg-hover font-medium" : ""
          }`}
        >
          <Link
            href={`/projects/${project.id}`}
            aria-current={isActive ? "page" : undefined}
            title={project.name}
            className="min-w-0 flex-1 truncate rounded-lg px-3 py-2 text-sm"
          >
            {project.name}
          </Link>
          <div className="flex opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100">
            <RowButton label={`Rename ${project.name}`} onClick={() => setIsRenaming(true)}>
              <Pencil aria-hidden className="size-3.5" />
            </RowButton>
            <RowButton
              label={`Delete ${project.name}`}
              onClick={() => {
                setError(undefined);
                dialog.current?.showModal();
              }}
            >
              <Trash2 aria-hidden className="size-3.5" />
            </RowButton>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="px-3 py-1 text-xs text-danger">
          {error}
        </p>
      )}

      <dialog
        ref={dialog}
        aria-label={`Delete ${project.name}`}
        className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-xl border border-border bg-surface p-5 text-foreground shadow-xl backdrop:bg-black/40"
      >
        <h2 className="font-semibold">Delete this project?</h2>
        <p className="mt-2 text-sm text-muted wrap-anywhere">
          “{project.name}” and all its tasks, people and transcripts will be
          permanently deleted.
        </p>
        {error && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => dialog.current?.close()}>
            Cancel
          </Button>
          <Button variant="danger" disabled={isPending} onClick={remove}>
            {isPending ? "Deleting…" : "Delete"}
          </Button>
        </div>
      </dialog>
    </li>
  );
}

function RowButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-7 place-items-center rounded-md text-muted hover:text-foreground"
    >
      {children}
    </button>
  );
}
