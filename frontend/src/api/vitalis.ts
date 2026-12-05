import { alterar, enviar, obter } from './http'
import type {
  AtendimentoResumoApi,
  ConsultaApi,
  HistoricoInternacaoApi,
  InternacaoApi,
  NovaConsulta,
  NovaInternacao,
  NovoProcedimento,
  PacienteApi,
  Pagina,
  PainelIndicadoresApi,
  ProcedimentoApi,
  ProfissionalApi,
  QuartoApi,
  SituacaoConsultaApi,
} from '@/tipos/api'
import type { DiaSemana, Especialidade, StatusInternacao, TipoProfissional, TipoQuarto } from '@/tipos/dominio'

export const api = {
  pacientes: (nome?: string) => obter<Pagina<PacienteApi>>('/pacientes', { nome, tamanho: 100 }).then((p) => p.conteudo),
  cadastrarPaciente: (dados: {
    nome: string
    cpf: string
    dataNascimento: string
    telefone: string
    email: string
    endereco: { logradouro: string; numero: string; bairro: string; cidade: string; uf: string; cep: string }
  }) => enviar<PacienteApi>('/pacientes', dados),

  profissionais: (filtro: { tipo?: TipoProfissional; especialidade?: Especialidade } = {}) =>
    obter<ProfissionalApi[]>('/profissionais', filtro),
  cadastrarProfissional: (dados: {
    tipo: TipoProfissional
    nome: string
    registroProfissional: string
    telefone: string
    email: string
    especialidade?: Especialidade
    areaCirurgica?: string
  }) => enviar<ProfissionalApi>('/profissionais', dados),
  adicionarDisponibilidade: (id: number, janela: { diaSemana: DiaSemana; horaInicio: string; horaFim: string }) =>
    enviar(`/profissionais/${id}/disponibilidades`, janela),

  quartos: () => obter<QuartoApi[]>('/quartos'),
  quartosDisponiveis: (filtro: { tipo?: TipoQuarto; andar?: number } = {}) => obter<QuartoApi[]>('/quartos/disponiveis', filtro),
  cadastrarQuarto: (dados: { numero: string; andar: number; capacidadeMaxima: number; tipo: TipoQuarto }) =>
    enviar<QuartoApi>('/quartos', dados),

  consultas: (filtro: { profissionalId?: number; pacienteId?: number; status?: SituacaoConsultaApi; modalidade?: string; data?: string } = {}) =>
    obter<ConsultaApi[]>('/consultas', filtro),
  agendarConsulta: (dados: NovaConsulta) => enviar<ConsultaApi>('/consultas', dados),
  filaEmergencia: (status?: SituacaoConsultaApi) => obter<ConsultaApi[]>('/consultas/emergencias', { status }),

  procedimentos: () => obter<ProcedimentoApi[]>('/procedimentos-cirurgicos'),
  agendarProcedimento: (dados: NovoProcedimento) => enviar<ProcedimentoApi>('/procedimentos-cirurgicos', dados),

  internacoes: (filtro: { status?: StatusInternacao; pacienteId?: number } = {}) => obter<InternacaoApi[]>('/internacoes', filtro),
  internar: (dados: NovaInternacao) => enviar<InternacaoApi>('/internacoes', dados),
  registrarAlta: (id: number, dataEfetivaAlta: string) => alterar<InternacaoApi>(`/internacoes/${id}/alta`, { dataEfetivaAlta }),
  historicoInternacoes: (pacienteId?: number) => obter<HistoricoInternacaoApi[]>('/internacoes/historico', { pacienteId }),

  atendimentos: (filtro: { pacienteId?: number; profissionalId?: number; situacao?: string; modalidade?: string; de?: string; ate?: string } = {}) =>
    obter<AtendimentoResumoApi[]>('/atendimentos', filtro),

  indicadores: (periodo: { inicio?: string; fim?: string } = {}) => obter<PainelIndicadoresApi>('/indicadores', periodo),
}
