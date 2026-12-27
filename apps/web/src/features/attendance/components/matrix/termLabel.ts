/** "Računarske vežbe" -> "RV", for column headers that have no room for the name. */
export function typeCode(name: string) {
  return name.split(/\s+/).map((word) => word[0]).join("").slice(0, 2).toUpperCase();
}
