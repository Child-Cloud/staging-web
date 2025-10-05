export async function parseJsonSafe(res: Response) {
  if (res.status === 204) return null;
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status}: ${txt.slice(0,200)}`);
  }
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    return res.json();
  }
  const txt = await res.text().catch(() => "");
  throw new Error(`Expected JSON, got ${ct || "unknown"}: ${txt.slice(0,200)}`);
}
