import { Children, cloneElement, isValidElement, useId } from 'react'

interface FormFieldProps {
  label: string
  required?: boolean
  hint?: string
  error?: string
  className?: string
  children: React.ReactNode
}

export function FormField({ label, required, hint, error, className = '', children }: FormFieldProps) {
  // Hubungkan label dengan kolomnya, yaitu elemen pertama di dalamnya
  const uid = useId()
  const isi = Children.toArray(children)
  const kolom = isi[0]
  const id = (isValidElement<{ id?: string }>(kolom) && kolom.props.id) || uid
  if (isValidElement<{ id?: string }>(kolom)) isi[0] = cloneElement(kolom, { id })

  return (
    <div className={className}>
      <label htmlFor={id} className="block text-[13px] font-medium text-[#0D140F] mb-1.5" style={{ fontFamily: "'Inter',sans-serif" }}>
        {label}
        {required && <span className="text-[#B5443B] ml-1">*</span>}
      </label>
      {isi}
      {hint && !error && <p className="mt-1.5 text-xs text-[rgba(13,20,15,0.65)]" style={{ fontFamily: "'Inter',sans-serif" }}>{hint}</p>}
      {error && <p className="mt-1.5 text-xs text-[#B5443B] font-medium" style={{ fontFamily: "'Inter',sans-serif" }}>{error}</p>}
    </div>
  )
}
