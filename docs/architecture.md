# Architecture

## Purpose
This service demonstrates process orchestration for an enterprise-style business automation use case. It combines configurable process definitions with TypeScript orchestration logic and exposes operational APIs for starting, routing, claiming, and completing work.

## Flow
1. A client starts a `grid-connection-request` process instance with business variables.
2. The engine executes automatic steps such as intake validation.
3. A decision node routes the request based on `capacityKw`.
4. Human tasks are created for reviewers and planners.
5. Audit events and task state changes are stored for traceability.
6. Metrics expose running/completed instances and task status counts.

## Low-code / high-code split
- Low-code-inspired layer: process definitions in `src/processes/`
- High-code layer: orchestration logic, decision handling, API, persistence, and tests in TypeScript

## Notes
- The repo defaults to an in-memory store for fast local development and tests.
- Docker Compose enables a MongoDB-backed run path for enterprise-style persistence.

