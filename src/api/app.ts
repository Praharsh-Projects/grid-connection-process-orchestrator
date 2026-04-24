import express from "express";
import { z } from "zod";

import { ProcessEngine, WorkflowError } from "../engine/processEngine.js";
import { claimTaskSchema, completeTaskSchema, startInstanceSchema } from "../engine/schema.js";
import { listDefinitions } from "../processRegistry.js";

export function createApp(engine: ProcessEngine) {
  const app = express();
  app.use(express.json());

  app.get("/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.get("/api/process-definitions", (_request, response) => {
    response.json(listDefinitions());
  });

  app.post("/api/process-instances/start", async (request, response, next) => {
    try {
      const payload = startInstanceSchema.parse(request.body);
      response.status(201).json(await engine.startInstance(payload));
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/process-instances/:instanceId", async (request, response, next) => {
    try {
      response.json(await engine.getInstanceView(request.params.instanceId));
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/tasks", async (request, response) => {
    const status = typeof request.query.status === "string" ? request.query.status : undefined;
    response.json(await engine.listTasks(status));
  });

  app.post("/api/tasks/:taskId/claim", async (request, response, next) => {
    try {
      const payload = claimTaskSchema.parse(request.body);
      response.json(await engine.claimTask(request.params.taskId, payload));
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/tasks/:taskId/complete", async (request, response, next) => {
    try {
      const payload = completeTaskSchema.parse(request.body);
      response.json(await engine.completeTask(request.params.taskId, payload));
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/metrics", async (_request, response) => {
    response.json(await engine.metrics());
  });

  app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
    if (error instanceof WorkflowError) {
      response.status(error.statusCode).json({ error: error.message });
      return;
    }
    if (error instanceof z.ZodError) {
      response.status(400).json({ error: "Invalid request payload.", details: error.flatten() });
      return;
    }
    response.status(500).json({ error: "Unexpected server error." });
  });

  return app;
}

