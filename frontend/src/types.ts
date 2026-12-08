export type User = {
  id: number
  name: string
  email: string
  is_active: boolean
  created_at: string
}

export type Project = {
  id: number
  name: string
  description: string | null
  owner_id: number
  created_at: string
  updated_at: string
}

export type ProjectPayload = {
  name: string
  description: string | null
}
