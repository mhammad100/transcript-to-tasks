import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <div>
        <h1 className="text-lg font-semibold">Project not found</h1>
        <p className="mt-1 text-muted">It may have been deleted.</p>
      </div>
      <Link href="/" className="font-medium text-accent hover:underline">
        Start a new project
      </Link>
    </div>
  );
}
