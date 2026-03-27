import { createClient } from './client'

export type ParameterType = 'CONSTANT' | 'INT_RANGE' | 'FLOAT_RANGE' | 'ENUM_LIST'

export interface ParameterDefinition {
  name: string
  type: ParameterType
  value?: unknown
  min?: number
  max?: number
  step?: number
  values?: unknown[]
  description?: string
  [key: string]: unknown
}

export interface ParameterGroup {
  groupName: string
  parameters: ParameterDefinition[]
  [key: string]: unknown
}

export type ParameterSchema = ParameterGroup[] | Record<string, unknown>

export async function fetchParameterSchema(): Promise<ParameterSchema> {
  const { data } = await createClient().get<ParameterSchema>('/api/v1/parameter-schema')
  return data
}
