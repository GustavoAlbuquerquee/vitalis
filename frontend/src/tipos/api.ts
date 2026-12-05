import type { DiaSemana, Especialidade, SituacaoQuarto, StatusInternacao, TipoProfissional, TipoQuarto } from './dominio'

export type ModalidadeConsulta = 'ROTINA' | 'ESPECIALIZADA' | 'EMERGENCIA'
export type SituacaoConsultaApi = 'AGENDADA' | 'CONFIRMADA' | 'EM_ATENDIMENTO' | 'CONCLUIDA' | 'CANCELADA' | 'NAO_COMPARECEU' | 'AGUARDANDO'
export type PrioridadeEmergencia = 'BAIXA' | 'MODERADA' | 'ALTA' | 'CRITICA'

export interface PacienteApi {
  id: number
  nome: string
  cpf: string
  dataNascimento: string
  idade: number
  telefone: string
  email: string
  endereco: string | null
  ativo: boolean
}

export interface Pagina<T> {
  conteudo: T[]
  pagina: number
  tamanho: number
  totalDeItens: number
  totalDePaginas: number
}

export interface DisponibilidadeApi {
  id: number
  diaSemana: DiaSemana
  horaInicio: string
  horaFim: string
}

export interface ProfissionalApi {
  id: number
  nome: string
  tipo: TipoProfissional
  registroProfissional: string
  telefone: string
  email: string
  ativo: boolean
  especialidade?: Especialidade
  areaCirurgica?: string
  disponibilidades: DisponibilidadeApi[]
}

export interface QuartoApi {
  id: number
  numero: string
  andar: number
  capacidadeMaxima: number
  tipo: TipoQuarto
  bloqueio: SituacaoQuarto | null
  situacao: SituacaoQuarto
  ocupacaoAtual: number
  vagasDisponiveis: number
}

export interface ConsultaApi {
  id: number
  pacienteId: number
  profissionalId: number
  modalidade: ModalidadeConsulta
  status: SituacaoConsultaApi
  data: string
  horario: string
  duracaoMinutos: number | null
  motivo: string
  observacoes: string | null
  especialidade: Especialidade | null
  prioridade: PrioridadeEmergencia | null
  chegada: string | null
}

export interface NovaConsulta {
  modalidade: ModalidadeConsulta
  pacienteId: number
  profissionalId: number
  motivo: string
  data?: string
  horario?: string
  duracaoMinutos?: number
  especialidade?: Especialidade
  prioridade?: PrioridadeEmergencia
}

export interface ProcedimentoApi {
  id: number
  pacienteId: number
  descricao: string
  tipoCirurgia: string
  salaCirurgica: string | null
  duracaoMinutos: number
  dataHoraPrevista: string
  status: string
}

export interface NovoProcedimento {
  pacienteId: number
  cirurgiaoId: number
  descricao: string
  tipoCirurgia: string
  salaCirurgica: string
  duracaoMinutos: number
  dataHoraPrevista: string
  observacoesPreOperatorias?: string
}

export interface InternacaoApi {
  id: number
  pacienteId: number
  profissionalId: number
  quartoId: number
  dataEntrada: string
  dataPrevistaAlta: string
  dataEfetivaAlta: string | null
  motivo: string
  status: StatusInternacao
  paciente: { nome: string }
}

export interface NovaInternacao {
  pacienteId: number
  profissionalId: number
  quartoId: number
  dataEntrada: string
  dataPrevistaAlta: string
  motivo: string
  observacoes?: string
}

export interface HistoricoInternacaoApi {
  internacaoId: number
  pacienteId: number
  pacienteNome: string
  quartoId: number
  quartoNumero: string
  entrada: string
  saida: string | null
  status: StatusInternacao
  motivo: string
}

export interface AtendimentoResumoApi {
  id: number
  modalidade: string
  situacao: string
  pacienteId: number
  pacienteNome: string
  profissionalId: number
  profissionalNome: string
  inicio: string
  fim: string | null
  localReservado: string | null
}

export interface PainelIndicadoresApi {
  consultasRealizadas: { inicio: string | null; fim: string | null; quantidade: number }
  atendimentosPorModalidade: Record<string, number>
  ocupacaoQuartos: {
    total: number
    disponiveis: number
    ocupados: number
    bloqueados: number
    leitosLivres: number
    leitosOcupados: number
    porSituacao: Partial<Record<SituacaoQuarto, number>>
  }
  atendimentosPorProfissional: { profissionalId: number; profissionalNome: string; quantidade: number }[]
}
