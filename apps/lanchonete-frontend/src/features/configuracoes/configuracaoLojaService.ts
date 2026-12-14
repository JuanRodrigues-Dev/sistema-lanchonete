import { http } from '../../api/http'
import type { ConfiguracaoLoja, ConfiguracaoLojaRequest } from '../../types/catalogo'

export async function atualizarConfiguracaoLoja(
  payload: ConfiguracaoLojaRequest,
): Promise<ConfiguracaoLoja> {
  const { data } = await http.put<ConfiguracaoLoja>('/configuracoes', payload)
  return data
}
