/** Whether students see the material now, will see it later, or no longer do. */
export function materialStatus(material: { publishAt: string | null; expiresAt: string | null }, now = new Date()): "scheduled" | "expired" | "visible" {
  if (material.publishAt && new Date(material.publishAt) > now) return "scheduled";
  if (material.expiresAt && new Date(material.expiresAt) <= now) return "expired";
  return "visible";
}
