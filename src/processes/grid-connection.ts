import type { ProcessDefinition } from "../types.js";

export const gridConnectionDefinition: ProcessDefinition = {
  key: "grid-connection-request",
  name: "Grid Connection Request",
  version: 1,
  description:
    "A process that handles intake, routing, review, and offer preparation for new grid connection requests.",
  startNodeId: "start",
  nodes: [
    { id: "start", type: "start", name: "Start", next: "validate-intake" },
    { id: "validate-intake", type: "serviceTask", name: "Validate intake", next: "route-capacity-check" },
    {
      id: "route-capacity-check",
      type: "decision",
      name: "Capacity review required?",
      branches: [
        { condition: "variables.capacityKw >= 50", target: "technical-review" },
        { condition: "default", target: "offer-preparation" }
      ]
    },
    {
      id: "technical-review",
      type: "userTask",
      name: "Technical review",
      formFields: ["networkRegion", "requiresSiteVisit", "reviewNotes"],
      next: "offer-preparation"
    },
    {
      id: "offer-preparation",
      type: "userTask",
      name: "Offer preparation",
      formFields: ["estimatedLeadTimeDays", "estimatedCostEur", "customerSegment"],
      next: "complete"
    },
    { id: "complete", type: "end", name: "Complete" }
  ]
};

