import type { Consulta, ProfissionalSaude, StatusConsulta } from '@/tipos/dominio'
import { indiceDiaSemana, minutos, paraDate } from '@/lib/datas'
import { diasSemana } from '@/lib/rotulos'

export interface Intervalo {
  inicio: number
  fim: number
}

export function conflitaCom(a: Intervalo, b: Intervalo): boolean {
  return a.inicio < b.fim && b.inicio < a.fim
}

export function intervaloDaConsulta(c: Pick<Consulta, 'data' | 'horario' | 'duracaoMinutos'>): Intervalo {
  const inicio = paraDate(`${c.data}T${c.horario}`).getTime()
  return { inicio, fim: inicio + (c.duracaoMinutos ?? 30) * 60_000 }
}

export function consultaOcupaAgenda(c: Consulta): boolean {
  return c.modalidade !== 'EMERGENCIA' && c.status !== 'CANCELADA' && c.status !== 'NAO_COMPARECEU'
}

export function cabeNaDisponibilidade(p: ProfissionalSaude, data: string, horario: string, duracao: number): boolean {
  const dia = diasSemana[indiceDiaSemana(data)].valor
  const ini = minutos(horario)
  return p.disponibilidades.some((j) => j.diaSemana === dia && minutos(j.horaInicio) <= ini && ini + duracao <= minutos(j.horaFim))
}

export const consultaEmAberto = (status: StatusConsulta) => status === 'AGENDADA' || status === 'CONFIRMADA' || status === 'AGUARDANDO' || status === 'EM_ATENDIMENTO'

export type TransicaoConsulta = 'confirmar' | 'iniciar' | 'concluir' | 'faltou' | 'cancelar'

export function transicoesPermitidas(c: Pick<Consulta, 'status' | 'modalidade'>): TransicaoConsulta[] {
  const emergencia = c.modalidade === 'EMERGENCIA'
  switch (c.status) {
    case 'AGENDADA':
      return ['confirmar', 'faltou', 'cancelar']
    case 'CONFIRMADA':
      return emergencia ? ['iniciar', 'cancelar'] : ['iniciar', 'faltou', 'cancelar']
    case 'AGUARDANDO':
      return ['iniciar', 'cancelar']
    case 'EM_ATENDIMENTO':
      return ['concluir', 'cancelar']
    default:
      return []
  }
}
