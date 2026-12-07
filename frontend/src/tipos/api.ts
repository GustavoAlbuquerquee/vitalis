import type {
  BloqueioQuarto,
  DiaSemana,
  Especialidade,
  ModalidadeConsulta,
  PrioridadeEmergencia,
  StatusConsulta,
  StatusInternacao,
  StatusProcedimento,
  TipoProfissional,
  TipoQuarto,
  UF,
} from './dominio'

export interface Pagina<T> {
  conteudo: T[]
  pagina: number
  tamanho: number
  totalDeItens: number
  totalDePaginas: number
}

export interface EnderecoApi {
  logradouro: string
  numero: string
  complemento: string | null
  bairro: string
  cidade: string
  uf: UF
  cep: string
}

export interface PacienteApi {
  id: number
  nome: string
  cpf: string
  dataNascimento: string
  idade: number
  telefone: string
  email: string
  endereco: string | null
  enderecoCompleto: EnderecoApi | null
  ativo: boolean
}

export interface PacienteAninhadoApi {
  id: number
  nome: string
  cpf: string
  dataNascimento: string
  idade: number
  telefone: string
  email: string
  ativo: boolean
  endereco: (EnderecoApi & { enderecoFormatado: string }) | null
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
  disponibilidades: { id: number; diaSemana: DiaSemana; horaInicio: string; horaFim: string }[]
}

export interface ConsultaApi {
  id: number
  pacienteId: number
  profissionalId: number
  modalidade: ModalidadeConsulta
  status: StatusConsulta
  data: string
  horario: string
  duracaoMinutos: number | null
  motivo: string
  observacoes: string | null
  especialidade: Especialidade | null
  prioridade: PrioridadeEmergencia | null
  chegada: string | null
  iniciadoEm: string | null
  concluidoEm: string | null
}

export interface ProcedimentoApi {
  id: number
  pacienteId: number
  paciente: { nome: string }
  cirurgiao: ProfissionalApi
  descricao: string
  tipoCirurgia: string
  salaCirurgica: string
  duracaoMinutos: number
  dataHoraPrevista: string
  dataHoraEfetiva: string | null
  dataHoraConclusao: string | null
  observacoesPreOperatorias: string | null
  observacoesPosOperatorias: string | null
  status: StatusProcedimento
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
  observacoes: string | null
  status: StatusInternacao
  paciente: PacienteAninhadoApi
  profissional: ProfissionalApi
}

export interface EnderecoEnvio {
  logradouro: string
  numero: string
  complemento?: string
  bairro: string
  cidade: string
  uf: UF
  cep: string
}

export interface DadosPaciente {
  nome: string
  cpf: string
  dataNascimento: string
  telefone: string
  email: string
  endereco: EnderecoEnvio
}

export interface DadosProfissional {
  tipo: TipoProfissional
  nome: string
  registroProfissional: string
  telefone: string
  email: string
  ativo?: boolean
  especialidade?: Especialidade
  areaCirurgica?: string
}

export interface DadosJanela {
  diaSemana: DiaSemana
  horaInicio: string
  horaFim: string
}

export interface DadosEncaminhamento {
  pacienteId: number
  especialidade: Especialidade
  motivo: string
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

export interface NovaInternacao {
  pacienteId: number
  profissionalId: number
  quartoId: number
  dataEntrada: string
  dataPrevistaAlta: string
  motivo: string
  observacoes?: string
}

export interface DadosQuarto {
  numero: string
  andar: number
  capacidadeMaxima: number
  tipo: TipoQuarto
}

export type SituacaoAdministrativa = BloqueioQuarto | 'DISPONIVEL'
