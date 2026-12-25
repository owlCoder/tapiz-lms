export function isExternalLink(href: string): boolean {
  return href.startsWith("http") || href.startsWith("mailto:");
}

export function titleCaseFirst(value: string): string {
  return value ? `${value.charAt(0).toLocaleUpperCase()}${value.slice(1)}` : value;
}
