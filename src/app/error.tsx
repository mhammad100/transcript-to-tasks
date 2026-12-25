"use client";

import { Button } from "@/components/button";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <div>
        <h1 className="text-lg font-semibold">This page couldn&apos;t load</h1>
        <p className="mt-1 text-muted">
          We may have trouble reaching the database. Your data is safe.
        </p>
      </div>
      <Button onClick={() => retry()}>Try again</Button>
    </div>
  );
}
