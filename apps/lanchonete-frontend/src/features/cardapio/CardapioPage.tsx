import { AlertMessage } from '../../shared/feedback/AlertMessage'
import { CardapioGridSection } from './components/CardapioGridSection'
import { CombosBanner } from './components/CombosBanner'
import { DestaquesSection } from './components/DestaquesSection'
import { HeroVitrine } from './components/HeroVitrine'
import { useCardapio } from './hooks/useCardapio'

export default function CardapioPage() {
  const {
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
  } = useCardapio()

  return (
    <div className="overflow-x-hidden">
      <HeroVitrine configLoja={configLoja} onExplorarCardapio={() => rolarParaCardapio()} />

      <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
        {configLoja && !configLoja.lojaAberta && (
          <AlertMessage
            tipo="info"
            mensagem="Estamos fechados para novos pedidos online neste momento, mas você já pode explorar nossas ofertas e cardápio."
          />
        )}
        {erro && (
          <div className="mt-3">
            <AlertMessage tipo="erro" mensagem={erro} />
          </div>
        )}
      </div>

      <DestaquesSection
        destaques={destaques}
        carregando={carregando}
        fotosComErro={fotosComErro}
        quantidadesNoCarrinho={quantidadesNoCarrinho}
        onAdicionar={adicionarRapido}
        onErroFoto={registrarErroFoto}
      />

      <CombosBanner
        configLoja={configLoja}
        categoriaCombos={categoriaCombos}
        onVerCombos={(idCategoria) => rolarParaCardapio(idCategoria)}
      />

      <CardapioGridSection
        categorias={categorias}
        produtos={produtos}
        produtosFiltrados={produtosFiltrados}
        categoriaSelecionada={categoriaSelecionada}
        busca={busca}
        carregando={carregando}
        fotosComErro={fotosComErro}
        quantidadesNoCarrinho={quantidadesNoCarrinho}
        onSelecionarCategoria={setCategoriaSelecionada}
        onChangeBusca={setBusca}
        onAdicionar={adicionarRapido}
        onErroFoto={registrarErroFoto}
        onLimparFiltros={limparFiltros}
      />
    </div>
  )
}
