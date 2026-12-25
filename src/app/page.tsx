import { Composer } from "@/components/composer";

export default function NewProjectPage() {
  return (
    <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center px-4 py-8 md:px-8">
      <h1 className="text-display text-balance mb-8">
        Who agreed to <span className="marker">do what?</span>
      </h1>
      {/* <p className="mt-4 mb-8 max-w-xl text-body text-pretty text-muted">
        Paste a meeting transcript. You&apos;ll get a short summary and a board
        with the tasks, the people responsible and any deadlines they mentioned.
      </p> */}
      <Composer />
    </div>
  );
}
