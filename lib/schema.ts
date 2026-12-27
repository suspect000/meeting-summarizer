// схема
import { z } from "zod";

// задача
const TaskSchema = z.object({
  text: z.string(),
  assignee: z.string().nullable(), //ответственный
  due: z.string().nullable(), //срок
});

// результат
export const SummarySchema = z.object({
  summary: z.string(),
  tasks: z.array(TaskSchema),
});

// тип TS отдельно
export type Summary = z.infer<typeof SummarySchema>;
