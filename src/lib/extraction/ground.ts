import type { Extraction } from "./schema";

const normalize = (text: string) =>
  text
    .normalize("NFKC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/**
 * The prompt asks the model not to invent names or deadlines; this enforces it.
 * Any assignee or deadline whose words are not in the transcript becomes null.
 */
export function groundExtraction(
  extraction: Extraction,
  transcript: string,
): Extraction {
  const source = normalize(transcript);
  const isMentioned = (value: string) => source.includes(normalize(value));

  return {
    summary: extraction.summary.trim(),
    tasks: extraction.tasks
      .map(({ task, assignee, deadline }) => {
        const people = (assignee ?? "")
          .split(",")
          .map((name) => name.trim())
          .filter((name) => name && isMentioned(name));
        const due = deadline?.trim();

        return {
          task: task.trim(),
          assignee: people.length > 0 ? people.join(", ") : null,
          deadline: due && isMentioned(due) ? due : null,
        };
      })
      .filter(({ task }) => task.length > 0),
  };
}
