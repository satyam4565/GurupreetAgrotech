import type { Db, Tx } from "@/lib/db";

type Client = Db | Tx;

export type AuditEntry = {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ip?: string | null;
};

/**
 * Appends to the audit log. Pass the transaction client when the audited
 * change happens inside a transaction, so the log entry commits (or rolls
 * back) together with the change itself.
 */
export async function writeAudit(client: Client, entry: AuditEntry) {
  await client.auditLog.create({
    data: {
      actorId: entry.actorId ?? null,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId ?? null,
      metadata: entry.metadata ? JSON.stringify(entry.metadata) : null,
      ip: entry.ip ?? null,
    },
  });
}
