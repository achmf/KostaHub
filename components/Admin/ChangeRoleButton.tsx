'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { UserCog } from 'lucide-react'
import { useToast } from '@/components/ToastProvider'
import { useConfirm } from '@/components/ConfirmProvider'
import { changeUserRole } from '@/actions/admin/changeUserRole'

const LABEL = { OWNER: 'Owner', PETUGAS: 'Petugas' } as const

// changeUserRole hanya menerima OWNER/PETUGAS, jadi peran tujuan selalu peran yang satunya
export default function ChangeRoleButton({ user }: { user: { id: string; name: string; role: 'OWNER' | 'PETUGAS' } }) {
  const router = useRouter()
  const { showToast } = useToast()
  const { confirm } = useConfirm()
  const [pending, startTransition] = useTransition()
  const target = user.role === 'OWNER' ? 'PETUGAS' : 'OWNER'

  const handleChange = async () => {
    const ok = await confirm({
      title: `Jadikan ${LABEL[target]}?`,
      message: `Peran ${user.name} akan diubah dari ${LABEL[user.role]} menjadi ${LABEL[target]}. Hak akses berubah saat itu juga.`,
      confirmText: `Ya, jadikan ${LABEL[target]}`,
    })
    if (!ok) return
    startTransition(async () => {
      try {
        const res = await changeUserRole(user.id, target)
        if (res.error) return showToast({ title: res.error, type: 'error' })
        showToast({ title: `${user.name} sekarang ${LABEL[target]}`, type: 'success' })
        router.refresh()
      } catch {
        showToast({ title: 'Gagal mengubah peran', type: 'error' })
      }
    })
  }

  return (
    <button
      type="button"
      onClick={handleChange}
      disabled={pending}
      className="inline-flex items-center gap-1.5 rounded-lg min-h-9 px-2.5 py-1.5 hover:bg-black/[0.04] disabled:opacity-50"
      style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: '#85561C' }}
    >
      <UserCog size={13} /> {pending ? 'Menyimpan...' : `Jadikan ${LABEL[target]}`}
    </button>
  )
}
