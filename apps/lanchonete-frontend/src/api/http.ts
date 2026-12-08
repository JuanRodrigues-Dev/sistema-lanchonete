import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import type { AuthTokenResponse, ProblemDetail } from '../types/auth'
import {
  clearSession,
  getAccessToken,
  getRefreshToken,
  saveSession,
} from './tokenStorage'

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

export const http = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'X-API-Version': '1',
  },
})

let refreshEmAndamento: Promise<string | null> | null = null
let sessionExpiredHandler: (() => void) | null = null

export function registrarHandlerSessaoExpirada(handler: (() => void) | null): void {
  sessionExpiredHandler = handler
}

export function extrairMensagemErro(erro: unknown, fallback = 'Ocorreu um erro inesperado.'): string {
  if (axios.isAxiosError<ProblemDetail>(erro)) {
    const data = erro.response?.data
    if (data?.campos) {
      const primeiraMensagem = Object.values(data.campos)[0]
      if (primeiraMensagem) return primeiraMensagem
    }
    if (data?.detail) return data.detail
    if (data?.title) return data.title
  }
  if (erro instanceof Error && erro.message) {
    return erro.message
  }
  return fallback
}

function isRotaDeAuthSemRefresh(url?: string): boolean {
  if (!url) return false
  return (
    url.includes('/auth/login') ||
    url.includes('/auth/refresh') ||
    url.includes('/auth/logout')
  )
}

export async function renovarAccessToken(): Promise<string | null> {
  if (refreshEmAndamento) {
    return refreshEmAndamento
  }

  const refreshToken = getRefreshToken()
  if (!refreshToken) {
    return null
  }

  refreshEmAndamento = axios
    .post<AuthTokenResponse>(
      `${API_BASE_URL}/auth/refresh`,
      { refreshToken },
      {
        headers: {
          'Content-Type': 'application/json',
          'X-API-Version': '1',
        },
      },
    )
    .then((response) => {
      saveSession(response.data)
      return response.data.token
    })
    .catch(() => {
      clearSession()
      sessionExpiredHandler?.()
      return null
    })
    .finally(() => {
      refreshEmAndamento = null
    })

  return refreshEmAndamento
}

http.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

http.interceptors.response.use(
  (response) => response,
  async (erro: AxiosError) => {
    const originalRequest = erro.config as RetryableRequestConfig | undefined
    const status = erro.response?.status

    if (
      status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      isRotaDeAuthSemRefresh(originalRequest.url)
    ) {
      return Promise.reject(erro)
    }

    originalRequest._retry = true
    const novoToken = await renovarAccessToken()

    if (!novoToken) {
      return Promise.reject(erro)
    }

    originalRequest.headers.Authorization = `Bearer ${novoToken}`
    return http(originalRequest)
  },
)
