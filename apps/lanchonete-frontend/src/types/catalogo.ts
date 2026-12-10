export type TipoDesconto = 'PERCENTUAL' | 'FIXO'
export type StatusCupom = 'ATIVO' | 'INATIVO'

export interface Categoria {
  id: number
  nome: string
}

export interface CategoriaRequest {
  nome: string
}

export interface Produto {
  id: number
  nome: string
  descricao?: string | null
  fotoUrl?: string | null
  preco: number
  disponivel: boolean
  categoriaId: number
  categoria?: Categoria
}

export interface ConfiguracaoLoja {
  lojaAberta: boolean
  taxaEntregaPadrao: number
  tempoEstimadoMinutos: number
  whatsappLoja?: string | null
  atualizadoEm?: string | null
}

export interface Cupom {
  id: number
  codigo: string
  tipoDesconto: TipoDesconto
  valorDesconto: number
  dataInicio: string
  dataValidade: string
  valorMinimoPedido: number
  status: StatusCupom
}

export interface ValidarCupomResponse {
  codigo: string
  desconto: number
  cupom: Cupom
}

export interface ItemCarrinho {
  produto: Produto
  quantidade: number
  observacao: string
}
