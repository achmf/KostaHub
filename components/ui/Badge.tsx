type Variant = 'indigo' | 'success' | 'warning' | 'error' | 'neutral' | 'gray'
             | 'teal' | 'blue' | 'amber' | 'rose' | 'pink' | 'cyan' | 'emerald'
type Shape   = 'pill' | 'tag' | 'rounded'

interface BadgeProps {
  variant?: Variant
  shape?: Shape
  size?: 'sm' | 'md'
  icon?: React.ReactNode
  className?: string
  children: React.ReactNode
}

// Warna mengikuti palet aplikasi (lihat Badge di KostaUI)
const VARIANT_CLASSES: Record<Variant, string> = {
  indigo:  'bg-[rgba(63,91,58,0.15)]  text-[#2C4029]',
  success: 'bg-[rgba(63,122,78,0.15)] text-[#285133]',
  warning: 'bg-[rgba(217,162,60,0.2)] text-[#5E4211]',
  error:   'bg-[rgba(181,68,59,0.15)] text-[#7A2C26]',
  neutral: 'bg-[rgba(13,20,15,0.06)]  text-[#0D140F]',
  gray:    'bg-[rgba(13,20,15,0.06)]  text-[#0D140F]',
  teal:    'bg-[rgba(63,91,58,0.15)]  text-[#2C4029]',
  blue:    'bg-[rgba(199,135,62,0.2)] text-[#634017]',
  amber:   'bg-[rgba(217,162,60,0.2)] text-[#5E4211]',
  rose:    'bg-[rgba(181,68,59,0.15)] text-[#7A2C26]',
  pink:    'bg-[rgba(199,135,62,0.2)] text-[#634017]',
  cyan:    'bg-[rgba(27,42,31,0.12)]  text-[#1B2A1F]',
  emerald: 'bg-[rgba(63,122,78,0.15)] text-[#285133]',
}

const SHAPE_CLASSES: Record<Shape, string> = {
  pill:    'rounded-full',
  tag:     'rounded-[4px]',
  rounded: 'rounded-[4px]',
}

const SIZE_CLASSES = {
  sm: 'px-2   py-0.5 text-[12px] gap-1',
  md: 'px-3   py-1   text-xs     gap-1.5',
}

export function Badge({ variant = 'gray', shape = 'pill', size = 'md', icon, className = '', children }: BadgeProps) {
  return (
    <span className={`inline-flex items-center font-semibold ${VARIANT_CLASSES[variant]} ${SHAPE_CLASSES[shape]} ${SIZE_CLASSES[size]} ${className}`}>
      {icon && <span className="shrink-0">{icon}</span>}
      {children}
    </span>
  )
}

// Domain value → badge variant maps
export const STATUS_BADGE_VARIANT: Record<string, Variant> = {
  AKTIF:      'success',
  MATI:       'error',
  TERJUAL:    'blue',
  HAMIL:      'pink',
  TIDAK_HAMIL:'neutral',
  BARU_LAHIR: 'warning',
}

export const KATEGORI_BADGE_VARIANT: Record<string, Variant> = {
  INDUKAN:      'teal',
  PEJANTAN:     'cyan',
  ANAKAN:       'amber',
  DARA:         'pink',
  JANTAN_MUDA:  'emerald',
}
