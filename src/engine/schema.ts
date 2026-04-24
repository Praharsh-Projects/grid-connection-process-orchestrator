import { z } from "zod";

export const startInstanceSchema = z.object({
  definitionKey: z.string().min(1),
  businessKey: z.string().min(1),
  startedBy: z.string().min(1),
  variables: z.object({
    customerName: z.string().min(1),
    capacityKw: z.number().nonnegative(),
    region: z.string().min(1),
    requestedConnectionDate: z.string().min(1),
    requestCategory: z.enum(["NEW_CONNECTION", "UPGRADE", "TEMPORARY"])
  })
});

export const claimTaskSchema = z.object({
  assignee: z.string().min(1)
});

export const completeTaskSchema = z.object({
  completedBy: z.string().min(1),
  output: z.record(z.any()).default({})
});

export type StartInstanceInput = z.infer<typeof startInstanceSchema>;
export type ClaimTaskInput = z.infer<typeof claimTaskSchema>;
export type CompleteTaskInput = z.infer<typeof completeTaskSchema>;

