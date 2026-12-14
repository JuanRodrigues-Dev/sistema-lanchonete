import { Link } from 'react-router-dom'
import { CheckCircle2, ClipboardList, Send, X } from 'lucide-react'
import { formatarMoeda } from '../../shared/formatacao'
import { AlertMessage } from '../../shared/feedback/AlertMessage'
import { PdvCatalogoGrid } from './components/PdvCatalogoGrid'
import { PdvComandaForm } from './components/PdvComandaForm'
import { usePdvPresencial } from './hooks/usePdvPresencial'

export default function NovoPedidoPresencialPage() {
  const pdv = usePdvPresencial()

  return (
    <div className="space-y-5">
      {pdv.ultimoPedidoCriado && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-alface-600/30 bg-alface-100 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-alface-700" aria-hidden="true" />
            <div className="text-xs text-ink-900">
              <strong className="text-sm font-extrabold tabular-nums">
                Pedido #{pdv.ultimoPedidoCriado.id} registrado (
                {formatarMoeda(pdv.ultimoPedidoCriado.total)})
              </strong>
              <span className="block text-ink-700">
                {pdv.ultimoPedidoCriado.horaChegadaCozinha
                  ? 'Já encaminhado para a fila da cozinha em tempo real.'
                  : 'Ainda não encaminhado para a cozinha.'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!pdv.ultimoPedidoCriado.horaChegadaCozinha && (
              <button
                type="button"
                disabled={pdv.encaminhandoUltimo}
                onClick={() => void pdv.encaminharUltimoPedido()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-brasa-500 px-3.5 py-2 text-xs font-bold whitespace-nowrap text-white shadow-xs transition active:scale-[0.98] hover:bg-brasa-600 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                {pdv.encaminhandoUltimo ? 'Enviando...' : 'Encaminhar p/ cozinha agora'}
              </button>
            )}
            <Link
              to="/atendente/meus-pedidos"
              className="inline-flex items-center gap-1.5 rounded-xl border border-alface-700/25 bg-surface-card px-3.5 py-2 text-xs font-bold whitespace-nowrap text-ink-800 transition hover:border-brand-600 hover:text-brand-600"
            >
              <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
              Meus pedidos
            </Link>
            <button
              type="button"
              onClick={pdv.fecharBannerUltimo}
              aria-label="Fechar aviso"
              className="cursor-pointer rounded-lg p-1.5 text-ink-600 hover:bg-white/50"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {pdv.erroCatalogo && <AlertMessage tipo="erro" mensagem={pdv.erroCatalogo} />}

      <div className="grid items-start gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <PdvCatalogoGrid
            categorias={pdv.categorias}
            produtos={pdv.produtosFiltrados}
            quantidadePorProduto={pdv.quantidadePorProduto}
            categoriaAtiva={pdv.categoriaAtiva}
            busca={pdv.busca}
            carregando={pdv.carregandoCatalogo}
            onSelectCategoria={pdv.setCategoriaAtiva}
            onChangeBusca={pdv.setBusca}
            onAdicionarProduto={pdv.adicionarProduto}
          />
        </div>

        <aside className="xl:sticky xl:top-6 xl:col-span-5">
          <PdvComandaForm
            itens={pdv.itens}
            qtdTotalItens={pdv.qtdTotalItens}
            subtotal={pdv.subtotal}
            taxaEntrega={pdv.taxaEntrega}
            descontoEfetivo={pdv.descontoEfetivo}
            totalEstimado={pdv.totalEstimado}
            formaConsumo={pdv.formaConsumo}
            mesaNumero={pdv.mesaNumero}
            nomeCliente={pdv.nomeCliente}
            telefoneCliente={pdv.telefoneCliente}
            rua={pdv.rua}
            numero={pdv.numero}
            bairro={pdv.bairro}
            complemento={pdv.complemento}
            pontoReferencia={pdv.pontoReferencia}
            formaPagamento={pdv.formaPagamento}
            precisaTroco={pdv.precisaTroco}
            trocoPara={pdv.trocoPara}
            cupomInput={pdv.cupomInput}
            cupomCodigo={pdv.cupomCodigo}
            validandoCupom={pdv.validandoCupom}
            encaminharImediatamente={pdv.encaminharImediatamente}
            enviando={pdv.enviando}
            erroFormulario={pdv.erroFormulario}
            onAumentar={pdv.aumentarItem}
            onDiminuir={pdv.diminuirItem}
            onRemover={pdv.removerItem}
            onObservacao={pdv.atualizarObservacao}
            onLimpar={pdv.limparComanda}
            onSelectConsumo={pdv.selecionarConsumo}
            onChangeMesa={pdv.setMesaNumero}
            onChangeNome={pdv.setNomeCliente}
            onChangeTelefone={pdv.setTelefoneCliente}
            onChangeRua={pdv.setRua}
            onChangeNumero={pdv.setNumero}
            onChangeBairro={pdv.setBairro}
            onChangeComplemento={pdv.setComplemento}
            onChangePontoReferencia={pdv.setPontoReferencia}
            onSelectPagamento={pdv.selecionarPagamento}
            onChangePrecisaTroco={pdv.setPrecisaTroco}
            onChangeTrocoPara={pdv.setTrocoPara}
            onChangeCupomInput={pdv.setCupomInput}
            onAplicarCupom={pdv.aplicarCupom}
            onRemoverCupom={pdv.removerCupom}
            onChangeEncaminhar={pdv.setEncaminharImediatamente}
            onSubmit={pdv.registrarPedido}
          />
        </aside>
      </div>
    </div>
  )
}
