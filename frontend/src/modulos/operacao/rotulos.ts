import type { Tom } from '@/lib/rotulos'

export const situacoes: Record<string, { rotulo: string; tom: Tom }> = {
  AGENDADA: { rotulo: 'Agendada', tom: 'info' },
  AGENDADO: { rotulo: 'Agendado', tom: 'info' },
  CONFIRMADA: { rotulo: 'Confirmada', tom: 'info' },
  AGUARDANDO: { rotulo: 'Aguardando', tom: 'warn' },
  EM_ATENDIMENTO: { rotulo: 'Em atendimento', tom: 'brand' },
  EM_ANDAMENTO: { rotulo: 'Em andamento', tom: 'brand' },
  CONCLUIDA: { rotulo: 'Concluída', tom: 'ok' },
  CONCLUIDO: { rotulo: 'Concluído', tom: 'ok' },
  CANCELADA: { rotulo: 'Cancelada', tom: 'danger' },
  CANCELADO: { rotulo: 'Cancelado', tom: 'danger' },
  NAO_COMPARECEU: { rotulo: 'Não compareceu', tom: 'neutral' },
  ATIVA: { rotulo: 'Internação ativa', tom: 'brand' },
  ALTA_CONCEDIDA: { rotulo: 'Alta concedida', tom: 'ok' },
  TRANSFERIDA: { rotulo: 'Transferida', tom: 'neutral' },
}

export const modalidades: Record<string, string> = {
  ROTINA: 'Consulta de rotina',
  ESPECIALIZADA: 'Consulta especializada',
  EMERGENCIA: 'Emergência',
  CIRURGIA: 'Procedimento cirúrgico',
  INTERNACAO: 'Internação',
}

export const prioridades: Record<string, { rotulo: string; tom: Tom }> = {
  CRITICA: { rotulo: 'Crítica', tom: 'danger' },
  ALTA: { rotulo: 'Alta', tom: 'warn' },
  MODERADA: { rotulo: 'Moderada', tom: 'info' },
  BAIXA: { rotulo: 'Baixa', tom: 'neutral' },
}

export const situacao = (valor: string) => situacoes[valor] ?? { rotulo: valor, tom: 'neutral' as Tom }

export const dataHora = (valor?: string | null) =>
  valor ? new Date(valor).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'Sem registro'

export const amanha = () => {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return d.toISOString().slice(0, 10)
}

export const agora = () => {
  const d = new Date()
  d.setSeconds(0, 0)
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

export const comSegundos = (valor: string) => (valor.length === 16 ? `${valor}:00` : valor)
