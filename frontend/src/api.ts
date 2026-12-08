import type { Project, ProjectPayload, User } from './types'

const API_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8002').replace(/\/$/, '')
const TOKEN_KEY = 'project-manager-token'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const saveToken = (token: string) => localStorage.setItem(TOKEN_KEY, token)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

async function request<T>(path: string, init: RequestInit = {}, authenticated = true): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !(init.body instanceof URLSearchParams)) {
    headers.set('Content-Type', 'application/json')
  }
  const token = authenticated ? getToken() : null
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, { ...init, headers })
  } catch {
    throw new Error('Não foi possível conectar à API. Confira se o backend está rodando na porta 8001.')
  }

  if (response.status === 204) return undefined as T
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && authenticated) {
      clearToken()
      window.dispatchEvent(new Event('session-expired'))
    }
    const detail = data?.detail
    const message = Array.isArray(detail)
      ? detail.map((item: { msg?: string }) => item.msg).join(' ')
      : typeof detail === 'string' ? detail : 'Ocorreu um erro ao processar sua solicitação.'
    throw new Error(message)
  }
  return data as T
}

export const api = {
  login: (email: string, password: string) => {
    const form = new URLSearchParams({ username: email, password, grant_type: 'password' })
    return request<{ access_token: string; token_type: string }>(
      '/auth/login', { method: 'POST', body: form }, false,
    )
  },
  register: (name: string, email: string, password: string) =>
    request<User>('/users', { method: 'POST', body: JSON.stringify({ name, email, password }) }, false),
  me: () => request<User>('/users/me'),
  projects: () => request<Project[]>('/projects?skip=0&limit=100'),
  createProject: (payload: ProjectPayload) =>
    request<Project>('/projects', { method: 'POST', body: JSON.stringify(payload) }),
  updateProject: (id: number, payload: ProjectPayload) =>
    request<Project>(`/projects/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteProject: (id: number) => request<void>(`/projects/${id}`, { method: 'DELETE' }),
}
