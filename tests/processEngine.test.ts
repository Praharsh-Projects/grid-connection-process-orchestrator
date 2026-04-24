import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../src/api/app.js";
import { ProcessEngine } from "../src/engine/processEngine.js";
import { InMemoryWorkflowStore } from "../src/store/inMemoryStore.js";

function buildApp() {
  const store = new InMemoryWorkflowStore();
  const engine = new ProcessEngine(store);
  return createApp(engine);
}

const validStartPayload = {
  definitionKey: "grid-connection-request",
  businessKey: "REQ-1001",
  startedBy: "analyst@enexis.local",
  variables: {
    customerName: "Solar Farm Noord",
    capacityKw: 80,
    region: "Brabant",
    requestedConnectionDate: "2026-07-01",
    requestCategory: "NEW_CONNECTION"
  }
};

describe("grid connection process orchestrator", () => {
  it("lists available process definitions", async () => {
    const app = buildApp();
    const response = await request(app).get("/api/process-definitions");

    expect(response.status).toBe(200);
    expect(response.body[0].key).toBe("grid-connection-request");
  });

  it("starts a high-capacity request and creates the technical review task", async () => {
    const app = buildApp();
    const response = await request(app).post("/api/process-instances/start").send(validStartPayload);

    expect(response.status).toBe(201);
    expect(response.body.instance.status).toBe("RUNNING");
    expect(response.body.tasks).toHaveLength(1);
    expect(response.body.tasks[0].name).toBe("Technical review");
  });

  it("routes low-capacity requests directly to offer preparation", async () => {
    const app = buildApp();
    const response = await request(app)
      .post("/api/process-instances/start")
      .send({
        ...validStartPayload,
        businessKey: "REQ-1002",
        variables: { ...validStartPayload.variables, capacityKw: 25 }
      });

    expect(response.status).toBe(201);
    expect(response.body.tasks[0].name).toBe("Offer preparation");
  });

  it("claims an open task", async () => {
    const app = buildApp();
    const started = await request(app).post("/api/process-instances/start").send(validStartPayload);
    const taskId = started.body.tasks[0].id;

    const response = await request(app).post(`/api/tasks/${taskId}/claim`).send({ assignee: "engineer.one" });

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("CLAIMED");
    expect(response.body.assignee).toBe("engineer.one");
  });

  it("completes technical review and opens offer preparation", async () => {
    const app = buildApp();
    const started = await request(app).post("/api/process-instances/start").send(validStartPayload);
    const taskId = started.body.tasks[0].id;

    const response = await request(app)
      .post(`/api/tasks/${taskId}/complete`)
      .send({
        completedBy: "engineer.one",
        output: { reviewApproved: true, requiresSiteVisit: false }
      });

    expect(response.status).toBe(200);
    expect(response.body.tasks.some((task: { name: string; status: string }) => task.name === "Offer preparation" && task.status === "OPEN")).toBe(true);
  });

  it("completes the process after the final user task", async () => {
    const app = buildApp();
    const started = await request(app).post("/api/process-instances/start").send({
      ...validStartPayload,
      businessKey: "REQ-1003",
      variables: { ...validStartPayload.variables, capacityKw: 20 }
    });
    const taskId = started.body.tasks[0].id;

    const response = await request(app)
      .post(`/api/tasks/${taskId}/complete`)
      .send({
        completedBy: "planner.one",
        output: { estimatedLeadTimeDays: 30, estimatedCostEur: 12000 }
      });

    expect(response.status).toBe(200);
    expect(response.body.instance.status).toBe("COMPLETED");
  });

  it("returns metrics for instances and tasks", async () => {
    const app = buildApp();
    await request(app).post("/api/process-instances/start").send(validStartPayload);

    const response = await request(app).get("/api/metrics");

    expect(response.status).toBe(200);
    expect(response.body.runningInstances).toBe(1);
    expect(response.body.openTasks).toBe(1);
  });

  it("rejects unknown process definitions", async () => {
    const app = buildApp();
    const response = await request(app).post("/api/process-instances/start").send({
      ...validStartPayload,
      definitionKey: "unknown-definition"
    });

    expect(response.status).toBe(404);
  });
});

