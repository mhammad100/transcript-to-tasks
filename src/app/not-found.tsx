import Link from "next/link";

import { buttonClass } from "@/components/button";

export default function NotFound() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-6 p-6 text-center">
      <div>
        <h1 className="text-heading">Project not found</h1>
        <p className="mt-2 text-body text-muted">It may have been deleted.</p>
      </div>
      <Link href="/" className={buttonClass()}>
        Start a new project
      </Link>
    </div>
  );
}
