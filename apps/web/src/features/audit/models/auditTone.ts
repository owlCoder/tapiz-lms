/** The dot beside a record: green adds, red takes away, amber changes. */
export function auditTone(action: string): string {
  if (/_(created|activated|approved|published|enabled|unlocked)$/.test(action)) return "bg-good";
  if (/_(deleted|deactivated|archived|disabled|locked|rolled_back)$/.test(action)) return "bg-warn";
  if (/_(changed|updated)$/.test(action)) return "bg-signal-400";
  return "bg-(--tapiz-control-border)";
}
