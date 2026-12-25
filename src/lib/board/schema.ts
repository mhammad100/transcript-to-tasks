import { z } from "zod";

export const TASK_STATUSES = ["todo", "in_progress", "done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const taskInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Please enter a task.")
    .max(500, "Tasks can be at most 500 characters."),
  deadline: z
    .string()
    .trim()
    .max(100, "Deadlines can be at most 100 characters.")
    .transform((value) => value || null),
  status: z.enum(TASK_STATUSES),
  personIds: z.array(z.uuid()).max(100),
});
export type TaskInput = z.infer<typeof taskInputSchema>;

export const personNameSchema = z
  .string()
  .trim()
  .min(1, "Please enter a name.")
  .max(80, "Names can be at most 80 characters.");

export type Person = { id: string; name: string };

export type BoardTask = {
  id: string;
  title: string;
  deadline: string | null;
  status: TaskStatus;
  position: number;
  personIds: string[];
};
