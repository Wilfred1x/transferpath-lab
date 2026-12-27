export async function loadJson<T>(path: string): Promise<T> {
  const base = import.meta.env.BASE_URL
  const res = await fetch(`${base}${path}`)
  if (!res.ok) throw new Error(`Failed to load ${path}`)
  return res.json() as Promise<T>
}