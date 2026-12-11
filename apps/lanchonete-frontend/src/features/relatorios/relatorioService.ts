import { http } from '../../api/http'
import type { RelatorioVendas } from '../../types/relatorio'

export async function consultarRelatorioVendas(
  dataInicio?: string,
  dataFim?: string,
): Promise<RelatorioVendas> {
  const params: Record<string, string> = {}
  if (dataInicio) params.dataInicio = dataInicio
  if (dataFim) params.dataFim = dataFim

  const { data } = await http.get<RelatorioVendas>('/relatorios', { params })
  return data
}
