import { useEffect, useRef, useState } from 'react'
import { extrairMensagemErro } from '../../../api/http'
import { conectarSseAutenticado, type StatusConexaoSse } from '../../../api/sse'
import { useToast } from '../../../shared/feedback/useToast'
import {
  isPedidoEmAndamento,
  lerAlertaSilenciado,
  mesclarPedidoNaLista,
  salvarAlertaSilenciado,
  tocarAlertaSonoro,
} from '../../../shared/operacional'
import { extrairDigitosTelefone } from '../../../shared/telefone'
import type { Pedido } from '../../../types/pedido'
import {
  cancelarPedidoInterno,
  listarPedidos,
} from '../../pedidos/pedidoOperacionalService'

export type AbaBalcao =
  | 'EM_ANDAMENTO'
  | 'TRIAGEM'
  | 'COZINHA'
  | 'EXPEDICAO'
  | 'FINANCEIRO'
  | 'HISTORICO'

function isTriagem(pedido: Pedido): boolean {
  return pedido.status === 'NOVO_PEDIDO' || pedido.status === 'AGUARDANDO_CONFIRMACAO'
}

function isNaCozinha(pedido: Pedido): boolean {
  return pedido.status === 'CONFIRMADO' || pedido.status === 'EM_PREPARO'
}

function isExpedicao(pedido: Pedido): boolean {
  return (
    pedido.status === 'CONCLUIDO' ||
    pedido.status === 'SAIU_PARA_ENTREGA' ||
    pedido.status === 'AGUARDANDO_RETIRADA'
  )
}

function isFinanceiroPendente(pedido: Pedido): boolean {
  return (
    pedido.status !== 'CANCELADO' &&
    (pedido.pagamento.status === 'PENDENTE' || pedido.pagamento.status === 'FIADO')
  )
}

function correspondeAba(pedido: Pedido, aba: AbaBalcao): boolean {
  switch (aba) {
    case 'EM_ANDAMENTO':
      return isPedidoEmAndamento(pedido.status)
    case 'TRIAGEM':
      return isTriagem(pedido)
    case 'COZINHA':
      return isNaCozinha(pedido)
    case 'EXPEDICAO':
      return isExpedicao(pedido)
    case 'FINANCEIRO':
      return isFinanceiroPendente(pedido)
    case 'HISTORICO':
      return !isPedidoEmAndamento(pedido.status)
  }
}

function correspondeBusca(pedido: Pedido, termoBruto: string): boolean {
  const termo = termoBruto.trim().toLowerCase()
  if (!termo) return true

  if (`#${pedido.id}`.includes(termo) || String(pedido.id) === termo) return true
  if (pedido.cliente.nome.toLowerCase().includes(termo)) return true

  const digitosBusca = extrairDigitosTelefone(termo)
  return Boolean(digitosBusca && pedido.cliente.telefone.includes(digitosBusca))
}

export function usePainelBalcao() {
  const { notificar } = useToast()

  const [pedidos, setPedidos] = useState<Pedido[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [statusSse, setStatusSse] = useState<StatusConexaoSse>('conectando')
  const [chaveRecarga, setChaveRecarga] = useState(0)

  const [abaAtiva, setAbaAtiva] = useState<AbaBalcao>('EM_ANDAMENTO')
  const [busca, setBusca] = useState('')
  const [somSilenciado, setSomSilenciado] = useState<boolean>(() => lerAlertaSilenciado())
  const somSilenciadoRef = useRef<boolean>(somSilenciado)

  const [processandoId, setProcessandoId] = useState<number | null>(null)
  const [pedidoDetalhes, setPedidoDetalhes] = useState<Pedido | null>(null)
  const [pedidoParaCancelar, setPedidoParaCancelar] = useState<Pedido | null>(null)
  const [erroCancelamento, setErroCancelamento] = useState<string | null>(null)
  const [cancelando, setCancelando] = useState(false)

  useEffect(() => {
    let ativo = true
    listarPedidos({ size: 100, sort: 'dataCriacao,desc' })
      .then((pagina) => {
        if (!ativo) return
        setPedidos(pagina.content)
        setErro(null)
      })
      .catch((err) => {
        if (!ativo) return
        setErro(extrairMensagemErro(err, 'Não foi possível carregar os pedidos do balcão.'))
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [chaveRecarga])

  useEffect(() => {
    const desconectar = conectarSseAutenticado({
      caminho: '/eventos/balcao',
      onStatusChange: (novo) => setStatusSse(novo),
      onPedidoAtualizado: (evento) => {
        setPedidos((atual) => mesclarPedidoNaLista(atual, evento.pedido))
        setPedidoDetalhes((aberto) => (aberto?.id === evento.pedido.id ? evento.pedido : aberto))

        if (evento.acao === 'CRIADO' && evento.origem === 'ONLINE') {
          if (!somSilenciadoRef.current) tocarAlertaSonoro('balcao')
          notificar(`Novo pedido online #${evento.pedidoId} recebido`)
        } else if (evento.acao === 'CONCLUIDO') {
          if (!somSilenciadoRef.current) tocarAlertaSonoro('balcao')
          notificar(`Pedido #${evento.pedidoId} pronto na cozinha`)
        }
      },
    })

    return () => {
      desconectar()
    }
  }, [notificar])

  function alternarSom() {
    const proximo = !somSilenciado
    somSilenciadoRef.current = proximo
    setSomSilenciado(proximo)
    salvarAlertaSilenciado(proximo)
    if (!proximo) tocarAlertaSonoro('balcao')
  }

  function recarregarManual() {
    setCarregando(true)
    setChaveRecarga((atual) => atual + 1)
  }

  async function executarAcaoCard(
    pedidoId: number,
    acao: () => Promise<Pedido>,
    mensagemSucesso: string,
  ) {
    setProcessandoId(pedidoId)
    try {
      const atualizado = await acao()
      setPedidos((atual) => mesclarPedidoNaLista(atual, atualizado))
      setPedidoDetalhes((aberto) => (aberto?.id === atualizado.id ? atualizado : aberto))
      notificar(mensagemSucesso)
    } catch (err) {
      notificar(extrairMensagemErro(err, 'Não foi possível concluir a operação.'), 'erro')
      recarregarManual()
    } finally {
      setProcessandoId(null)
    }
  }

  async function confirmarCancelamento(motivo: string) {
    if (!pedidoParaCancelar) return
    setCancelando(true)
    setErroCancelamento(null)
    try {
      const atualizado = await cancelarPedidoInterno(pedidoParaCancelar.id, motivo)
      setPedidos((atual) => mesclarPedidoNaLista(atual, atualizado))
      setPedidoDetalhes((aberto) => (aberto?.id === atualizado.id ? atualizado : aberto))
      setPedidoParaCancelar(null)
      notificar(`Pedido #${atualizado.id} cancelado`)
    } catch (err) {
      setErroCancelamento(extrairMensagemErro(err, 'Não foi possível cancelar o pedido.'))
      recarregarManual()
    } finally {
      setCancelando(false)
    }
  }

  const contadores = {
    emAndamento: pedidos.filter((p) => isPedidoEmAndamento(p.status)).length,
    triagem: pedidos.filter(isTriagem).length,
    cozinha: pedidos.filter(isNaCozinha).length,
    expedicao: pedidos.filter(isExpedicao).length,
    financeiro: pedidos.filter(isFinanceiroPendente).length,
    historico: pedidos.filter((p) => !isPedidoEmAndamento(p.status)).length,
  }

  const pedidosVisiveis = pedidos.filter(
    (pedido) => correspondeAba(pedido, abaAtiva) && correspondeBusca(pedido, busca),
  )

  return {
    pedidos,
    pedidosVisiveis,
    contadores,
    carregando,
    erro,
    statusSse,
    abaAtiva,
    setAbaAtiva,
    busca,
    setBusca,
    somSilenciado,
    alternarSom,
    recarregarManual,
    processandoId,
    executarAcaoCard,
    pedidoDetalhes,
    setPedidoDetalhes,
    pedidoParaCancelar,
    abrirCancelamento: (pedido: Pedido) => {
      setErroCancelamento(null)
      setPedidoParaCancelar(pedido)
    },
    fecharCancelamento: () => setPedidoParaCancelar(null),
    erroCancelamento,
    cancelando,
    confirmarCancelamento,
  }
}
