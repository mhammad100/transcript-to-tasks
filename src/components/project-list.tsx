import { connection } from "next/server";

import { getDb } from "@/db/client";
import { listProjects } from "@/db/projects";

import { ProjectNav } from "./project-nav";

export async function ProjectList() {
  await connection();
  const projects = await loadProjects();

  if (!projects) {
    return (
      <p role="alert" className="px-3 py-2 text-label">
        Your projects couldn&apos;t load. Please refresh the page.
      </p>
    );
  }
  if (projects.length === 0) {
    return (
      <p className="px-3 py-2 text-label text-sidebar-muted">
        Your projects will appear here.
      </p>
    );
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
    <div
      role="status"
      aria-label="Loading projects"
      className="animate-pulse space-y-1"
    >
      {["w-4/5", "w-3/5", "w-2/3"].map((width) => (
        <div
          key={width}
          className={`h-10 rounded-control bg-sidebar-active ${width}`}
        />
      ))}
    </div>
  );
}
