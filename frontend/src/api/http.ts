export interface ErroApi {
  status: number
  codigo: string
  mensagem: string
  detalhes: string[]
}

export class FalhaApi extends Error {
  readonly erro: ErroApi

  constructor(erro: ErroApi) {
    super(erro.mensagem)
    this.erro = erro
  }
}

const BASE = import.meta.env.VITE_API_URL ?? '/api/v1'

export type Parametros = Record<string, string | number | undefined | null>

function montarUrl(caminho: string, parametros?: Parametros): string {
  const busca = new URLSearchParams()
  Object.entries(parametros ?? {}).forEach(([chave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== '') busca.set(chave, String(valor))
  })
  const consulta = busca.toString()
  return `${BASE}${caminho}${consulta ? `?${consulta}` : ''}`
}

export async function requisitar<T>(metodo: string, caminho: string, opcoes: { corpo?: unknown; parametros?: Parametros } = {}): Promise<T> {
  let resposta: Response
  try {
    resposta = await fetch(montarUrl(caminho, opcoes.parametros), {
      method: metodo,
      headers: opcoes.corpo === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: opcoes.corpo === undefined ? undefined : JSON.stringify(opcoes.corpo),
    })
  } catch {
    throw new FalhaApi({
      status: 0,
      codigo: 'API_INDISPONIVEL',
      mensagem: 'Não foi possível falar com a API. Verifique se o back-end está rodando na porta 8080.',
      detalhes: [],
    })
  }
  const texto = await resposta.text()
  const corpo = texto ? JSON.parse(texto) : undefined
  if (!resposta.ok) {
    throw new FalhaApi({
      status: resposta.status,
      codigo: corpo?.codigo ?? 'ERRO',
      mensagem: corpo?.mensagem ?? `A API respondeu ${resposta.status}`,
      detalhes: corpo?.detalhes ?? [],
    })
  }
  return corpo as T
}

export const obter = <T>(caminho: string, parametros?: Parametros) => requisitar<T>('GET', caminho, { parametros })
export const enviar = <T>(caminho: string, corpo: unknown) => requisitar<T>('POST', caminho, { corpo })
export const alterar = <T>(caminho: string, corpo?: unknown) => requisitar<T>('PATCH', caminho, { corpo })

export const comoErroApi = (erro: unknown): ErroApi =>
  erro instanceof FalhaApi
    ? erro.erro
    : { status: 0, codigo: 'ERRO', mensagem: erro instanceof Error ? erro.message : 'Erro inesperado', detalhes: [] }
