import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { Users, ShieldCheck, Stethoscope, UserCog, Clock, CheckCircle2, XCircle } from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState'
import { getSession } from '@/lib/auth'
import AdminUsersHeader from '@/components/Admin/AdminUsersHeader'
import ResetPasswordButton from '@/components/Admin/ResetPasswordButton'
import DeleteUserButton from '@/components/Admin/DeleteUserButton'
import ChangeRoleButton from '@/components/Admin/ChangeRoleButton'
import { SearchBar } from '@/components/Layout/SearchBar'

const palette = {
  ink: '#0D140F',
  ochre: '#C7873E',
  border: 'rgba(13,20,15,0.09)',
  moss: '#3F5B3A',
  danger: '#B5443B',
  info: '#2C5F8A',
}

const roleBadge: Record<string, { label: string; color: string; bg: string }> = {
  OWNER: { label: 'Owner', color: '#A0692B', bg: 'rgba(160,105,43,0.12)' },
  PETUGAS: { label: 'Petugas', color: '#2C5F8A', bg: 'rgba(44,95,138,0.12)' },
  SUPER_ADMIN: { label: 'Super Admin', color: '#B5443B', bg: 'rgba(181,68,59,0.08)' },
  DINAS: { label: 'Dinas', color: '#1E78A0', bg: 'rgba(30,120,160,0.12)' },
}

const approvalBadge: Record<string, { label: string; color: string; bg: string; icon: React.ElementType }> = {
  APPROVED: { label: 'Disetujui', color: palette.moss, bg: 'rgba(63,91,58,0.10)', icon: CheckCircle2 },
  PENDING: { label: 'Pending', color: '#9B6A1E', bg: 'rgba(199,135,62,0.12)', icon: Clock },
  REJECTED: { label: 'Ditolak', color: palette.danger, bg: 'rgba(181,68,59,0.08)', icon: XCircle },
}

export default async function AdminUsersPage(props: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await props.searchParams).q ?? '').trim().toLowerCase()
  const session = await getSession()
  if (session?.role !== 'SUPER_ADMIN') redirect('/admin')
  const users = await prisma.user.findMany({
    where: { deletedAt: null },
    omit: { password: true }, // objek ini diteruskan ke komponen klien
    include: {
      farms: {
        include: { farm: { select: { id: true, nama: true } } },
        orderBy: { assignedAt: 'asc' },
        take: 3, // ambil max 3 farm untuk ditampilkan
      }
    },
    orderBy: { createdAt: 'desc' },
  })

  // Pencarian hanya menyaring daftar; statistik tetap untuk semua user
  const shown = q ? users.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(q)) : users

  const totalOwner = users.filter((u) => u.role === 'OWNER').length
  const totalPetugas = users.filter((u) => u.role === 'PETUGAS').length
  const stats = [
    { label: 'Total User', value: users.length, icon: Users, color: palette.ochre, bg: 'rgba(199,135,62,0.10)' },
    { label: 'Owner', value: totalOwner, icon: UserCog, color: '#A0692B', bg: 'rgba(199,135,62,0.12)' },
    { label: 'Petugas', value: totalPetugas, icon: ShieldCheck, color: palette.info, bg: 'rgba(44,95,138,0.10)' },
  ]

  return (
    <div>
      {/* Header */}
      <AdminUsersHeader totalUsers={users.length} canCreate={session?.role === 'SUPER_ADMIN'} />

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-8">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div
              key={stat.label}
              className="p-4 rounded-2xl"
              style={{ background: '#fff', border: `1px solid ${palette.border}` }}
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-3" style={{ background: stat.bg }}>
                <Icon size={15} style={{ color: stat.color }} />
              </div>
              <div style={{ fontFamily: "'Fraunces',serif", fontSize: 22, fontWeight: 400, color: palette.ink }}>
                {stat.value}
              </div>
              <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', color: 'rgba(13,20,15,0.65)', marginTop: 4 }}>
                {stat.label.toUpperCase()}
              </div>
            </div>
          )
        })}
      </div>

      <div className="mb-5">
        <SearchBar placeholder="Cari nama atau email user..." />
      </div>

      {/* Table */}
      <div className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${palette.border}`, background: '#fff' }}>
        {/* Mobile: kartu per user (tabel tampil mulai md) */}
        <div className="md:hidden">
          {shown.map((user, i) => {
            const rb = roleBadge[user.role] || { label: user.role, color: palette.ink, bg: 'rgba(13,20,15,0.06)' }
            return (
              <div
                key={user.id}
                className="flex items-start gap-3 px-4 py-4"
                style={{ borderBottom: i < shown.length - 1 ? `1px solid ${palette.border}` : 'none' }}
              >
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                  style={{ background: rb.bg, color: rb.color, fontFamily: "'Fraunces',serif", fontSize: 13, fontWeight: 600 }}
                >
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="break-words" style={{ fontFamily: "'Inter',sans-serif", fontSize: 13.5, fontWeight: 500, color: palette.ink }}>
                        {user.name}
                      </div>
                      <div className="break-all" style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: 'rgba(13,20,15,0.65)' }}>
                        {user.email}
                      </div>
                    </div>
                    <span
                      className="shrink-0 whitespace-nowrap px-2.5 py-1 rounded-full"
                      style={{ background: rb.bg, color: rb.color, fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.10em' }}
                    >
                      {rb.label}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2">
                    {user.farms.length > 0 ? (
                      <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: palette.ink }}>
                        {user.farms[0].farm.nama}
                        {user.farms.length > 1 && (
                          <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: 'rgba(13,20,15,0.65)', marginLeft: 4 }}>
                            +{user.farms.length - 1} lagi
                          </span>
                        )}
                      </span>
                    ) : (
                      <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: 'rgba(13,20,15,0.65)' }}>
                        {user.role === 'SUPER_ADMIN' || user.role === 'DINAS' ? '— semua farm' : '— belum ada farm'}
                      </span>
                    )}
                    <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: 'rgba(13,20,15,0.65)' }}>
                      Bergabung {new Date(user.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </div>
                  {user.id !== session?.id && <div className="mt-2 -ml-2.5 flex flex-wrap"><ResetPasswordButton user={user} />{(user.role === 'OWNER' || user.role === 'PETUGAS') && <ChangeRoleButton user={{ ...user, role: user.role }} />}{user.role !== 'SUPER_ADMIN' && <DeleteUserButton user={user} />}</div>}
                </div>
              </div>
            )
          })}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: `1px solid ${palette.border}`, background: 'rgba(13,20,15,0.02)' }}>
                {['User', 'Role', 'Farm', 'Bergabung', 'Aksi'].map((col) => (
                  <th
                    key={col}
                    className="text-left px-5 py-3.5"
                    style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', color: 'rgba(13,20,15,0.65)', fontWeight: 400 }}
                  >
                    {col.toUpperCase()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((user, i) => {
                const rb = roleBadge[user.role] || { label: user.role, color: palette.ink, bg: 'rgba(13,20,15,0.06)' }
                return (
                  <tr
                    key={user.id}
                    style={{
                      borderBottom: i < shown.length - 1 ? `1px solid ${palette.border}` : 'none',
                    }}
                    className="hover:bg-black/[0.015] transition-colors"
                  >
                    {/* User */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                          style={{ background: rb.bg, color: rb.color, fontFamily: "'Fraunces',serif", fontSize: 13, fontWeight: 600 }}
                        >
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 13.5, fontWeight: 500, color: palette.ink }}>
                            {user.name}
                          </div>
                          <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: 'rgba(13,20,15,0.65)' }}>
                            {user.email}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="px-5 py-4">
                      <span
                        className="px-2.5 py-1 rounded-full"
                        style={{ background: rb.bg, color: rb.color, fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.10em' }}
                      >
                        {rb.label}
                      </span>
                    </td>

                    {/* Farm */}
                    <td className="px-5 py-4">
                      {user.farms.length > 0 ? (
                        <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: palette.ink }}>
                          {user.farms[0].farm.nama}
                          {user.farms.length > 1 && (
                            <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: 'rgba(13,20,15,0.65)', marginLeft: 4 }}>
                              +{user.farms.length - 1} lagi
                            </span>
                          )}
                        </span>
                      ) : (
                        <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: 'rgba(13,20,15,0.65)' }}>
                          {user.role === 'SUPER_ADMIN' || user.role === 'DINAS' ? '— semua farm' : '— belum ada farm'}
                        </span>
                      )}
                    </td>

                    {/* Bergabung */}
                    <td className="px-5 py-4">
                      <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: 'rgba(13,20,15,0.65)' }}>
                        {new Date(user.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    </td>

                    {/* Aksi */}
                    <td className="px-5 py-4">
                      {user.id !== session?.id && <div className="flex flex-col items-start"><ResetPasswordButton user={user} />{(user.role === 'OWNER' || user.role === 'PETUGAS') && <ChangeRoleButton user={{ ...user, role: user.role }} />}{user.role !== 'SUPER_ADMIN' && <DeleteUserButton user={user} />}</div>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {shown.length === 0 && (
          <EmptyState
            icon={Users}
            title={q ? 'Tidak ada user yang cocok' : 'Belum ada user'}
            description="User yang mendaftar ke sistem akan muncul di sini."
          />
        )}
      </div>
    </div>
  )
}
