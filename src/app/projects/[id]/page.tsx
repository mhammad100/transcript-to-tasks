import { CalendarClock, UserRound } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { z } from "zod";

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
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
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

  const nameById = new Map(project.people.map((p) => [p.id, p.name]));

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere">
        {project.name}
      </h1>

      <section className="mt-8">
        <h2 className="font-semibold">Meeting summary</h2>
        {project.meetings.map((meeting) => (
          <p key={meeting.id} className="mt-2 leading-7 whitespace-pre-line wrap-anywhere">
            {meeting.summary}
          </p>
        ))}
      </section>

      <section className="mt-10">
        <h2 className="font-semibold">
          Tasks{" "}
          {project.tasks.length > 0 && (
            <span className="font-normal text-muted">{project.tasks.length}</span>
          )}
        </h2>
        {project.tasks.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-border p-6 text-center text-muted">
            No tasks were discussed in this meeting.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-border rounded-xl border border-border bg-surface">
            {project.tasks.map((task) => {
              const names = task.assignees.map((a) => nameById.get(a.personId));
              return (
                <li key={task.id} className="px-4 py-3">
                  <p className="wrap-anywhere">{task.title}</p>
                  <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                    <span className="flex items-center gap-1.5">
                      <UserRound aria-hidden className="size-3.5 shrink-0" />
                      {names.length > 0 ? names.join(", ") : "Unassigned"}
                    </span>
                    {task.deadline && (
                      <span className="flex items-center gap-1.5">
                        <CalendarClock aria-hidden className="size-3.5 shrink-0" />
                        <span className="sr-only">Deadline:</span>
                        {task.deadline}
                      </span>
                    )}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

function ProjectSkeleton() {
  return (
    <div role="status" aria-label="Loading project" className="animate-pulse">
      <div className="h-8 w-1/2 rounded-md bg-hover" />
      <div className="mt-10 h-4 rounded bg-hover" />
      <div className="mt-3 h-4 w-4/5 rounded bg-hover" />
      <div className="mt-12 h-44 rounded-xl bg-hover" />
    </div>
  );
}
