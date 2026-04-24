import { createApp } from "./api/app.js";
import { ProcessEngine } from "./engine/processEngine.js";
import { createStore } from "./store/index.js";

const port = Number(process.env.PORT ?? 8082);
const store = createStore();
const engine = new ProcessEngine(store);
const app = createApp(engine);

app.listen(port, () => {
  // Keep logging simple; this is a portfolio service.
  console.log(`grid-connection-process-orchestrator listening on ${port}`);
});

