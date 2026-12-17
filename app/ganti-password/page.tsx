import { redirect } from 'next/navigation'
import { getSessionTanpaPenjaga } from '@/lib/auth'
import { GoatMark } from '@/components/GoatMark'
import { palette } from '@/lib/palette'
import GantiPasswordForm from './GantiPasswordForm'

export const metadata = { title: 'Buat Password Baru' }

export default async function GantiPasswordPage() {
  const session = await getSessionTanpaPenjaga()
  if (!session) redirect('/login')
  if (!session.mustChangePassword) redirect('/')

  return (
    <main className="min-h-dvh flex p-4 sm:p-6" style={{ background: palette.cream, color: palette.ink }}>
      <div className="m-auto w-full max-w-[480px]">
        <div className="flex items-center gap-2.5 mb-8 justify-center">
          <GoatMark className="w-8 h-8" />
          <span style={{ fontFamily: "'Fraunces',serif", fontWeight: 600, fontSize: 22, letterSpacing: '-0.02em' }}>KostaHub</span>
        </div>
        <div className="rounded-3xl overflow-hidden bg-white" style={{ border: `1px solid ${palette.border}` }}>
          <div className="p-6 sm:p-8" style={{ background: palette.forest, color: palette.cream }}>
            <h1 style={{ fontFamily: "'Fraunces',serif", fontSize: 'clamp(1.6rem, 3.5vw, 2rem)', lineHeight: 1.1, letterSpacing: '-0.025em' }}>
              Buat Password Baru
            </h1>
            <p className="mt-3 opacity-80" style={{ fontFamily: "'Inter',sans-serif", fontSize: 14, lineHeight: 1.5 }}>
              Halo, {session.name}. Demi keamanan akun, buat password baru sebelum melanjutkan. Langkah ini hanya sekali.
            </p>
          </div>
          <GantiPasswordForm identitas={{ name: session.name, email: session.email }} />
        </div>
      </div>
    </main>
  )
}
