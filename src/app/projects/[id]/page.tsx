import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { z } from "zod";

import { Board } from "@/components/board/board";
import { getDb } from "@/db/client";
import { getBoard } from "@/db/projects";

type Props = PageProps<"/projects/[id]">;

/** Cached per request, so the title and the page share one query. */
const loadProject = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) return undefined;
  return getBoard(getDb(), id);
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  // The page itself reports a database failure; the title can fall back.
  const project = await loadProject(id).catch(() => undefined);
  return { title: project?.name ?? "Project" };
}

export default function ProjectPage({ params }: Props) {
  return (
    <div className="flex h-full flex-col">
      <Suspense fallback={<ProjectSkeleton />}>
        <Project params={params} />
      </Suspense>
    </div>
  );
}

async function Project({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const project = await loadProject(id);
  if (!project) notFound();

  return (
    <Board
      key={project.id}
      projectId={project.id}
      name={project.name}
      summaries={project.meetings.map(({ id, summary }) => ({ id, summary }))}
      people={project.people}
      tasks={project.tasks.map(({ assignees, ...task }) => ({
        ...task,
        personIds: assignees.map((assignee) => assignee.personId),
      }))}
    />
  );
}

function ProjectSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading project"
      className="flex min-h-0 flex-1 animate-pulse flex-col"
    >
      <div className="flex h-12 items-center border-b border-border px-4">
        <div className="h-6 w-64 max-w-full rounded-control bg-subtle" />
      </div>
      <div className="flex h-12 items-center px-4">
        <div className="h-6 w-80 max-w-full rounded-control bg-subtle" />
      </div>
      <div className="flex min-h-0 flex-1 gap-2 px-4 pb-4">
        <div className="flex-1 rounded-panel bg-subtle" />
        <div className="hidden flex-1 rounded-panel bg-subtle md:block" />
        <div className="hidden flex-1 rounded-panel bg-subtle md:block" />
      </div>
    </div>
  );
}
