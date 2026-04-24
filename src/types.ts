export type TaskStatus = "OPEN" | "CLAIMED" | "COMPLETED";
export type InstanceStatus = "RUNNING" | "COMPLETED";

export type NodeType = "start" | "serviceTask" | "userTask" | "decision" | "end";

export interface ProcessNode {
  id: string;
  type: NodeType;
  name: string;
  next?: string;
  branches?: Array<{
    condition: string;
    target: string;
  }>;
  formFields?: string[];
}

export interface ProcessDefinition {
  key: string;
  name: string;
  version: number;
  description: string;
  startNodeId: string;
  nodes: ProcessNode[];
}

export interface Task {
  id: string;
  instanceId: string;
  nodeId: string;
  name: string;
  status: TaskStatus;
  assignee?: string;
  createdAt: string;
  claimedAt?: string;
  completedAt?: string;
  output?: Record<string, unknown>;
}

export interface ProcessInstance {
  id: string;
  definitionKey: string;
  businessKey: string;
  status: InstanceStatus;
  variables: Record<string, unknown>;
  currentNodeId: string;
  startedBy: string;
  startedAt: string;
  completedAt?: string;
}

export interface AuditEvent {
  id: string;
  instanceId: string;
  type: string;
  detail: string;
  createdAt: string;
}

export interface StoreSnapshot {
  instances: ProcessInstance[];
  tasks: Task[];
  auditEvents: AuditEvent[];
}

