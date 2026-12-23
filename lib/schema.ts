  // контракт ответа: summary + tasks (zod)
import { z } from "zod";

//Схема задачи (однйо)
const TaskSchema = z.object({
  text: z.string(),
  assignee: z.string().nullable(),    //ответственный
  due: z.string().nullable(),        //срок
});

//Схема ответа
export const SummarySchema = z.object({
  summary: z.string(),
  tasks: z.array(TaskSchema),
});

//Тип TS отдельно
export type Summary = z.infer<typeof SummarySchema>;