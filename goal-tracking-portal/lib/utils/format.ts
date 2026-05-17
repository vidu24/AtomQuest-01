export function formatInitials(name?: string | null, email?: string): string {
  if (name?.trim()) {
    return name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("");
  }

  return (email?.[0] ?? "U").toUpperCase();
}
