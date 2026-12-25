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
    <div className="flex min-h-full flex-col px-4 py-6 md:p-8">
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
      className="flex flex-1 animate-pulse flex-col"
    >
      <div className="h-10 w-64 max-w-full rounded-control bg-subtle" />
      <div className="mt-2 h-12 max-w-2xl rounded-control bg-subtle" />
      <div className="mt-6 h-10 max-w-sm rounded-control bg-subtle" />
      <div className="mt-6 grid flex-1 gap-4 md:grid-cols-3">
        <div className="rounded-panel bg-subtle" />
        <div className="hidden rounded-panel bg-subtle md:block" />
        <div className="hidden rounded-panel bg-subtle md:block" />
      </div>
    </div>
  );
}
