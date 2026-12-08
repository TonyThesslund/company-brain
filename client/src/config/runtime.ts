const STORAGE_KEY = 'company-brain-api-base'

function normalise(url: string): string {
  return url.replace(/\/$/, '')
}

export const runtime = {
  apiBaseUrl(): string {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) return normalise(saved)
    return normalise(import.meta.env.VITE_API_BASE_URL ?? '')
  },
  setApiBaseUrl(url: string): void {
    localStorage.setItem(STORAGE_KEY, normalise(url))
  },
  clearApiBaseUrl(): void {
    localStorage.removeItem(STORAGE_KEY)
  },
}
