import { apiFetch } from '@/lib/api/client'
import type { Customer } from '@/lib/api/types'

export function getCustomer(customerId: string, token: string) {
  return apiFetch<Customer>(`/customers/${customerId}`, { token })
}
