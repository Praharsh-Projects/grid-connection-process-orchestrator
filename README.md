# Grid Connection Process Orchestrator

> A TypeScript workflow orchestration service for automating grid connection request handling in a business process automation context.

## What it does
This project models the kind of process orchestration work done at the intersection of business and IT. It accepts a business request, routes it through configurable process steps, creates human tasks, tracks audit history, and exposes operational APIs for process visibility.

## Why I built it
I wanted a process automation project that shows more than generic backend CRUD. The goal is to demonstrate how business process requirements become maintainable technical flows: configurable definitions, deterministic routing, task management, auditability, and stable APIs.

## Core capabilities
- Start process instances from a business request payload
- Execute automatic service steps and decision routing
- Create and manage human tasks for technical review and offer preparation
- Track audit events for instance and task lifecycle changes
- Expose process, task, and metrics APIs
- Support in-memory storage for fast development and MongoDB for enterprise-style persistence

## Architecture
```mermaid
flowchart LR
  A["Business request"] --> B["Express API"]
  B --> C["TypeScript process engine"]
  C --> D["Process definition"]
  C --> E["Task lifecycle"]
  C --> F["Audit events"]
  E --> G["Store (in-memory or MongoDB)"]
  F --> G
```

More detail: [docs/architecture.md](/Users/praharshchintu/dev/random/grid-connection-process-orchestrator/docs/architecture.md)

## Tech stack
- TypeScript
- Node.js
- Express
- MongoDB
- Vitest
- Docker Compose

## API endpoints
- `GET /health`
- `GET /api/process-definitions`
- `POST /api/process-instances/start`
- `GET /api/process-instances/:instanceId`
- `GET /api/tasks`
- `POST /api/tasks/:taskId/claim`
- `POST /api/tasks/:taskId/complete`
- `GET /api/metrics`

## Quick start
```bash
npm install
npm run dev
```

Docker Compose with MongoDB:
```bash
docker compose up --build
```

## Example start payload
```json
{
  "definitionKey": "grid-connection-request",
  "businessKey": "REQ-1001",
  "startedBy": "analyst@enexis.local",
  "variables": {
    "customerName": "Solar Farm Noord",
    "capacityKw": 80,
    "region": "Brabant",
    "requestedConnectionDate": "2026-07-01",
    "requestCategory": "NEW_CONNECTION"
  }
}
```

## Example output
- [docs/sample_instance.json](/Users/praharshchintu/dev/random/grid-connection-process-orchestrator/docs/sample_instance.json)

## Testing
```bash
npm test
```

Current tests cover:
- definition discovery
- high-capacity and low-capacity routing
- task claiming
- task completion
- process completion
- metrics output
- invalid-definition handling

## Limitations
- This repo uses JSON process definitions rather than a full BPMN engine.
- It models orchestration concepts honestly, but it is not a production BPA platform.
- MongoDB persistence is included, but tests run against the in-memory store for speed and repeatability.

