import { useContext } from 'react'
import { CarrinhoContext, type CarrinhoContextValue } from './carrinhoContext'

export function useCarrinho(): CarrinhoContextValue {
  const context = useContext(CarrinhoContext)
  if (!context) {
    throw new Error('useCarrinho deve ser utilizado dentro de CarrinhoProvider.')
  }
  return context
}
