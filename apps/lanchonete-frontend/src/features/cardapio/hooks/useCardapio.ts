import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { extrairMensagemErro } from '../../../api/http'
import { useToast } from '../../../shared/feedback/useToast'
import type { Categoria, ConfiguracaoLoja, Produto } from '../../../types/catalogo'
import { useCarrinho } from '../../carrinho/useCarrinho'
import { listarCategorias, listarProdutos, obterConfiguracaoLoja } from '../catalogoService'

function selecionarDestaques(produtos: Produto[], categorias: Categoria[]): Produto[] {
  if (produtos.length <= 4) return produtos

  const idsPrioritarios = new Set(
    categorias
      .filter((c) => /hamb|burger|lanche|combo|artesanal/i.test(c.nome))
      .map((c) => c.id),
  )

  const prioritarios = produtos.filter((p) => idsPrioritarios.has(p.categoriaId))
  const outros = produtos.filter((p) => !idsPrioritarios.has(p.categoriaId))
  return [...prioritarios, ...outros].slice(0, 4)
}

export function useCardapio() {
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [configLoja, setConfigLoja] = useState<ConfiguracaoLoja | null>(null)
  const [categoriaSelecionada, setCategoriaSelecionada] = useState<number | null>(null)
  const [busca, setBusca] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [fotosComErro, setFotosComErro] = useState<Record<number, boolean>>({})

  const { itens, adicionar } = useCarrinho()
  const { notificar } = useToast()
  const location = useLocation()

  useEffect(() => {
    let ativo = true
    Promise.all([listarCategorias(), listarProdutos(true), obterConfiguracaoLoja()])
      .then(([cats, prods, cfg]) => {
        if (!ativo) return
        setCategorias(cats)
        setProdutos(prods)
        setConfigLoja(cfg)
      })
      .catch((err) => {
        if (!ativo) return
        setErro(extrairMensagemErro(err, 'Não foi possível carregar o cardápio.'))
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [])

  useEffect(() => {
    if (!location.hash) return
    const idAlvo = location.hash.replace('#', '')
    document.getElementById(idAlvo)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [location.hash])

  const termo = busca.trim().toLowerCase()
  const produtosFiltrados = produtos.filter((produto) => {
    const bateCategoria =
      categoriaSelecionada === null || produto.categoriaId === categoriaSelecionada
    const bateBusca =
      !termo ||
      produto.nome.toLowerCase().includes(termo) ||
      (produto.descricao ?? '').toLowerCase().includes(termo)
    return bateCategoria && bateBusca
  })

  const destaques = selecionarDestaques(produtos, categorias)
  const categoriaCombos = categorias.find((c) => /combo|oferta/i.test(c.nome)) ?? null
  const quantidadesNoCarrinho = new Map<number, number>(
    itens.map((item) => [item.produto.id, item.quantidade]),
  )

  function adicionarRapido(produto: Produto) {
    adicionar(produto, 1)
    notificar(`${produto.nome} adicionado ao carrinho`)
  }

  function registrarErroFoto(produtoId: number) {
    setFotosComErro((atual) => ({ ...atual, [produtoId]: true }))
  }

  function rolarParaCardapio(idCategoria?: number | null) {
    if (idCategoria !== undefined) {
      setCategoriaSelecionada(idCategoria)
    }
    document.getElementById('cardapio')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function limparFiltros() {
    setCategoriaSelecionada(null)
    setBusca('')
  }

  return {
    categorias,
    produtos,
    produtosFiltrados,
    destaques,
    categoriaCombos,
    configLoja,
    categoriaSelecionada,
    setCategoriaSelecionada,
    busca,
    setBusca,
    carregando,
    erro,
    fotosComErro,
    quantidadesNoCarrinho,
    adicionarRapido,
    registrarErroFoto,
    rolarParaCardapio,
    limparFiltros,
  }
}
