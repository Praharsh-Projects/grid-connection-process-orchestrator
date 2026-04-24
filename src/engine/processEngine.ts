import { randomUUID } from "node:crypto";

import { getDefinition } from "../processRegistry.js";
import type { AuditEvent, ProcessDefinition, ProcessInstance, ProcessNode, Task } from "../types.js";
import type { WorkflowStore } from "../store/store.js";
import type { ClaimTaskInput, CompleteTaskInput, StartInstanceInput } from "./schema.js";

export class WorkflowError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

function nowIso(): string {
  return new Date().toISOString();
}

function resolveNode(definition: ProcessDefinition, nodeId: string): ProcessNode {
  const node = definition.nodes.find((item) => item.id === nodeId);
  if (!node) {
    throw new WorkflowError(`Node '${nodeId}' is not defined for process '${definition.key}'.`, 500);
  }
  return node;
}

function evaluateCondition(condition: string, variables: Record<string, unknown>): boolean {
  if (condition === "default") {
    return true;
  }
  if (condition === "variables.capacityKw >= 50") {
    return Number(variables.capacityKw ?? 0) >= 50;
  }
  return false;
}

export class ProcessEngine {
  constructor(private readonly store: WorkflowStore) {}

  async startInstance(input: StartInstanceInput) {
    const definition = getDefinition(input.definitionKey);
    if (!definition) {
      throw new WorkflowError(`Unknown process definition '${input.definitionKey}'.`, 404);
    }

    const instance: ProcessInstance = {
      id: randomUUID(),
      definitionKey: definition.key,
      businessKey: input.businessKey,
      status: "RUNNING",
      variables: { ...input.variables },
      currentNodeId: definition.startNodeId,
      startedBy: input.startedBy,
      startedAt: nowIso()
    };

    await this.store.saveInstance(instance);
    await this.store.saveAuditEvent(this.audit(instance.id, "INSTANCE_STARTED", `Started by ${input.startedBy}.`));
    await this.advanceInstance(definition, instance);
    return this.getInstanceView(instance.id);
  }

  async claimTask(taskId: string, input: ClaimTaskInput) {
    const task = await this.store.getTask(taskId);
    if (!task) {
      throw new WorkflowError(`Task '${taskId}' was not found.`, 404);
    }
    if (task.status !== "OPEN") {
      throw new WorkflowError(`Task '${taskId}' is not open.`);
    }

    task.status = "CLAIMED";
    task.assignee = input.assignee;
    task.claimedAt = nowIso();
    await this.store.updateTask(task);
    await this.store.saveAuditEvent(this.audit(task.instanceId, "TASK_CLAIMED", `${task.name} claimed by ${input.assignee}.`));
    return task;
  }

  async completeTask(taskId: string, input: CompleteTaskInput) {
    const task = await this.store.getTask(taskId);
    if (!task) {
      throw new WorkflowError(`Task '${taskId}' was not found.`, 404);
    }
    if (task.status === "COMPLETED") {
      throw new WorkflowError(`Task '${taskId}' is already completed.`);
    }

    const instance = await this.store.getInstance(task.instanceId);
    if (!instance) {
      throw new WorkflowError(`Instance '${task.instanceId}' was not found.`, 404);
    }
    const definition = getDefinition(instance.definitionKey);
    if (!definition) {
      throw new WorkflowError(`Unknown process definition '${instance.definitionKey}'.`, 500);
    }

    task.status = "COMPLETED";
    task.completedAt = nowIso();
    task.output = input.output;
    if (!task.assignee) {
      task.assignee = input.completedBy;
    }

    instance.variables = { ...instance.variables, ...input.output };

    await this.store.updateTask(task);
    await this.store.updateInstance(instance);
    await this.store.saveAuditEvent(this.audit(instance.id, "TASK_COMPLETED", `${task.name} completed by ${input.completedBy}.`));

    const node = resolveNode(definition, task.nodeId);
    if (!node.next) {
      throw new WorkflowError(`Task '${task.name}' has no next node defined.`, 500);
    }

    instance.currentNodeId = node.next;
    await this.store.updateInstance(instance);
    await this.advanceInstance(definition, instance);
    return this.getInstanceView(instance.id);
  }

  async getInstanceView(instanceId: string) {
    const instance = await this.store.getInstance(instanceId);
    if (!instance) {
      throw new WorkflowError(`Instance '${instanceId}' was not found.`, 404);
    }
    const tasks = (await this.store.listTasks()).filter((task) => task.instanceId === instance.id);
    const auditEvents = await this.store.listAuditEvents(instance.id);
    return { instance, tasks, auditEvents };
  }

  async listTasks(status?: string) {
    const tasks = await this.store.listTasks();
    return status ? tasks.filter((task) => task.status === status) : tasks;
  }

  async metrics() {
    const snapshot = await this.store.getSnapshot();
    return {
      runningInstances: snapshot.instances.filter((instance) => instance.status === "RUNNING").length,
      completedInstances: snapshot.instances.filter((instance) => instance.status === "COMPLETED").length,
      openTasks: snapshot.tasks.filter((task) => task.status === "OPEN").length,
      claimedTasks: snapshot.tasks.filter((task) => task.status === "CLAIMED").length,
      completedTasks: snapshot.tasks.filter((task) => task.status === "COMPLETED").length
    };
  }

  private async advanceInstance(definition: ProcessDefinition, instance: ProcessInstance): Promise<void> {
    let node = resolveNode(definition, instance.currentNodeId);

    while (true) {
      if (node.type === "start" || node.type === "serviceTask") {
        await this.store.saveAuditEvent(this.audit(instance.id, "AUTO_STEP", `${node.name} executed automatically.`));
        if (!node.next) {
          throw new WorkflowError(`Node '${node.id}' has no next transition.`, 500);
        }
        instance.currentNodeId = node.next;
        await this.store.updateInstance(instance);
        node = resolveNode(definition, node.next);
        continue;
      }

      if (node.type === "decision") {
        const branch = node.branches?.find((candidate) => evaluateCondition(candidate.condition, instance.variables));
        if (!branch) {
          throw new WorkflowError(`Decision '${node.id}' has no matching branch.`, 500);
        }
        await this.store.saveAuditEvent(this.audit(instance.id, "DECISION_TAKEN", `${node.name} -> ${branch.target}.`));
        instance.currentNodeId = branch.target;
        await this.store.updateInstance(instance);
        node = resolveNode(definition, branch.target);
        continue;
      }

      if (node.type === "userTask") {
        const task: Task = {
          id: randomUUID(),
          instanceId: instance.id,
          nodeId: node.id,
          name: node.name,
          status: "OPEN",
          createdAt: nowIso()
        };
        await this.store.saveTask(task);
        await this.store.saveAuditEvent(this.audit(instance.id, "TASK_CREATED", `${node.name} created.`));
        instance.currentNodeId = node.id;
        await this.store.updateInstance(instance);
        return;
      }

      if (node.type === "end") {
        instance.status = "COMPLETED";
        instance.completedAt = nowIso();
        instance.currentNodeId = node.id;
        await this.store.updateInstance(instance);
        await this.store.saveAuditEvent(this.audit(instance.id, "INSTANCE_COMPLETED", `${definition.name} completed.`));
        return;
      }
    }
  }

  private audit(instanceId: string, type: string, detail: string): AuditEvent {
    return {
      id: randomUUID(),
      instanceId,
      type,
      detail,
      createdAt: nowIso()
    };
  }
}

