export type OrigemPedido = 'ONLINE' | 'PRESENCIAL'
export type FormaConsumo = 'ENTREGA' | 'RETIRADA' | 'LOCAL'
export type FormaPagamento = 'PIX' | 'CARTAO' | 'DINHEIRO'
export type StatusPagamento = 'PENDENTE' | 'PAGO' | 'FIADO' | 'CANCELADO'

export type StatusPedido =
  | 'NOVO_PEDIDO'
  | 'AGUARDANDO_CONFIRMACAO'
  | 'CONFIRMADO'
  | 'EM_PREPARO'
  | 'CONCLUIDO'
  | 'SAIU_PARA_ENTREGA'
  | 'ENTREGUE'
  | 'AGUARDANDO_RETIRADA'
  | 'RETIRADO'
  | 'SERVIDO'
  | 'CANCELADO'

export interface ClienteResumo {
  id: number
  nome: string
  telefone: string
}

export interface UsuarioResumo {
  id: number
  nome: string
}

export interface ItemPedido {
  id: number
  produtoId: number
  produtoNome: string
  quantidade: number
  precoUnitario: number
  observacao?: string | null
}

export interface PagamentoPedido {
  id: number
  formaPagamento: FormaPagamento
  status: StatusPagamento
  valor: number
  trocoPara?: number | null
  dataConfirmacao?: string | null
  usuarioResponsavel?: UsuarioResumo | null
}

export interface Pedido {
  id: number
  origem: OrigemPedido
  formaConsumo: FormaConsumo
  mesaNumero?: number | null
  enderecoRua?: string | null
  enderecoNumero?: string | null
  enderecoBairro?: string | null
  enderecoComplemento?: string | null
  pontoReferencia?: string | null
  taxaEntrega: number
  subtotal: number
  desconto: number
  total: number
  status: StatusPedido
  dataCriacao: string
  horaChegadaCozinha?: string | null
  motivoCancelamento?: string | null
  dataCancelamento?: string | null
  versao: number
  cupomCodigo?: string | null
  cliente: ClienteResumo
  itens: ItemPedido[]
  pagamento: PagamentoPedido
  usuarioAtendente?: UsuarioResumo | null
  usuarioBalcao?: UsuarioResumo | null
  usuarioCancelamento?: UsuarioResumo | null
}

export interface CriarPedidoPayload {
  origem: OrigemPedido
  formaConsumo: FormaConsumo
  cliente: {
    nome: string
    telefone?: string
  }
  itens: Array<{
    produtoId: number
    quantidade: number
    observacao?: string
  }>
  cupomCodigo?: string
  formaPagamento: FormaPagamento
  trocoPara?: number
  mesaNumero?: number
  endereco?: {
    rua: string
    numero: string
    bairro: string
    complemento?: string
    pontoReferencia?: string
  }
}

export type AcaoEventoPedido =
  | 'CRIADO'
  | 'ASSUMIDO'
  | 'CONFIRMADO'
  | 'ENCAMINHADO_COZINHA'
  | 'EM_PREPARO'
  | 'CONCLUIDO'
  | 'STATUS_AVANCADO'
  | 'CANCELADO'
  | 'PAGAMENTO_ATUALIZADO'

export interface EventoPedidoSse {
  acao: AcaoEventoPedido
  pedidoId: number
  status: StatusPedido
  statusPagamento?: StatusPagamento | null
  origem: OrigemPedido
  horaChegadaCozinha?: string | null
  pedido: Pedido
  timestamp: string
}

export interface MetadadosPagina {
  size: number
  number: number
  totalElements: number
  totalPages: number
}

export interface PaginaPedidos {
  content: Pedido[]
  page: MetadadosPagina
}

export interface FiltroListarPedidos {
  status?: StatusPedido
  statusPagamento?: StatusPagamento
  formaConsumo?: FormaConsumo
  origem?: OrigemPedido
  clienteTelefone?: string
  dataInicio?: string
  dataFim?: string
  apenasMeus?: boolean
  page?: number
  size?: number
  sort?: string
}
