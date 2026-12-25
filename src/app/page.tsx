import { Composer } from "@/components/composer";

export default function NewProjectPage() {
  return (
    <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center px-4 py-10 sm:px-6">
      <h1 className="text-center text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
        What came out of the meeting?
      </h1>
      <p className="mt-2 mb-8 text-center text-pretty text-muted">
        Paste the transcript to get a short summary and a list of who does what.
      </p>
      <Composer />
    </div>
  );
}
