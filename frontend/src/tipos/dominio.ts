export type UF =
  | 'AC' | 'AL' | 'AP' | 'AM' | 'BA' | 'CE' | 'DF' | 'ES' | 'GO' | 'MA' | 'MT' | 'MS' | 'MG' | 'PA'
  | 'PB' | 'PR' | 'PE' | 'PI' | 'RJ' | 'RN' | 'RS' | 'RO' | 'RR' | 'SC' | 'SP' | 'SE' | 'TO'

export type Especialidade =
  | 'CLINICA_GERAL'
  | 'CARDIOLOGIA'
  | 'PEDIATRIA'
  | 'ORTOPEDIA'
  | 'GINECOLOGIA'
  | 'NEUROLOGIA'
  | 'ENFERMAGEM'
  | 'FISIOTERAPIA'
export type EspecialidadeClinica = Exclude<Especialidade, 'CLINICA_GERAL'>

export type TipoProfissional = 'CLINICO_GERAL' | 'ESPECIALISTA' | 'CIRURGIAO'
export type ModalidadeConsulta = 'ROTINA' | 'ESPECIALIZADA' | 'EMERGENCIA'
export type ModalidadeAtendimento = ModalidadeConsulta | 'CIRURGIA' | 'INTERNACAO'
export type StatusConsulta = 'AGENDADA' | 'CONFIRMADA' | 'AGUARDANDO' | 'EM_ATENDIMENTO' | 'CONCLUIDA' | 'CANCELADA' | 'NAO_COMPARECEU'
export type PrioridadeEmergencia = 'BAIXA' | 'MODERADA' | 'ALTA' | 'CRITICA'
export type StatusInternacao = 'ATIVA' | 'ALTA_CONCEDIDA' | 'TRANSFERIDA' | 'CANCELADA'
export type SituacaoQuarto = 'DISPONIVEL' | 'OCUPADO' | 'MANUTENCAO' | 'INTERDITADO' | 'DESATIVADO'
export type BloqueioQuarto = Extract<SituacaoQuarto, 'MANUTENCAO' | 'INTERDITADO'>
export type TipoQuarto = 'ENFERMARIA' | 'APARTAMENTO' | 'UTI' | 'ISOLAMENTO'
export type StatusProcedimento = 'AGENDADO' | 'EM_ANDAMENTO' | 'CONCLUIDO' | 'CANCELADO'
export type DiaSemana = 'SEGUNDA' | 'TERCA' | 'QUARTA' | 'QUINTA' | 'SEXTA' | 'SABADO' | 'DOMINGO'

export interface Endereco {
  logradouro: string
  numero: string
  complemento?: string
  bairro: string
  cidade: string
  uf: string
  cep: string
}

export interface Paciente {
  id: number
  nome: string
  cpf: string
  dataNascimento: string
  idade: number
  telefone: string
  email: string
  endereco: string
  enderecoCompleto: Endereco | null
  ativo: boolean
}

export interface Disponibilidade {
  id: number
  diaSemana: DiaSemana
  horaInicio: string
  horaFim: string
}

interface ProfissionalBase {
  id: number
  nome: string
  telefone: string
  email: string
  ativo: boolean
  registroProfissional: string
  disponibilidades: Disponibilidade[]
}

export interface ClinicoGeral extends ProfissionalBase {
  tipo: 'CLINICO_GERAL'
}

export interface Especialista extends ProfissionalBase {
  tipo: 'ESPECIALISTA'
  especialidade: EspecialidadeClinica
}

export interface Cirurgiao extends ProfissionalBase {
  tipo: 'CIRURGIAO'
  areaCirurgica: string
}

export type ProfissionalSaude = ClinicoGeral | Especialista | Cirurgiao

export interface Encaminhamento {
  pacienteId: number
  clinicoGeralId: number
  especialidade: Especialidade
  motivo: string
}

export interface Consulta {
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

export interface ProcedimentoCirurgico {
  id: number
  pacienteId: number
  pacienteNome: string
  cirurgiaoId: number
  cirurgiaoNome: string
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

export interface Internacao {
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
  paciente: Paciente
  profissional: ProfissionalSaude
}

export interface HistoricoInternacao {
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

export interface Quarto {
  id: number
  numero: string
  andar: number
  capacidadeMaxima: number
  tipo: TipoQuarto
  bloqueio: BloqueioQuarto | null
  ativo: boolean
  situacao: SituacaoQuarto
  ocupacaoAtual: number
  vagasDisponiveis: number
}

export interface Atendimento {
  id: number
  modalidade: ModalidadeAtendimento
  situacao: string
  pacienteId: number
  pacienteNome: string
  profissionalId: number
  profissionalNome: string
  inicio: string
  fim: string | null
  localReservado: string | null
}

export interface PainelIndicadores {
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
