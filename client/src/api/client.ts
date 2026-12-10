import { runtime } from '../config/runtime'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

/** Full URL for an API path, e.g. "/api/agreements/AGR-002-2026B/pdf". */
export function apiUrl(path: string): string {
  return runtime.apiBaseUrl() + path
}

/**
 * Turn an error response into an ApiError. The API returns {"detail": "..."}, where detail is
 * a message string (e.g. 404) or a list of validation errors (422). Show the message if there
 * is one, otherwise the status code.
 */
async function toApiError(response: Response): Promise<ApiError> {
  let message = `Request failed: ${response.status}`
  try {
    const body: unknown = await response.json()
    if (
      typeof body === 'object' &&
      body !== null &&
      'detail' in body &&
      typeof body.detail === 'string'
    ) {
      message = body.detail
    }
  } catch {
    // Not JSON, e.g. an error page from Nginx. Keep the status code message.
  }
  return new ApiError(response.status, message)
}

export async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(apiUrl(path))
  if (!response.ok) throw await toApiError(response)
  return (await response.json()) as T
}

export async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(apiUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw await toApiError(response)
  return (await response.json()) as T
}
