import { Alerta, Pagina } from '@/ds'
import type { ErroApi as Erro } from '@/api/http'

const titulos: Record<number, string> = {
  0: 'API indisponível',
  400: 'Dados inválidos',
  404: 'Cadastro não encontrado',
  409: 'Operação impedida por uma regra de negócio',
  422: 'Dado incompatível com a regra',
}

export function ErroApi({ erro, className }: { erro?: Erro; className?: string }) {
  if (!erro) return null
  return (
    <Alerta tom="danger" className={className} titulo={`${titulos[erro.status] ?? 'Falha na operação'} (${erro.status || 'sem conexão'} · ${erro.codigo})`}>
      <p>{erro.mensagem}</p>
      {erro.detalhes.length > 0 && (
        <ul>
          {erro.detalhes.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      )}
    </Alerta>
  )
}

export function EstadoDaCarga({ erro, carregando, titulo = 'Carregando dados da API…' }: { erro?: Erro; carregando?: boolean; titulo?: string }) {
  if (erro) return <ErroApi erro={erro} />
  if (carregando) return <Alerta tom="info" titulo={titulo} />
  return null
}

export function CargaDaPagina({ erro, titulo }: { erro?: Erro; titulo?: string }) {
  return (
    <Pagina>
      <EstadoDaCarga erro={erro} carregando titulo={titulo} />
    </Pagina>
  )
}
