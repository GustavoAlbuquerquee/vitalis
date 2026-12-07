import type {
  DiaSemana,
  Especialidade,
  ModalidadeAtendimento,
  PrioridadeEmergencia,
  SituacaoQuarto,
  StatusConsulta,
  StatusInternacao,
  StatusProcedimento,
  TipoQuarto,
  UF,
} from '@/tipos/dominio'

export type Tom = 'brand' | 'ok' | 'info' | 'warn' | 'danger' | 'neutral'

export const especialidades: Record<Especialidade, { rotulo: string; conselho: string }> = {
  CLINICA_GERAL: { rotulo: 'Clínica geral', conselho: 'CRM' },
  CARDIOLOGIA: { rotulo: 'Cardiologia', conselho: 'CRM' },
  PEDIATRIA: { rotulo: 'Pediatria', conselho: 'CRM' },
  ORTOPEDIA: { rotulo: 'Ortopedia', conselho: 'CRM' },
  GINECOLOGIA: { rotulo: 'Ginecologia', conselho: 'CRM' },
  NEUROLOGIA: { rotulo: 'Neurologia', conselho: 'CRM' },
  ENFERMAGEM: { rotulo: 'Enfermagem', conselho: 'COREN' },
  FISIOTERAPIA: { rotulo: 'Fisioterapia', conselho: 'CREFITO' },
}

export const statusConsulta: Record<StatusConsulta, { rotulo: string; tom: Tom }> = {
  AGENDADA: { rotulo: 'Agendada', tom: 'info' },
  CONFIRMADA: { rotulo: 'Confirmada', tom: 'info' },
  AGUARDANDO: { rotulo: 'Aguardando', tom: 'warn' },
  EM_ATENDIMENTO: { rotulo: 'Em atendimento', tom: 'brand' },
  CONCLUIDA: { rotulo: 'Concluída', tom: 'ok' },
  CANCELADA: { rotulo: 'Cancelada', tom: 'danger' },
  NAO_COMPARECEU: { rotulo: 'Não compareceu', tom: 'neutral' },
}

export const statusInternacao: Record<StatusInternacao, { rotulo: string; tom: Tom }> = {
  ATIVA: { rotulo: 'Ativa', tom: 'brand' },
  ALTA_CONCEDIDA: { rotulo: 'Alta concedida', tom: 'ok' },
  TRANSFERIDA: { rotulo: 'Transferida', tom: 'neutral' },
  CANCELADA: { rotulo: 'Cancelada', tom: 'danger' },
}

export const statusProcedimento: Record<StatusProcedimento, { rotulo: string; tom: Tom }> = {
  AGENDADO: { rotulo: 'Agendado', tom: 'info' },
  EM_ANDAMENTO: { rotulo: 'Em andamento', tom: 'brand' },
  CONCLUIDO: { rotulo: 'Concluído', tom: 'ok' },
  CANCELADO: { rotulo: 'Cancelado', tom: 'danger' },
}

export const situacaoQuarto: Record<SituacaoQuarto, { rotulo: string; tom: Tom }> = {
  DISPONIVEL: { rotulo: 'Disponível', tom: 'ok' },
  OCUPADO: { rotulo: 'Lotado', tom: 'danger' },
  MANUTENCAO: { rotulo: 'Manutenção', tom: 'warn' },
  INTERDITADO: { rotulo: 'Interditado', tom: 'neutral' },
  DESATIVADO: { rotulo: 'Desativado', tom: 'neutral' },
}

export const tiposQuarto: Record<TipoQuarto, { rotulo: string; curto: string; minimo: number; maximo: number }> = {
  ENFERMARIA: { rotulo: 'Enfermaria', curto: 'ENF', minimo: 2, maximo: 6 },
  APARTAMENTO: { rotulo: 'Apartamento', curto: 'APT', minimo: 1, maximo: 2 },
  UTI: { rotulo: 'UTI', curto: 'UTI', minimo: 1, maximo: 1 },
  ISOLAMENTO: { rotulo: 'Isolamento', curto: 'ISO', minimo: 1, maximo: 1 },
}

export const faixaDeLeitos = (tipo: TipoQuarto) => {
  const { minimo, maximo } = tiposQuarto[tipo]
  if (minimo === maximo) return `${minimo} leito`
  if (maximo - minimo === 1) return `${minimo} ou ${maximo} leitos`
  return `de ${minimo} a ${maximo} leitos`
}

export const modalidades: Record<ModalidadeAtendimento, string> = {
  ROTINA: 'Consulta de rotina',
  ESPECIALIZADA: 'Consulta especializada',
  EMERGENCIA: 'Emergência',
  CIRURGIA: 'Procedimento cirúrgico',
  INTERNACAO: 'Internação',
}

export const prioridades: Record<PrioridadeEmergencia, { rotulo: string; tom: Tom }> = {
  CRITICA: { rotulo: 'Crítica', tom: 'danger' },
  ALTA: { rotulo: 'Alta', tom: 'warn' },
  MODERADA: { rotulo: 'Moderada', tom: 'info' },
  BAIXA: { rotulo: 'Baixa', tom: 'neutral' },
}

const situacoesAtendimento: Record<string, { rotulo: string; tom: Tom }> = {
  ...statusConsulta,
  ...statusProcedimento,
  ...statusInternacao,
  ATIVA: { rotulo: 'Internação ativa', tom: 'brand' },
  CANCELADA: statusConsulta.CANCELADA,
}

export const situacaoAtendimento = (valor: string) => situacoesAtendimento[valor] ?? { rotulo: valor, tom: 'neutral' as Tom }

export const opcoesSituacaoAtendimento = Object.entries(situacoesAtendimento).map(([valor, { rotulo }]) => ({ valor, rotulo }))

export const diasSemana: { valor: DiaSemana; rotulo: string; curto: string }[] = [
  { valor: 'SEGUNDA', rotulo: 'Segunda', curto: 'Seg' },
  { valor: 'TERCA', rotulo: 'Terça', curto: 'Ter' },
  { valor: 'QUARTA', rotulo: 'Quarta', curto: 'Qua' },
  { valor: 'QUINTA', rotulo: 'Quinta', curto: 'Qui' },
  { valor: 'SEXTA', rotulo: 'Sexta', curto: 'Sex' },
  { valor: 'SABADO', rotulo: 'Sábado', curto: 'Sáb' },
  { valor: 'DOMINGO', rotulo: 'Domingo', curto: 'Dom' },
]

export const ufs: UF[] = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
]
