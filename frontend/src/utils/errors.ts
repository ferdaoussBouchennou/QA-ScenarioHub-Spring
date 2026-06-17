export function getErrorMessage(err: unknown, fallback = 'Une erreur est survenue'): string {
  const e = err as { response?: { data?: { message?: string; error?: string } } }
  return e?.response?.data?.message || e?.response?.data?.error || fallback
}
