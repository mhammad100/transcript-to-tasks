import { connection } from "next/server";

import { getDb } from "@/db/client";
import { listProjects } from "@/db/projects";

import { ProjectNav } from "./project-nav";

export async function ProjectList() {
  await connection();
  const projects = await loadProjects();

  if (!projects) {
    return (
      <p role="alert" className="px-3 py-2 text-sm text-danger">
        Projects couldn&apos;t load. Check the database connection, then refresh.
      </p>
    );
  }
  if (projects.length === 0) {
    return <p className="px-3 py-2 text-sm text-muted">No projects yet.</p>;
  }
  return <ProjectNav projects={projects} />;
}

/** A sidebar failure should not take down the page next to it. */
async function loadProjects() {
  try {
    return await listProjects(getDb());
  } catch (error) {
    console.error("[sidebar]", error);
    return null;
  }
}

export function ProjectListSkeleton() {
  return (
    <div role="status" aria-label="Loading projects" className="animate-pulse space-y-2 px-1 pt-1">
      {["w-4/5", "w-3/5", "w-2/3"].map((width) => (
        <div key={width} className={`h-7 rounded-md bg-hover ${width}`} />
      ))}
    </div>
  );
}
