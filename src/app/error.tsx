"use client";

import { Button } from "@/components/button";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-6 p-6 text-center">
      <div>
        <h1 className="text-heading">This page couldn&apos;t load</h1>
        <p className="mt-2 text-body text-muted">
          Something went wrong on our side. Your saved work isn&apos;t affected.
        </p>
      </div>
      <Button onClick={() => retry()}>Try again</Button>
    </div>
  );
}
