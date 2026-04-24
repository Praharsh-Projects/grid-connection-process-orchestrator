import type { AuditEvent, ProcessInstance, StoreSnapshot, Task } from "../types.js";

export interface WorkflowStore {
  reset(): Promise<void>;
  saveInstance(instance: ProcessInstance): Promise<void>;
  updateInstance(instance: ProcessInstance): Promise<void>;
  getInstance(id: string): Promise<ProcessInstance | undefined>;
  listInstances(): Promise<ProcessInstance[]>;
  saveTask(task: Task): Promise<void>;
  updateTask(task: Task): Promise<void>;
  getTask(id: string): Promise<Task | undefined>;
  listTasks(): Promise<Task[]>;
  saveAuditEvent(event: AuditEvent): Promise<void>;
  listAuditEvents(instanceId?: string): Promise<AuditEvent[]>;
  getSnapshot(): Promise<StoreSnapshot>;
}

