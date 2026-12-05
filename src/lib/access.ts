import type { Actor } from "./actor";
import { hasPermission } from "./actor";

export function ownsOrAdmin(actor: Actor, ownerId: string) {
  return actor.id === ownerId || hasPermission(actor, "admin.access");
}
