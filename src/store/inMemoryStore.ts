import type { AuditEvent, ProcessInstance, StoreSnapshot, Task } from "../types.js";
import type { WorkflowStore } from "./store.js";

export class InMemoryWorkflowStore implements WorkflowStore {
  private readonly instances = new Map<string, ProcessInstance>();
  private readonly tasks = new Map<string, Task>();
  private readonly auditEvents = new Map<string, AuditEvent>();

  async reset(): Promise<void> {
    this.instances.clear();
    this.tasks.clear();
    this.auditEvents.clear();
  }

  async saveInstance(instance: ProcessInstance): Promise<void> {
    this.instances.set(instance.id, instance);
  }

  async updateInstance(instance: ProcessInstance): Promise<void> {
    this.instances.set(instance.id, instance);
  }

  async getInstance(id: string): Promise<ProcessInstance | undefined> {
    return this.instances.get(id);
  }

  async listInstances(): Promise<ProcessInstance[]> {
    return [...this.instances.values()];
  }

  async saveTask(task: Task): Promise<void> {
    this.tasks.set(task.id, task);
  }

  async updateTask(task: Task): Promise<void> {
    this.tasks.set(task.id, task);
  }

  async getTask(id: string): Promise<Task | undefined> {
    return this.tasks.get(id);
  }

  async listTasks(): Promise<Task[]> {
    return [...this.tasks.values()];
  }

  async saveAuditEvent(event: AuditEvent): Promise<void> {
    this.auditEvents.set(event.id, event);
  }

  async listAuditEvents(instanceId?: string): Promise<AuditEvent[]> {
    const events = [...this.auditEvents.values()];
    return instanceId ? events.filter((event) => event.instanceId === instanceId) : events;
  }

  async getSnapshot(): Promise<StoreSnapshot> {
    return {
      instances: await this.listInstances(),
      tasks: await this.listTasks(),
      auditEvents: await this.listAuditEvents()
    };
  }
}

