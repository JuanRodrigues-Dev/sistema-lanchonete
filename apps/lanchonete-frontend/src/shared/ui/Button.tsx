import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '../cn'

type VarianteBotao = 'primary' | 'cheddar' | 'success' | 'brasa' | 'secondary' | 'danger' | 'ghost'
type TamanhoBotao = 'sm' | 'md' | 'lg'

const VARIANTES: Record<VarianteBotao, string> = {
  primary: 'bg-brand-600 text-white shadow-xs hover:bg-brand-700',
  cheddar:
    'bg-gradient-to-r from-cheddar-500 to-cheddar-400 text-ink-900 shadow-md ring-2 ring-cheddar-400/50 hover:from-cheddar-400 hover:to-cheddar-500',
  success: 'bg-alface-600 text-white shadow-xs hover:bg-alface-700',
  brasa: 'bg-brasa-500 text-white shadow-xs hover:bg-brasa-600',
  secondary:
    'border border-surface-border bg-surface-card text-ink-700 hover:border-brand-600 hover:text-brand-600',
  danger:
    'border border-brand-600/25 bg-brand-50 text-brand-700 hover:bg-brand-600 hover:text-white',
  ghost: 'text-ink-600 hover:bg-surface-bg hover:text-ink-900',
}

const TAMANHOS: Record<TamanhoBotao, string> = {
  sm: 'px-3 py-1.5 text-xs gap-1.5',
  md: 'px-4 py-2 text-xs gap-1.5',
  lg: 'px-6 py-3 text-sm gap-2',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBotao
  tamanho?: TamanhoBotao
  pill?: boolean
  children: ReactNode
}

export function Button({
  variante = 'primary',
  tamanho = 'md',
  pill = false,
  className,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center font-extrabold whitespace-nowrap transition duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50',
        pill ? 'rounded-full' : 'rounded-xl',
        VARIANTES[variante],
        TAMANHOS[tamanho],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}
