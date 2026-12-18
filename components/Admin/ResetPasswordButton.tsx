'use client'

import { useState, useTransition } from 'react'
import { KeyRound } from 'lucide-react'
import { Modal, ModalBody, ModalFooter } from '@/components/ui/Modal'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ToastProvider'
import { resetPasswordUser } from '@/actions/admin'
import { InputPassword } from '@/components/ui/InputPassword'

export default function ResetPasswordButton({ user }: { user: { id: string; name: string; email: string } }) {
  const { showToast } = useToast()
  const [open, setOpen] = useState(false)
  const [lengkap, setLengkap] = useState(false)
  const [pending, startTransition] = useTransition()
  const inputId = `reset-pw-${user.id}`

  const close = () => { setOpen(false); setLengkap(false) }
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const password = String(new FormData(e.currentTarget).get('password') ?? '')
    startTransition(async () => {
      try {
        const res = await resetPasswordUser(user.id, password)
        if (res.error) return showToast({ title: res.error, type: 'error' })
        close()
        showToast({ title: `Password ${user.name} berhasil direset`, type: 'success' })
      } catch {
        showToast({ title: 'Gagal mereset password', type: 'error' })
      }
    })
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg min-h-9 px-2.5 py-1.5 hover:bg-black/[0.04]"
        style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: '#2C5F8A' }}
      >
        <KeyRound size={13} /> Reset password
      </button>
      <Modal open={open} onClose={close} title="Reset password" description={`Atur password baru untuk ${user.name}.`}>
        <form onSubmit={submit}>
          <ModalBody>
            <label htmlFor={inputId} className="block mb-1.5" style={{ fontFamily: "'Inter',sans-serif", fontSize: 12.5, color: '#0D140F' }}>
              Password baru
            </label>
            <InputPassword id={inputId} name="password" syarat identitas={user} onLengkap={setLengkap} />
            <p className="mt-2" style={{ fontSize: 12.5, color: 'rgba(13,20,15,0.62)' }}>Pengguna keluar dari semua perangkat dan diminta membuat password sendiri saat masuk.</p>
          </ModalBody>
          <ModalFooter>
            <Button type="button" variant="outline" onClick={close}>Batal</Button>
            <Button type="submit" disabled={pending || !lengkap}>{pending ? 'Menyimpan...' : 'Reset password'}</Button>
          </ModalFooter>
        </form>
      </Modal>
    </>
  )
}
