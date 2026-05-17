export class ConcurrencyError extends Error {
  constructor(message = "VERSION_CONFLICT") {
    super(message);
    this.name = "ConcurrencyError";
  }
}

export function isConcurrencyError(error: unknown): boolean {
  return error instanceof ConcurrencyError || (error instanceof Error && error.message === "VERSION_CONFLICT");
}
