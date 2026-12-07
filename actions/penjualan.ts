'use server'

import { withMutationAuth } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import { penjualanSchema } from '@/lib/validations/transaksi.schema'
import { catatPenjualanLogic, batalkanPenjualanLogic } from '@/services/penjualan.service'
import { invalidateHewan, invalidateDashboard } from '@/lib/cache-invalidation'

export const catatPenjualan = withMutationAuth(async (session, hewanId: string, formData: FormData) => {
  const parsed = penjualanSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const result = await catatPenjualanLogic(hewanId, parsed.data, session)
  if ('error' in result) return result

  invalidateHewan()
  invalidateDashboard()
  revalidatePath(`/hewan/${hewanId}`)
  revalidatePath('/hewan')
  return { success: true }
})

export const batalkanPenjualan = withMutationAuth(async (session, hewanId: string) => {
  const result = await batalkanPenjualanLogic(hewanId, session)
  if ('error' in result) return result

  invalidateHewan()
  invalidateDashboard()
  revalidatePath(`/hewan/${hewanId}`)
  revalidatePath('/hewan')
  return { success: true, message: result.message }
})
