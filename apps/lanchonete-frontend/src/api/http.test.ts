import axios, { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { http, registrarHandlerSessaoExpirada } from './http'
import { clearSession, getAccessToken, getRefreshToken, saveSession } from './tokenStorage'

function criarStorageMock() {
  const store = new Map<string, string>()
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
    clear: () => store.clear(),
  }
}

function criarErro401(config: InternalAxiosRequestConfig) {
  return new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, {
    status: 401,
    statusText: 'Unauthorized',
    headers: new AxiosHeaders(),
    config,
    data: { detail: 'Token expirado.' },
  })
}

describe('http client + Refresh Token Rotation (RTR)', () => {
  const originalAdapter = http.defaults.adapter

  beforeEach(() => {
    vi.stubGlobal('localStorage', criarStorageMock())
    clearSession()
    registrarHandlerSessaoExpirada(null)
  })

  afterEach(() => {
    http.defaults.adapter = originalAdapter
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('renova o token em 401, persiste novo par e repete a requisicao', async () => {
    saveSession({
      token: 'token-expirado',
      refreshToken: 'refresh-antigo',
      usuario: { id: 1, nome: 'Admin', login: 'admin.demo', papel: 'ADMIN', ativo: true },
    })

    const postSpy = vi.spyOn(axios, 'post').mockResolvedValueOnce({
      data: {
        token: 'token-novo',
        refreshToken: 'refresh-novo',
        usuario: { id: 1, nome: 'Admin', login: 'admin.demo', papel: 'ADMIN', ativo: true },
      },
    })

    let tentativas = 0
    http.defaults.adapter = async (config) => {
      tentativas++
      if (tentativas === 1) {
        expect(config.headers['X-API-Version']).toBe('1')
        expect(config.headers.Authorization).toBe('Bearer token-expirado')
        throw criarErro401(config)
      }
      expect(config.headers.Authorization).toBe('Bearer token-novo')
      return {
        data: { ok: true },
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
      }
    }

    const res = await http.get<{ ok: boolean }>('/auth/me')

    expect(res.data.ok).toBe(true)
    expect(postSpy).toHaveBeenCalledTimes(1)
    expect(getAccessToken()).toBe('token-novo')
    expect(getRefreshToken()).toBe('refresh-novo')
  })

  it('compartilha uma unica chamada de refresh entre requisicoes 401 simultaneas', async () => {
    saveSession({
      token: 'token-expirado',
      refreshToken: 'refresh-antigo',
      usuario: { id: 1, nome: 'Admin', login: 'admin.demo', papel: 'ADMIN', ativo: true },
    })

    const postSpy = vi.spyOn(axios, 'post').mockResolvedValueOnce({
      data: {
        token: 'token-renovado',
        refreshToken: 'refresh-renovado',
        usuario: { id: 1, nome: 'Admin', login: 'admin.demo', papel: 'ADMIN', ativo: true },
      },
    })

    http.defaults.adapter = async (config) => {
      if (config.headers.Authorization === 'Bearer token-expirado') {
        throw criarErro401(config)
      }
      return {
        data: { url: config.url },
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
      }
    }

    const [r1, r2] = await Promise.all([http.get('/pedidos'), http.get('/relatorios')])

    expect(r1.status).toBe(200)
    expect(r2.status).toBe(200)
    expect(postSpy).toHaveBeenCalledTimes(1)
  })

  it('limpa a sessao e aciona callback quando o refresh falha', async () => {
    saveSession({
      token: 'token-expirado',
      refreshToken: 'refresh-invalido',
      usuario: { id: 1, nome: 'Admin', login: 'admin.demo', papel: 'ADMIN', ativo: true },
    })

    const onExpired = vi.fn()
    registrarHandlerSessaoExpirada(onExpired)

    vi.spyOn(axios, 'post').mockRejectedValueOnce(new Error('Refresh revogado'))

    http.defaults.adapter = async (config) => {
      throw criarErro401(config)
    }

    await expect(http.get('/auth/me')).rejects.toThrow()
    expect(getAccessToken()).toBeNull()
    expect(getRefreshToken()).toBeNull()
    expect(onExpired).toHaveBeenCalledTimes(1)
  })

  it('nao tenta renovar token quando o 401 vem de /auth/login', async () => {
    const postSpy = vi.spyOn(axios, 'post')
    http.defaults.adapter = async (config) => {
      throw criarErro401(config)
    }

    await expect(http.post('/auth/login', { login: 'x', senha: 'y' })).rejects.toThrow()
    expect(postSpy).not.toHaveBeenCalled()
  })
})
