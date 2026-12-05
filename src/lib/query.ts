export type PageQuery = {
  error: string;
  notice: string;
  q: string;
  status: string;
  page: number;
};

export async function readQuery(
  searchParams: Promise<Record<string, string | string[] | undefined>>,
): Promise<PageQuery> {
  const raw = await searchParams;
  const one = (key: string) => {
    const value = raw[key];
    return Array.isArray(value) ? value[0] ?? "" : value ?? "";
  };
  const parsed = Number(one("page"));
  return {
    error: one("error"),
    notice: one("notice"),
    q: one("q").slice(0, 120),
    status: one("status"),
    page: Number.isFinite(parsed) && parsed > 1 ? Math.floor(parsed) : 1,
  };
}
