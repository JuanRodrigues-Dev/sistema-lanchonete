type ClassValue = string | false | null | undefined

/**
 * Combina classes CSS ignorando valores falsy para manter o markup limpo.
 */
export function cn(...classes: ClassValue[]): string {
  return classes.filter(Boolean).join(' ')
}
