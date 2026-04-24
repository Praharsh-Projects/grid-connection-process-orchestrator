import { gridConnectionDefinition } from "./processes/grid-connection.js";
import type { ProcessDefinition } from "./types.js";

const definitions = [gridConnectionDefinition];

export function listDefinitions(): ProcessDefinition[] {
  return definitions;
}

export function getDefinition(key: string): ProcessDefinition | undefined {
  return definitions.find((definition) => definition.key === key);
}

