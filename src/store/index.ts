import { InMemoryWorkflowStore } from "./inMemoryStore.js";
import { MongoWorkflowStore } from "./mongoStore.js";
import type { WorkflowStore } from "./store.js";

export function createStore(): WorkflowStore {
  const dataStore = process.env.DATA_STORE ?? "inmemory";
  if (dataStore === "mongodb") {
    const uri = process.env.MONGODB_URI ?? "mongodb://localhost:27017";
    const dbName = process.env.MONGODB_DB_NAME ?? "orchestration";
    return new MongoWorkflowStore(uri, dbName);
  }
  return new InMemoryWorkflowStore();
}

