'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, ChevronRight } from 'lucide-react'
import Link from 'next/link'
import type { SilsilahNode } from '@/lib/silsilah'
import { palette } from '@/components/KostaUI'
import { formatTanggalWIB } from '@/lib/tanggal'

type NodeProps = {
  node: SilsilahNode
  side?: 'bapak' | 'induk' | 'root'
  depth?: number
}

function SilsilahNodeCard({ node, side = 'root', depth = 0 }: NodeProps) {
  const [isBapakOpen, setIsBapakOpen] = useState(depth < 1)
  const [isIndukOpen, setIsIndukOpen] = useState(depth < 1)

  const hasBapak = !!node.bapak
  const hasInduk = !!node.induk
  const hasParents = hasBapak || hasInduk

  const teksAksen = side === 'induk' ? palette.ochreText : undefined
  const accentColor = side === 'bapak' ? palette.moss : side === 'induk' ? palette.ochre : palette.forest
  const accentBg = side === 'bapak' ? 'rgba(63,91,58,0.08)' : side === 'induk' ? 'rgba(199,135,62,0.08)' : 'rgba(27,42,31,0.08)'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}>
      {/* Node card (lebih ramping di HP agar bapak + induk muat berdampingan) */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: depth * 0.05 }}
        className={`px-3 py-2 min-w-[112px] max-w-[140px] sm:px-4 sm:py-2.5 sm:min-w-[140px] sm:max-w-[180px] ${depth !== 0 ? 'group hover:-translate-y-0.5 transition-transform cursor-pointer' : ''}`}
        style={{
          background: depth === 0 ? palette.forest : '#fff',
          border: `1.5px solid ${depth === 0 ? 'transparent' : accentColor}`,
          borderRadius: 14,
          position: 'relative',
          boxShadow: depth === 0 ? '0 4px 20px rgba(27,42,31,0.25)' : '0 1px 6px rgba(13,20,15,0.07)',
        }}
      >
        {depth !== 0 && (
          <Link 
            href={`/hewan/${node.id}`} 
            className="absolute inset-0 z-10" 
            style={{ borderRadius: 14 }}
            aria-label={`Lihat profil ${node.nama || node.tag}`}
          />
        )}

        {/* Gender icon + side indicator */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4, position: 'relative', zIndex: 20 }}>
          <span style={{
            fontFamily: "'JetBrains Mono',monospace",
            fontSize: 11,
            letterSpacing: '0.08em',
            color: depth === 0 ? 'rgba(242,237,224,0.65)' : teksAksen ?? accentColor,
            textTransform: 'uppercase',
          }}>
            {node.kelamin === 'JANTAN' ? '♂ Jantan' : side === 'root' ? '♀ Betina' : '♀ Induk'}
          </span>
          {hasParents && (
            <button
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                setIsBapakOpen((v) => !v)
                setIsIndukOpen((v) => !v)
              }}
              style={{
                color: depth === 0 ? 'rgba(242,237,224,0.65)' : teksAksen ?? accentColor,
                lineHeight: 1,
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: '12px',
                margin: '-12px', // Increase hit area
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'background 0.2s',
              }}
              className={depth === 0 ? "hover:bg-white/10" : "hover:bg-black/5"}
              title={(isBapakOpen || isIndukOpen) ? "Tutup Silsilah" : "Buka Silsilah"}
            >
              {(isBapakOpen || isIndukOpen) ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
            </button>
          )}
        </div>

        {/* Tag */}
        <div style={{
          fontFamily: "'JetBrains Mono',monospace",
          fontSize: 11,
          letterSpacing: '0.08em',
          color: depth === 0 ? 'rgba(242,237,224,0.75)' : 'rgba(13,20,15,0.65)',
          marginBottom: 3,
          overflowWrap: 'anywhere',
          position: 'relative', 
          zIndex: 5
        }}>
          {node.tag}
        </div>

        {/* Name */}
        <div 
          className={depth !== 0 ? "transition-colors group-hover:text-black" : ""}
          style={{
            fontFamily: "'Fraunces',serif",
            fontSize: 15,
            letterSpacing: '-0.01em',
            lineHeight: 1.15,
            color: depth === 0 ? palette.cream : palette.ink,
            position: 'relative', 
            zIndex: 5
          }}
        >
          {node.nama || '—'}
        </div>

        {/* Lahir */}
        <div style={{
          fontFamily: "'Inter',sans-serif",
          fontSize: 11,
          color: depth === 0 ? 'rgba(242,237,224,0.65)' : 'rgba(13,20,15,0.65)',
          marginTop: 4,
          position: 'relative', 
          zIndex: 5
        }}>
          {formatTanggalWIB(new Date(node.tanggalLahir))}
        </div>
      </motion.div>

      {/* Connector + children */}
      {hasParents && (
        <AnimatePresence>
          {(isBapakOpen || isIndukOpen) && (
            <motion.div
              key="children"
              initial={{ height: 0 }}
              animate={{ height: 'auto' }}
              exit={{ height: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              style={{ overflow: 'hidden', width: '100%', transformOrigin: 'top' }}
            >
              {/* opacity + filter dipisah dari height — FM v12 crash "frame.join" bila height:auto + opacity/filter digabung */}
              <motion.div
                initial={{ opacity: 0, filter: 'blur(4px)' }}
                animate={{ opacity: 1, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }}
                exit={{ opacity: 0, filter: 'blur(4px)' }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              >
              {/* Vertical line from card */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ width: 2, height: 24, background: palette.borderStrong }} />
              </div>

              {/* Horizontal connector + child nodes */}
              <div style={{ display: 'flex', width: '100%', position: 'relative', justifyContent: 'center' }}>
                {hasBapak && node.bapak && (
                  <div className="px-1 sm:px-3" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
                    {hasInduk && (
                      <div style={{ position: 'absolute', top: 0, right: 0, width: '50%', height: 2, background: palette.borderStrong }} />
                    )}
                    <div style={{ width: 2, height: 24, background: palette.moss }} />
                    <SilsilahNodeCard node={node.bapak} side="bapak" depth={depth + 1} />
                  </div>
                )}

                {hasInduk && node.induk && (
                  <div className="px-1 sm:px-3" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
                    {hasBapak && (
                      <div style={{ position: 'absolute', top: 0, left: 0, width: '50%', height: 2, background: palette.borderStrong }} />
                    )}
                    <div style={{ width: 2, height: 24, background: palette.ochre }} />
                    <SilsilahNodeCard node={node.induk} side="induk" depth={depth + 1} />
                  </div>
                )}
              </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  )
}

export function SilsilahTree({ tree }: { tree: SilsilahNode | null }) {
  if (!tree) {
    return (
      <div style={{
        textAlign: 'center',
        padding: '40px 0',
        fontFamily: "'Fraunces',serif",
        fontSize: 18,
        fontStyle: 'italic',
        color: palette.moss,
      }}>
        Silsilah belum tercatat.
        <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, fontStyle: 'normal', color: 'rgba(13,20,15,0.65)', marginTop: 8 }}>
          Edit data kambing untuk menautkan bapak dan induknya.
        </div>
      </div>
    )
  }

  const hasBapak = !!tree.bapak
  const hasInduk = !!tree.induk

  return (
    <div style={{ overflowX: 'auto', paddingBottom: 8 }}>
      {/* Legend */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 20, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ width: 12, height: 12, borderRadius: 3, background: palette.moss }} />
          <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.1em', color: 'rgba(13,20,15,0.65)' }}>JALUR JANTAN ♂</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ width: 12, height: 12, borderRadius: 3, background: palette.ochre }} />
          <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.1em', color: 'rgba(13,20,15,0.65)' }}>JALUR INDUK ♀</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ width: 12, height: 12, borderRadius: 3, background: palette.forest }} />
          <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.1em', color: 'rgba(13,20,15,0.65)' }}>HEWAN INI</span>
        </div>
        {!hasBapak && !hasInduk && (
          <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: 'rgba(13,20,15,0.65)', marginLeft: 'auto' }}>
            Bapak dan induk belum tercatat
          </span>
        )}
      </div>

      {/* Tree */}
      <div style={{ display: 'flex', justifyContent: 'center', minWidth: 'max-content', margin: '0 auto' }}>
        <SilsilahNodeCard node={tree} side="root" depth={0} />
      </div>
    </div>
  )
}
