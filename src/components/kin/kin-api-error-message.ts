export type KinApiOperation =
  "load" | "save-origin" | "remove-origin" | "save-story" | "remove-story";

const operationMessages: Record<KinApiOperation, string> = {
  load: "Could not load your saved Origins and Stories.",
  "save-origin": "Could not save this origin.",
  "remove-origin": "Could not remove this origin.",
  "save-story": "Could not save this story.",
  "remove-story": "Could not remove this story.",
};

export function kinApiErrorMessage(operation: KinApiOperation, error: unknown) {
  const base = operationMessages[operation];
  const detail = error instanceof Error ? error.message.trim() : "";
  return detail ? `${base} ${detail}` : `${base} Please try again.`;
}
