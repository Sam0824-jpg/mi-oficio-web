export function readPagedItems<T>(data: unknown): {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
} {
  if (Array.isArray(data)) {
    return { items: data as T[], nextCursor: null, hasMore: false };
  }
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (Array.isArray(obj.items)) {
      return {
        items: obj.items as T[],
        nextCursor: typeof obj.nextCursor === "string" ? obj.nextCursor : null,
        hasMore: Boolean(obj.hasMore),
      };
    }
  }
  return { items: [], nextCursor: null, hasMore: false };
}
