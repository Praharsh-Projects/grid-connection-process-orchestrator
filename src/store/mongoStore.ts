import { MongoClient } from "mongodb";

import type { AuditEvent, ProcessInstance, StoreSnapshot, Task } from "../types.js";
import type { WorkflowStore } from "./store.js";

export class MongoWorkflowStore implements WorkflowStore {
  private readonly client: MongoClient;
  private readonly dbName: string;

  constructor(uri: string, dbName: string) {
    this.client = new MongoClient(uri);
    this.dbName = dbName;
  }

  private async collections() {
    await this.client.connect();
    const db = this.client.db(this.dbName);
    return {
      instances: db.collection<ProcessInstance>("instances"),
      tasks: db.collection<Task>("tasks"),
      auditEvents: db.collection<AuditEvent>("audit_events")
    };
  }

  async reset(): Promise<void> {
    const { instances, tasks, auditEvents } = await this.collections();
    await Promise.all([instances.deleteMany({}), tasks.deleteMany({}), auditEvents.deleteMany({})]);
  }

  async saveInstance(instance: ProcessInstance): Promise<void> {
    const { instances } = await this.collections();
    await instances.insertOne(instance);
  }

  async updateInstance(instance: ProcessInstance): Promise<void> {
    const { instances } = await this.collections();
    await instances.replaceOne({ id: instance.id }, instance, { upsert: true });
  }

  async getInstance(id: string): Promise<ProcessInstance | undefined> {
    const { instances } = await this.collections();
    return (await instances.findOne({ id })) ?? undefined;
  }

  async listInstances(): Promise<ProcessInstance[]> {
    const { instances } = await this.collections();
    return instances.find().toArray();
  }

  async saveTask(task: Task): Promise<void> {
    const { tasks } = await this.collections();
    await tasks.insertOne(task);
  }

  async updateTask(task: Task): Promise<void> {
    const { tasks } = await this.collections();
    await tasks.replaceOne({ id: task.id }, task, { upsert: true });
  }

  async getTask(id: string): Promise<Task | undefined> {
    const { tasks } = await this.collections();
    return (await tasks.findOne({ id })) ?? undefined;
  }

  async listTasks(): Promise<Task[]> {
    const { tasks } = await this.collections();
    return tasks.find().toArray();
  }

  async saveAuditEvent(event: AuditEvent): Promise<void> {
    const { auditEvents } = await this.collections();
    await auditEvents.insertOne(event);
  }

  async listAuditEvents(instanceId?: string): Promise<AuditEvent[]> {
    const { auditEvents } = await this.collections();
    return auditEvents.find(instanceId ? { instanceId } : {}).toArray();
  }

  async getSnapshot(): Promise<StoreSnapshot> {
    return {
      instances: await this.listInstances(),
      tasks: await this.listTasks(),
      auditEvents: await this.listAuditEvents()
    };
  }
}

