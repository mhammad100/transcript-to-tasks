"use client";

import { Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { deleteProject, renameProject } from "@/app/actions/projects";

import { Button, IconButton } from "./button";
import { FormError } from "./form";
import { Modal } from "./modal";
import { ProgressRing } from "./progress-ring";

type Project = {
  id: string;
  name: string;
  taskCount: number;
  doneCount: number;
};

export function ProjectNav({ projects }: { projects: Project[] }) {
  const pathname = usePathname();

  return (
    <ul className="space-y-px">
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

function ProjectItem({
  project,
  isActive,
}: {
  project: Project;
  isActive: boolean;
}) {
  const router = useRouter();
  const [isRenaming, setIsRenaming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();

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
      setIsDeleting(false);
      if (isActive) router.replace("/");
    });
  };

  return (
    <li className={isPending ? "opacity-50" : undefined}>
      {isRenaming ? (
        <input
          autoFocus
          aria-label="Project name"
          defaultValue={project.name}
          maxLength={80}
          className="h-8 w-full rounded-control pointer-coarse:h-10 bg-sidebar-active px-3 text-label"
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
          className={`group relative flex h-8 items-center rounded-control transition-colors pointer-coarse:h-10 hover:bg-sidebar-active ${
            isActive ? "bg-sidebar-active font-semibold" : ""
          }`}
        >
          <Link
            href={`/projects/${project.id}`}
            aria-current={isActive ? "page" : undefined}
            title={`${project.name}: ${project.doneCount} of ${project.taskCount} tasks done`}
            className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-control px-2 text-label group-focus-within:pr-16 group-hover:pr-16 pointer-coarse:pr-20"
          >
            <ProgressRing
              share={
                project.taskCount ? project.doneCount / project.taskCount : 0
              }
            />
            <span className="truncate">{project.name}</span>
            {project.taskCount > 0 && (
              <span
                aria-hidden
                className="ml-auto font-normal text-sidebar-muted group-focus-within:hidden group-hover:hidden pointer-coarse:hidden"
              >
                {project.doneCount}/{project.taskCount}
              </span>
            )}
          </Link>
          <div className="absolute right-0 flex opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100">
            <IconButton
              label={`Rename ${project.name}`}
              className="text-sidebar-muted hover:text-sidebar-foreground"
              onClick={() => setIsRenaming(true)}
            >
              <Pencil aria-hidden className="size-4" />
            </IconButton>
            <IconButton
              label={`Delete ${project.name}`}
              className="text-sidebar-muted hover:text-sidebar-foreground"
              onClick={() => {
                setError(undefined);
                setIsDeleting(true);
              }}
            >
              <Trash2 aria-hidden className="size-4" />
            </IconButton>
          </div>
        </div>
      )}
      {error && !isDeleting && (
        <p role="alert" className="px-3 py-1 text-caption">
          {error}
        </p>
      )}

      {isDeleting && (
        <Modal
          title="Delete this project?"
          onClose={() => setIsDeleting(false)}
        >
          <p className="mb-4 text-body text-muted wrap-anywhere">
            “{project.name}” and all its tasks, people and transcripts will be
            permanently deleted.
          </p>
          <FormError>{error}</FormError>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setIsDeleting(false)}>
              Keep project
            </Button>
            <Button variant="danger" disabled={isPending} onClick={remove}>
              {isPending ? "Deleting…" : "Delete project"}
            </Button>
          </div>
        </Modal>
      )}
    </li>
  );
}
