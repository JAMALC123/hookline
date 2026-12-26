/** Send a change to the test-set route. True if it was saved. */
export async function postTestSet(body: unknown): Promise<boolean> {
  try {
    return (await fetch("/api/admin/test-set", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), cache: "no-store" })).ok;
  } catch {
    return false;
  }
}
