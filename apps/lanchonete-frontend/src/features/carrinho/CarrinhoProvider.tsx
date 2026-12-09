import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import type { ItemCarrinho, Produto } from '../../types/catalogo'
import { useToast } from '../../shared/feedback/useToast'
import { CarrinhoContext } from './carrinhoContext'
import {
  adicionarItemLista,
  atualizarObservacaoLista,
  aumentarItemLista,
  calcularQuantidadeTotal,
  calcularSubtotal,
  diminuirItemLista,
  removerItemLista,
} from './carrinhoUtils'
import { validarCupom } from './cupomService'

const STORAGE_KEY = 'lanchonete:carrinho'

function carregarItensIniciais(): ItemCarrinho[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as ItemCarrinho[]
    if (!Array.isArray(parsed)) return []
    return parsed.map((item) => ({
      ...item,
      observacao: typeof item.observacao === 'string' ? item.observacao : '',
    }))
  } catch {
    return []
  }
}

export function CarrinhoProvider({ children }: { children: ReactNode }) {
  const [itens, setItens] = useState<ItemCarrinho[]>(carregarItensIniciais)
  const [cupomCodigo, setCupomCodigo] = useState<string | null>(null)
  const [desconto, setDesconto] = useState<number>(0)
  const { notificar } = useToast()

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(itens))
    } catch {
      // Ignora falha de armazenamento
    }
  }, [itens])

  const subtotal = useMemo(() => calcularSubtotal(itens), [itens])
  const quantidadeTotal = useMemo(() => calcularQuantidadeTotal(itens), [itens])

  // Revalida o cupom automaticamente sempre que o subtotal mudar
  useEffect(() => {
    if (!cupomCodigo || subtotal <= 0) {
      return
    }

    let ativo = true
    validarCupom(cupomCodigo, subtotal)
      .then((res) => {
        if (!ativo) return
        setDesconto(Number(res.desconto))
      })
      .catch(() => {
        if (!ativo) return
        setCupomCodigo(null)
        setDesconto(0)
        notificar('O cupom foi removido pois o carrinho não atende mais às condições.', 'info')
      })

    return () => {
      ativo = false
    }
  }, [cupomCodigo, subtotal, notificar])

  const atualizarItensComLimpezaCupom = useCallback(
    (transformador: (atual: ItemCarrinho[]) => ItemCarrinho[]) => {
      setItens((atual) => {
        const proximo = transformador(atual)
        if (proximo.length === 0) {
          setCupomCodigo(null)
          setDesconto(0)
        }
        return proximo
      })
    },
    [],
  )

  const adicionar = useCallback((produto: Produto, quantidade = 1, observacao = '') => {
    setItens((atual) => adicionarItemLista(atual, produto, quantidade, observacao))
  }, [])

  const aumentar = useCallback((produtoId: number) => {
    setItens((atual) => aumentarItemLista(atual, produtoId))
  }, [])

  const diminuir = useCallback(
    (produtoId: number) => {
      atualizarItensComLimpezaCupom((atual) => diminuirItemLista(atual, produtoId))
    },
    [atualizarItensComLimpezaCupom],
  )

  const atualizarObservacao = useCallback((produtoId: number, observacao: string) => {
    setItens((atual) => atualizarObservacaoLista(atual, produtoId, observacao))
  }, [])

  const remover = useCallback(
    (produtoId: number) => {
      atualizarItensComLimpezaCupom((atual) => removerItemLista(atual, produtoId))
    },
    [atualizarItensComLimpezaCupom],
  )

  const aplicarCupom = useCallback((codigo: string, valorDesconto: number) => {
    setCupomCodigo(codigo.trim().toUpperCase())
    setDesconto(Number(valorDesconto))
  }, [])

  const removerCupom = useCallback(() => {
    setCupomCodigo(null)
    setDesconto(0)
  }, [])

  const limpar = useCallback(() => {
    setItens([])
    setCupomCodigo(null)
    setDesconto(0)
  }, [])

  const descontoEfetivo = itens.length === 0 || !cupomCodigo ? 0 : Math.min(desconto, subtotal)
  const total = Math.max(0, Math.round((subtotal - descontoEfetivo) * 100) / 100)

  return (
    <CarrinhoContext.Provider
      value={{
        itens,
        quantidadeTotal,
        subtotal,
        cupomCodigo,
        desconto: descontoEfetivo,
        total,
        adicionar,
        aumentar,
        diminuir,
        atualizarObservacao,
        remover,
        aplicarCupom,
        removerCupom,
        limpar,
      }}
    >
      {children}
    </CarrinhoContext.Provider>
  )
}
