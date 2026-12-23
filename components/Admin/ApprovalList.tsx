"use client";

import { BATAS } from '@/lib/batas-kolom'
import { useState, useTransition, useRef, useEffect } from "react";
import { approveRegistration, rejectRegistration } from "@/actions/admin";
import {
  bulkApproveFarms,
  bulkRejectFarms,
} from "@/actions/admin/bulkApproval";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  X,
  User,
  Building2,
  Phone,
  Mail,
  MapPin,
  FileText,
  ExternalLink,
  AlertTriangle,
  CheckSquare,
  Square,
  CheckCheck,
} from "lucide-react";
import PaginationControl from "./PaginationControl";
import { usePagination } from "@/hooks/usePagination";
import { useConfirm } from "@/components/ConfirmProvider";
import { useToast } from "@/components/ToastProvider";
import { useSearchParams } from "next/navigation";
import { SearchBar } from "@/components/Layout/SearchBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatTanggalWIB } from "@/lib/tanggal";

const palette = {
  cream: "#F2EDE0",
  forest: "#1B2A1F",
  ink: "#0D140F",
  ochre: "#C7873E", ochreText: '#85561C',
  border: "rgba(13,20,15,0.10)",
  danger: "#B5443B",
  dangerBg: "rgba(181,68,59,0.08)",
  dangerBorder: "rgba(181,68,59,0.2)",
};

type FarmData = {
  id: string;
  nama: string;
  alamat: string | null;
  lat: number | null;
  lng: number | null;
  deskripsi: string | null;
  sertifikatUrl: string | null;
};

type PendingUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  createdAt: Date;
  // New multi-farm structure (from UserFarm junction)
  farms?: { farm: FarmData }[];
  // Computed for display (backward compat)
  farm?: FarmData | null;
};

// ─── Reject Reason Modal ────────────────────────────────────────────────────────
function RejectModal({
  subtitle,
  onConfirm,
  onCancel,
  isLoading,
}: {
  subtitle: string;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
  isLoading: boolean;
}) {
  const [reason, setReason] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !isLoading && onCancel();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isLoading, onCancel]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onConfirm(reason.trim());
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(13,20,15,0.5)", backdropFilter: "blur(4px)" }}
      onClick={onCancel}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 8 }}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
        role="dialog"
        aria-modal="true"
        aria-label="Tolak Pendaftaran"
        className="w-full max-w-[440px] rounded-2xl overflow-hidden"
        style={{ background: "#fff", border: `1px solid ${palette.border}` }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-6 pt-6 pb-4"
          style={{ borderBottom: `1px solid ${palette.border}` }}
        >
          <div className="flex items-center gap-3 mb-1">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center"
              style={{ background: palette.dangerBg }}
            >
              <AlertTriangle size={16} style={{ color: palette.danger }} />
            </div>
            <div>
              <div
                style={{
                  fontFamily: "'Inter',sans-serif",
                  fontWeight: 600,
                  fontSize: 15,
                  color: palette.ink,
                }}
              >
                Tolak Pendaftaran
              </div>
              <div
                style={{
                  fontFamily: "'Inter',sans-serif",
                  fontSize: 12,
                  color: "rgba(13,20,15,0.65)",
                }}
              >
                {subtitle}
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <p
            style={{
              fontFamily: "'Inter',sans-serif",
              fontSize: 14,
              color: "rgba(13,20,15,0.7)",
              lineHeight: 1.6,
            }}
          >
            Owner akan melihat alasan penolakan di halaman Farm dan
            dapat{" "}
            <strong style={{ color: palette.ink }}>mengajukan ulang</strong>{" "}
            setelah merevisi data farm.
          </p>

          <div>
            <label
              htmlFor="reject-reason"
              style={{
                fontFamily: "'JetBrains Mono',monospace",
                fontSize: 11,
                letterSpacing: "0.08em",
                color: "rgba(13,20,15,0.65)",
                display: "block",
                marginBottom: 8,
              }}
            >
              ALASAN PENOLAKAN <span style={{ opacity: 0.5 }}>(opsional)</span>
            </label>
            <textarea
              id="reject-reason"
              ref={textareaRef}
              rows={3}
              value={reason}
              maxLength={BATAS.alasanTolak}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Sertifikat farm belum dilampirkan, data alamat tidak lengkap..."
              className="w-full px-4 py-3 rounded-xl transition-all resize-none"
              style={{
                background: "rgba(13,20,15,0.03)",
                border: `1px solid ${palette.border}`,
                fontFamily: "'Inter',sans-serif",
                fontSize: 13,
                color: palette.ink,
                outline: "none",
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = palette.danger;
                e.currentTarget.style.background = "#fff";
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = palette.border;
                e.currentTarget.style.background = "rgba(13,20,15,0.03)";
              }}
            />
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onCancel}
              disabled={isLoading}
              className="cursor-pointer flex-1 py-3 rounded-full transition-opacity hover:opacity-70"
              style={{
                background: "rgba(13,20,15,0.06)",
                color: palette.ink,
                fontFamily: "'Inter',sans-serif",
                fontSize: 13,
                border: `1px solid ${palette.border}`,
              }}
            >
              Batal
            </button>
            <button
              id="confirm-reject-btn"
              type="submit"
              disabled={isLoading}
              className="cursor-pointer flex-1 flex items-center justify-center gap-2 py-3 rounded-full transition-opacity"
              style={{
                background: palette.danger,
                color: "#fff",
                fontFamily: "'Inter',sans-serif",
                fontSize: 13,
                opacity: isLoading ? 0.6 : 1,
                cursor: isLoading ? "not-allowed" : "pointer",
              }}
            >
              <X size={14} />
              {isLoading ? "Memproses…" : "Tolak Pendaftaran"}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────
export default function ApprovalList({
  users,
  userRole,
}: {
  users: PendingUser[];
  userRole?: string;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [rejectingUser, setRejectingUser] = useState<PendingUser | null>(null);
  const [removedIds, setRemovedIds] = useState<Set<string>>(new Set());
  const searchParams = useSearchParams();
  const q = searchParams.get('q')?.toLowerCase() || '';

  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkMode, setBulkMode] = useState(false);
  const [isBulking, startBulkTransition] = useTransition();
  const [bulkRejectOpen, setBulkRejectOpen] = useState(false);

  const { confirm: showConfirm } = useConfirm();
  const { showToast } = useToast();

  async function handleApprove(userId: string, e: React.MouseEvent) {
    e.stopPropagation();
    const ok = await showConfirm({
      title: "Setujui Pendaftaran",
      message: "Setujui pendaftaran ini? Owner akan bisa mengakses dashboard.",
      variant: "primary",
      confirmText: "Setujui",
    });
    if (!ok) return;

    setProcessingId(userId);
    startTransition(async () => {
      try {
        const res = await approveRegistration(userId);
        if (res?.error) {
          showToast({ title: "Gagal", message: res.error, type: "error" });
        } else {
          setRemovedIds((prev) => new Set(prev).add(userId));
          showToast({
            title: "Disetujui",
            message: "Pendaftaran disetujui. Owner kini bisa mengakses dashboard farm.",
            type: "success",
          });
        }
      } catch (err: unknown) {
        showToast({
          title: "Gagal",
          message:
            err instanceof Error ? err.message : "Terjadi kesalahan sistem",
          type: "error",
        });
      } finally {
        setProcessingId(null);
      }
    });
  }

  function handleRejectConfirm(reason: string) {
    if (!rejectingUser) return;
    const userId = rejectingUser.id;
    setProcessingId(userId);
    setRejectingUser(null);

    startTransition(async () => {
      try {
        const res = await rejectRegistration(userId, reason);
        if (res?.error) {
          showToast({ title: "Gagal", message: res.error, type: "error" });
        } else {
          setRemovedIds((prev) => new Set(prev).add(userId));
          showToast({
            title: "Ditolak",
            message:
              "Pendaftaran ditolak. Owner dapat mengajukan ulang setelah revisi.",
            type: "success",
          });
        }
      } catch (err: unknown) {
        showToast({
          title: "Gagal",
          message:
            err instanceof Error ? err.message : "Terjadi kesalahan sistem",
          type: "error",
        });
      } finally {
        setProcessingId(null);
      }
    });
  }

  async function handleBulkApprove() {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;
    const ok = await showConfirm({
      title: "Setujui Pilihan",
      message: `Setujui ${ids.length} farm yang dipilih?`,
      variant: "primary",
      confirmText: "Setujui Semua",
    });
    if (!ok) return;
    startBulkTransition(async () => {
      try {
        const res = await bulkApproveFarms(ids);
        if (res?.error) {
          showToast({ title: "Gagal", message: res.error, type: "error" });
        } else {
          setRemovedIds((prev) => new Set([...prev, ...ids]));
          setSelectedIds(new Set());
          setBulkMode(false);
          showToast({
            title: "Berhasil",
            message: `${res.count} farm berhasil disetujui.`,
            type: "success",
          });
        }
      } catch {
        showToast({ title: "Gagal", message: "Terjadi kesalahan sistem. Coba lagi.", type: "error" });
      }
    });
  }

  // Alasan diisi lewat RejectModal yang sama dengan tolak satuan (bukan window.prompt)
  function handleBulkReject() {
    if (selectedIds.size) setBulkRejectOpen(true);
  }

  function handleBulkRejectConfirm(reason: string) {
    const ids = Array.from(selectedIds);
    startBulkTransition(async () => {
      try {
        const res = await bulkRejectFarms(ids, reason);
        setBulkRejectOpen(false);
        if (res?.error) {
          showToast({ title: "Gagal", message: res.error, type: "error" });
        } else {
          setRemovedIds((prev) => new Set([...prev, ...ids]));
          setSelectedIds(new Set());
          setBulkMode(false);
          showToast({
            title: "Berhasil",
            message: `${res.count} farm ditolak.`,
            type: "success",
          });
        }
      } catch {
        showToast({ title: "Gagal", message: "Terjadi kesalahan sistem. Coba lagi.", type: "error" });
      }
    });
  }

  const visibleUsers = users.filter((u) => {
    if (removedIds.has(u.id)) return false;
    if (!q) return true;
    return u.name.toLowerCase().includes(q) || (u.farm?.nama.toLowerCase().includes(q) ?? false);
  });
  const PER_PAGE = 10;
  const { paged, page, totalPages, onPrev, onNext } = usePagination(
    visibleUsers,
    PER_PAGE,
  );
  const allSelected =
    visibleUsers.length > 0 && visibleUsers.every((u) => selectedIds.has(u.id));

  return (
    <div className="space-y-3 relative">
      <div className="mb-5 flex flex-row items-center justify-between gap-3 sm:gap-4">
        <SearchBar placeholder="Cari nama owner atau nama farm..." />
      </div>

      {/* Bulk Toolbar */}
      {userRole !== "DINAS" && (
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <button
            onClick={() => {
              setBulkMode((p) => !p);
              setSelectedIds(new Set());
            }}
            className="cursor-pointer flex items-center gap-2 px-4 py-2 rounded-xl transition-all"
            style={{
              fontFamily: "'Inter',sans-serif",
              fontSize: 12,
              background: bulkMode ? palette.forest : "#fff",
              color: bulkMode ? palette.cream : palette.ink,
              border: `1px solid ${bulkMode ? palette.forest : "rgba(13,20,15,0.1)"}`,
            }}
          >
            {bulkMode ? <CheckSquare size={13} /> : <Square size={13} />}
            {bulkMode ? "Mode Massal Aktif" : "Mode Pilihan Massal"}
          </button>

          {bulkMode && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  if (allSelected) setSelectedIds(new Set());
                  else setSelectedIds(new Set(visibleUsers.map((u) => u.id)));
                }}
                className="cursor-pointer flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-lg transition-all"
                style={{
                  fontFamily: "'JetBrains Mono',monospace",
                  fontSize: 11,
                  background: "rgba(13,20,15,0.06)",
                  color: palette.ink,
                  border: "1px solid rgba(13,20,15,0.1)",
                }}
              >
                <CheckCheck size={11} />
                {allSelected ? "Batal Semua" : "Pilih Semua"}
              </button>
              {selectedIds.size > 0 && (
                <>
                  <button
                    onClick={handleBulkApprove}
                    disabled={isBulking}
                    className="cursor-pointer flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-lg transition-all"
                    style={{
                      fontFamily: "'Inter',sans-serif",
                      fontSize: 12,
                      background: palette.forest,
                      color: palette.cream,
                      opacity: isBulking ? 0.6 : 1,
                    }}
                  >
                    <Check size={12} />
                    Setujui {selectedIds.size}
                  </button>
                  <button
                    onClick={handleBulkReject}
                    disabled={isBulking}
                    className="cursor-pointer flex items-center gap-1.5 min-h-9 px-3 py-1.5 rounded-lg transition-all"
                    style={{
                      fontFamily: "'Inter',sans-serif",
                      fontSize: 12,
                      background: "rgba(181,68,59,0.1)",
                      color: palette.danger,
                      border: "1px solid rgba(181,68,59,0.3)",
                      opacity: isBulking ? 0.6 : 1,
                    }}
                  >
                    <X size={12} />
                    Tolak {selectedIds.size}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Reject Modal */}
      <AnimatePresence>
        {rejectingUser && (
          <RejectModal
            subtitle={`${rejectingUser.name} — ${rejectingUser.farm?.nama ?? ''}`}
            onConfirm={handleRejectConfirm}
            onCancel={() => setRejectingUser(null)}
            isLoading={isPending && processingId === rejectingUser.id}
          />
        )}
        {bulkRejectOpen && (
          <RejectModal
            subtitle={`${selectedIds.size} pendaftaran dipilih`}
            onConfirm={handleBulkRejectConfirm}
            onCancel={() => setBulkRejectOpen(false)}
            isLoading={isBulking}
          />
        )}
      </AnimatePresence>

      {visibleUsers.length === 0 && (
        <div className="rounded-2xl" style={{ background: "#fff", border: `1px solid ${palette.border}` }}>
          <EmptyState
            icon={CheckCheck}
            title={q ? "Tidak ada pendaftaran yang cocok" : "Semua pendaftaran sudah diproses"}
            description={q ? "Coba kata kunci lain." : undefined}
          />
        </div>
      )}

      {/* User cards */}
      {paged.map((rawUser) => {
        // Compute farm dari junction table (farms[0]) jika belum ada
        const user: PendingUser = {
          ...rawUser,
          farm: rawUser.farm ?? rawUser.farms?.[0]?.farm ?? null,
        };
        const isExpanded = expandedId === user.id;
        const isProcessing = processingId === user.id && isPending;
        const isSelected = selectedIds.has(user.id);

        return (
          <motion.div
            key={user.id}
            layout
            className="rounded-2xl overflow-hidden"
            style={{
              background: "#fff",
              border: `1px solid ${isSelected ? palette.ochre : palette.border}`,
              outline: isSelected ? `2px solid rgba(199,135,62,0.25)` : "none",
            }}
          >
            {/* Summary row */}
            <div className="w-full flex items-center gap-3 px-4 sm:px-6 py-5">
              {/* Checkbox */}
              {bulkMode && (
                <button
                  className="cursor-pointer shrink-0"
                  onClick={() => {
                    setSelectedIds((prev) => {
                      const next = new Set(prev);
                      if (next.has(user.id)) next.delete(user.id);
                      else next.add(user.id);
                      return next;
                    });
                  }}
                  aria-label={isSelected ? "Hapus pilihan" : "Pilih farm ini"}
                >
                  {isSelected ? (
                    <CheckSquare size={17} style={{ color: palette.ochre }} />
                  ) : (
                    <Square size={17} style={{ color: "rgba(13,20,15,0.3)" }} />
                  )}
                </button>
              )}
              <button
                className="cursor-pointer flex-1 min-w-0 flex items-center gap-3 sm:gap-4 text-left"
                onClick={() =>
                  !bulkMode && setExpandedId(isExpanded ? null : user.id)
                }
                style={{ fontFamily: "'Inter',sans-serif" }}
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    background: palette.ochre,
                    color: palette.ink,
                    fontFamily: "'Fraunces',serif",
                    fontSize: 16,
                  }}
                >
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="min-w-0 wrap-anywhere" style={{ fontWeight: 500, fontSize: 15 }}>
                      {user.name}
                    </span>
                    <span
                      className="px-2 py-0.5 rounded-full"
                      style={{
                        background: "rgba(199,135,62,0.15)",
                        color: palette.ochreText,
                        fontFamily: "'JetBrains Mono',monospace",
                        fontSize: 11,
                        letterSpacing: "0.1em",
                      }}
                    >
                      MENUNGGU
                    </span>
                  </div>
                  <div
                    className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1"
                    style={{ fontSize: 12, color: "rgba(13,20,15,0.65)" }}
                  >
                    <span className="flex items-center gap-1 min-w-0">
                      <Building2 size={11} className="shrink-0" />
                      <span className="min-w-0 wrap-anywhere">{user.farm?.nama}</span>
                    </span>
                    <span className="flex items-center gap-1 min-w-0">
                      <Mail size={11} className="shrink-0" />
                      <span className="min-w-0 break-all">{user.email}</span>
                    </span>
                    <span className="sm:hidden">{formatTanggalWIB(new Date(user.createdAt))}</span>
                  </div>
                </div>
                <div
                  className="hidden sm:block shrink-0 whitespace-nowrap"
                  style={{
                    fontSize: 12,
                    color: "rgba(13,20,15,0.65)",
                    fontFamily: "'JetBrains Mono',monospace",
                  }}
                >
                  {formatTanggalWIB(new Date(user.createdAt))}
                </div>
              </button>
            </div>

            {/* Expanded detail */}
            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden"
                >
                  <div
                    className="px-4 sm:px-6 pb-6 border-t"
                    style={{ borderColor: palette.border }}
                  >
                    <div className="grid md:grid-cols-2 gap-6 pt-5">
                      {/* Owner info */}
                      <div className="min-w-0">
                        <div
                          className="mb-3"
                          style={{
                            fontFamily: "'JetBrains Mono',monospace",
                            fontSize: 11,
                            letterSpacing: "0.08em",
                            color: "rgba(13,20,15,0.65)",
                          }}
                        >
                          DATA OWNER
                        </div>
                        <div
                          className="space-y-2"
                          style={{
                            fontFamily: "'Inter',sans-serif",
                            fontSize: 13,
                          }}
                        >
                          <div className="flex items-center gap-2">
                            <User size={13} className="shrink-0" style={{ opacity: 0.5 }} />
                            <span className="min-w-0 wrap-anywhere">{user.name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Mail size={13} className="shrink-0" style={{ opacity: 0.5 }} />
                            <span className="min-w-0 break-all">{user.email}</span>
                          </div>
                          {user.phone && (
                            <div className="flex items-center gap-2">
                              <Phone size={13} style={{ opacity: 0.5 }} />
                              {user.phone}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Farm info */}
                      <div className="min-w-0">
                        <div
                          className="mb-3"
                          style={{
                            fontFamily: "'JetBrains Mono',monospace",
                            fontSize: 11,
                            letterSpacing: "0.08em",
                            color: "rgba(13,20,15,0.65)",
                          }}
                        >
                          DATA FARM
                        </div>
                        <div
                          className="space-y-2"
                          style={{
                            fontFamily: "'Inter',sans-serif",
                            fontSize: 13,
                          }}
                        >
                          <div className="flex items-center gap-2">
                            <Building2 size={13} className="shrink-0" style={{ opacity: 0.5 }} />
                            <span className="min-w-0 wrap-anywhere">{user.farm?.nama}</span>
                          </div>
                          {user.farm?.alamat && (
                            <div className="flex items-center gap-2">
                              <MapPin size={13} className="shrink-0" style={{ opacity: 0.5 }} />
                              <span className="min-w-0 wrap-anywhere">{user.farm.alamat}</span>
                            </div>
                          )}
                          {user.farm?.lat && user.farm?.lng && (
                            <div
                              className="flex items-center gap-2"
                              style={{ color: "rgba(13,20,15,0.65)" }}
                            >
                              <MapPin size={13} style={{ opacity: 0.5 }} />
                              {user.farm.lat.toFixed(6)},{" "}
                              {user.farm.lng.toFixed(6)}
                            </div>
                          )}
                          {user.farm?.deskripsi && (
                            <div className="flex items-start gap-2">
                              <FileText
                                size={13}
                                style={{ opacity: 0.5, marginTop: 2 }}
                              />
                              {user.farm.deskripsi}
                            </div>
                          )}
                          {user.farm?.sertifikatUrl && (
                            <a
                              href={user.farm.sertifikatUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2"
                              style={{ color: palette.ochreText }}
                            >
                              <ExternalLink size={13} />
                              Lihat Sertifikat
                            </a>
                          )}
                        </div>

                        {/* Map Preview */}
                        {user.farm?.lat && user.farm?.lng && (
                          <div
                            className="mt-4 rounded-xl overflow-hidden"
                            style={{ border: `1px solid ${palette.border}` }}
                          >
                            <div
                              className="flex items-center gap-1.5 px-3 py-2"
                              style={{
                                background: "rgba(13,20,15,0.03)",
                                borderBottom: `1px solid ${palette.border}`,
                                fontFamily: "'JetBrains Mono',monospace",
                                fontSize: 11,
                                letterSpacing: "0.08em",
                                color: "rgba(13,20,15,0.65)",
                              }}
                            >
                              <MapPin size={9} />
                              LOKASI FARM
                            </div>
                            <iframe
                              src={`https://www.openstreetmap.org/export/embed.html?bbox=${user.farm.lng - 0.01}%2C${user.farm.lat - 0.01}%2C${user.farm.lng + 0.01}%2C${user.farm.lat + 0.01}&layer=mapnik&marker=${user.farm.lat}%2C${user.farm.lng}`}
                              width="100%"
                              height="200"
                              style={{ border: "none", display: "block" }}
                              loading="lazy"
                              title={`Lokasi ${user.farm.nama}`}
                            />
                            <a
                              href={`https://www.openstreetmap.org/?mlat=${user.farm.lat}&mlon=${user.farm.lng}#map=15/${user.farm.lat}/${user.farm.lng}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-center gap-1.5 py-2 transition-opacity hover:opacity-70"
                              style={{
                                fontFamily: "'Inter',sans-serif",
                                fontSize: 12,
                                color: palette.ochreText,
                                borderTop: `1px solid ${palette.border}`,
                              }}
                            >
                              <ExternalLink size={11} />
                              Buka di OpenStreetMap
                            </a>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    {userRole !== "DINAS" && (
                      <div
                        className="flex items-center gap-3 mt-6 pt-5 border-t"
                        style={{ borderColor: palette.border }}
                      >
                        <button
                          id={`approve-btn-${user.id}`}
                          type="button"
                          onClick={(e) => handleApprove(user.id, e)}
                          disabled={isProcessing}
                          className="cursor-pointer flex-1 flex items-center justify-center gap-2 py-3 rounded-full transition-all"
                          style={{
                            background: palette.forest,
                            color: palette.cream,
                            fontFamily: "'Inter',sans-serif",
                            fontSize: 13,
                            opacity: isProcessing ? 0.6 : 1,
                          }}
                        >
                          <Check size={15} />
                          {isProcessing ? "Memproses…" : "Setujui"}
                        </button>
                        <button
                          id={`reject-btn-${user.id}`}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRejectingUser(user);
                          }}
                          disabled={isProcessing}
                          className="cursor-pointer flex-1 flex items-center justify-center gap-2 py-3 rounded-full transition-all"
                          style={{
                            background: palette.dangerBg,
                            color: palette.danger,
                            border: `1px solid ${palette.dangerBorder}`,
                            fontFamily: "'Inter',sans-serif",
                            fontSize: 13,
                            opacity: isProcessing ? 0.6 : 1,
                          }}
                        >
                          <X size={15} />
                          {isProcessing ? "Memproses…" : "Tolak"}
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}

      {visibleUsers.length > 0 && (
        <PaginationControl
          page={page}
          totalPages={totalPages}
          onPrev={onPrev}
          onNext={onNext}
          totalItems={visibleUsers.length}
          perPage={PER_PAGE}
        />
      )}
    </div>
  );
}
