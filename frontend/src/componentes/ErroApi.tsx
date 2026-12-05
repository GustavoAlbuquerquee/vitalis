import { Alerta } from '@/ds'
import type { ErroApi as Erro } from '@/api/http'

const titulos: Record<number, string> = {
  0: 'API indisponível',
  400: 'Dados inválidos',
  404: 'Cadastro não encontrado',
  409: 'Operação impedida por uma regra de negócio',
  422: 'Profissional ou dado incompatível',
}

export function ErroApi({ erro }: { erro?: Erro }) {
  if (!erro) return null
  return (
    <Alerta tom="danger" titulo={`${titulos[erro.status] ?? 'Falha na operação'} (${erro.status || 'sem conexão'} · ${erro.codigo})`}>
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
