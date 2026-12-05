'use server'

import { withMutationAuth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { hewanSchema } from '@/lib/validations/hewan.schema'
import { pembelianSchema } from '@/lib/validations/transaksi.schema'
import { createHewanLogic, transferHewanLogic, editHewanLogic } from '@/services/hewan.service'
import { invalidateHewan } from '@/lib/cache-invalidation'

export const tambahHewan = withMutationAuth(async (session, formData: FormData) => {

  const parsed = hewanSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  let pembelian
  if (formData.get('asal') === 'BELI') {
    const p = pembelianSchema.safeParse({
      tanggalBeli: formData.get('tanggalBeli'),
      harga: formData.get('hargaBeli'),
      penjual: formData.get('penjual'),
      catatan: formData.get('catatanBeli') || undefined,
    })
    if (!p.success) return { error: p.error.issues[0].message }
    pembelian = p.data
  }

  const result = await createHewanLogic(parsed.data, session, formData.get('farmId') as string, pembelian)
  if ('error' in result) return result

  invalidateHewan()
  redirect('/hewan')
})

export const transferHewan = withMutationAuth(async (session, hewanId: string, toFarmId: string, alasan?: string) => {

  const result = await transferHewanLogic(hewanId, toFarmId, alasan, session)
  if ('error' in result) return result

  invalidateHewan()
  revalidatePath('/hewan')
  return { success: true }
})

export const editHewan = withMutationAuth(async (session, hewanId: string, formData: FormData) => {

  const parsed = hewanSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const result = await editHewanLogic(hewanId, parsed.data, session)
  if ('error' in result) return result

  invalidateHewan()
  redirect(`/hewan/${hewanId}`)
})

