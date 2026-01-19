export type AuditEventRow = {
  id: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  timestamp: string;
  metadata?: Record<string, string>;
};

const escapeCsv = (value: string) => {
  if (value.includes(",") || value.includes("\"") || value.includes("\n")) {
    return `"${value.replace(/"/g, "\"\"")}"`;
  }
  return value;
};

export const toAuditCsv = (events: AuditEventRow[]) => {
  const header = [
    "id",
    "actorId",
    "action",
    "entityType",
    "entityId",
    "timestamp",
    "metadata",
  ];

  const rows = events.map((event) => [
    event.id,
    event.actorId,
    event.action,
    event.entityType,
    event.entityId,
    event.timestamp,
    event.metadata ? JSON.stringify(event.metadata) : "",
  ]);

  return [header, ...rows]
    .map((row) => row.map((cell) => escapeCsv(cell ?? "")).join(","))
    .join("\n");
};
