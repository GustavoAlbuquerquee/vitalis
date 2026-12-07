import { alterar, enviar, obter, remover, substituir } from './http'
import type {
  ConsultaApi,
  DadosEncaminhamento,
  DadosJanela,
  DadosPaciente,
  DadosProfissional,
  DadosQuarto,
  EnderecoApi,
  InternacaoApi,
  NovaConsulta,
  NovaInternacao,
  NovoProcedimento,
  PacienteAninhadoApi,
  PacienteApi,
  Pagina,
  ProcedimentoApi,
  ProfissionalApi,
  SituacaoAdministrativa,
} from '@/tipos/api'
import type {
  Atendimento,
  Consulta,
  Disponibilidade,
  Encaminhamento,
  Endereco,
  Especialidade,
  EspecialidadeClinica,
  HistoricoInternacao,
  Internacao,
  ModalidadeConsulta,
  Paciente,
  PainelIndicadores,
  ProcedimentoCirurgico,
  ProfissionalSaude,
  Quarto,
  SituacaoQuarto,
  StatusConsulta,
  StatusInternacao,
  TipoProfissional,
  TipoQuarto,
} from '@/tipos/dominio'

const hora = (valor: string) => valor.slice(0, 5)
const dataHora = <T extends string | null | undefined>(valor: T): T => (valor ? (valor.slice(0, 16) as T) : valor)
export const paraApi = (valor: string) => (valor.length === 16 ? `${valor}:00` : valor)

const semTitulo = (nome: string) => nome.replace(/^(Dra?\.|Enf\.|Ft\.)\s+/, '')
const porNome = <T extends { nome: string }>(a: T, b: T) => semTitulo(a.nome).localeCompare(semTitulo(b.nome), 'pt-BR')

function endereco(e: EnderecoApi | null | undefined): Endereco | null {
  if (!e) return null
  return {
    logradouro: e.logradouro,
    numero: e.numero,
    complemento: e.complemento ?? undefined,
    bairro: e.bairro,
    cidade: e.cidade,
    uf: e.uf,
    cep: e.cep,
  }
}

function paciente(p: PacienteApi): Paciente {
  return { ...p, endereco: p.endereco ?? '', enderecoCompleto: endereco(p.enderecoCompleto) }
}

function pacienteAninhado(p: PacienteAninhadoApi): Paciente {
  return {
    id: p.id,
    nome: p.nome,
    cpf: p.cpf,
    dataNascimento: p.dataNascimento,
    idade: p.idade,
    telefone: p.telefone,
    email: p.email,
    ativo: p.ativo,
    endereco: p.endereco?.enderecoFormatado ?? '',
    enderecoCompleto: endereco(p.endereco),
  }
}

function profissional(p: ProfissionalApi): ProfissionalSaude {
  const disponibilidades: Disponibilidade[] = (p.disponibilidades ?? []).map((j) => ({
    id: j.id,
    diaSemana: j.diaSemana,
    horaInicio: hora(j.horaInicio),
    horaFim: hora(j.horaFim),
  }))
  const base = {
    id: p.id,
    nome: p.nome,
    telefone: p.telefone,
    email: p.email,
    ativo: p.ativo,
    registroProfissional: p.registroProfissional,
    disponibilidades,
  }
  if (p.tipo === 'ESPECIALISTA') return { ...base, tipo: 'ESPECIALISTA', especialidade: p.especialidade as EspecialidadeClinica }
  if (p.tipo === 'CIRURGIAO') return { ...base, tipo: 'CIRURGIAO', areaCirurgica: p.areaCirurgica ?? '' }
  return { ...base, tipo: 'CLINICO_GERAL' }
}

function consulta(c: ConsultaApi): Consulta {
  return {
    ...c,
    horario: hora(c.horario),
    chegada: dataHora(c.chegada),
    iniciadoEm: dataHora(c.iniciadoEm),
    concluidoEm: dataHora(c.concluidoEm),
  }
}

function internacao(i: InternacaoApi): Internacao {
  return {
    id: i.id,
    pacienteId: i.pacienteId,
    profissionalId: i.profissionalId,
    quartoId: i.quartoId,
    dataEntrada: dataHora(i.dataEntrada),
    dataPrevistaAlta: i.dataPrevistaAlta,
    dataEfetivaAlta: dataHora(i.dataEfetivaAlta),
    motivo: i.motivo,
    observacoes: i.observacoes,
    status: i.status,
    paciente: pacienteAninhado(i.paciente),
    profissional: profissional(i.profissional),
  }
}

function procedimento(p: ProcedimentoApi): ProcedimentoCirurgico {
  return {
    id: p.id,
    pacienteId: p.pacienteId,
    pacienteNome: p.paciente?.nome ?? `Paciente ${p.pacienteId}`,
    cirurgiaoId: p.cirurgiao.id,
    cirurgiaoNome: p.cirurgiao.nome,
    descricao: p.descricao,
    tipoCirurgia: p.tipoCirurgia,
    salaCirurgica: p.salaCirurgica,
    duracaoMinutos: p.duracaoMinutos,
    dataHoraPrevista: dataHora(p.dataHoraPrevista),
    dataHoraEfetiva: dataHora(p.dataHoraEfetiva),
    dataHoraConclusao: dataHora(p.dataHoraConclusao),
    observacoesPreOperatorias: p.observacoesPreOperatorias,
    observacoesPosOperatorias: p.observacoesPosOperatorias,
    status: p.status,
  }
}

const atendimento = (a: Atendimento): Atendimento => ({ ...a, inicio: dataHora(a.inicio), fim: dataHora(a.fim) })

const historicoInternacao = (h: HistoricoInternacao): HistoricoInternacao => ({ ...h, entrada: dataHora(h.entrada), saida: dataHora(h.saida) })

export const api = {
  pacientes: (filtro: { nome?: string; cpf?: string } = {}, ativo = true) =>
    obter<Pagina<PacienteApi>>('/pacientes', { ...filtro, ativo: ativo ? undefined : 'false', tamanho: 1000 }).then((p) => p.conteudo.map(paciente)),
  paciente: (id: number) => obter<PacienteApi>(`/pacientes/${id}`).then(paciente),
  cadastrarPaciente: (dados: DadosPaciente) => enviar<PacienteApi>('/pacientes', dados).then(paciente),
  atualizarPaciente: (id: number, dados: DadosPaciente) => substituir<PacienteApi>(`/pacientes/${id}`, dados).then(paciente),
  desativarPaciente: (id: number) => remover(`/pacientes/${id}`),
  reativarPaciente: (id: number) => alterar<PacienteApi>(`/pacientes/${id}/reativacao`).then(paciente),
  historicoPaciente: (id: number) => obter<Atendimento[]>(`/pacientes/${id}/historico`).then((l) => l.map(atendimento)),

  profissionais: (filtro: { tipo?: TipoProfissional; especialidade?: Especialidade } = {}) =>
    obter<ProfissionalApi[]>('/profissionais', filtro).then((l) => l.map(profissional).sort(porNome)),
  profissional: (id: number) => obter<ProfissionalApi>(`/profissionais/${id}`).then(profissional),
  profissionaisDisponiveis: (filtro: { especialidade?: Especialidade; inicio: string; fim: string }) =>
    obter<ProfissionalApi[]>('/profissionais/disponiveis', { ...filtro, inicio: paraApi(filtro.inicio), fim: paraApi(filtro.fim) }).then((l) =>
      l.map(profissional).sort(porNome),
    ),
  cadastrarProfissional: (dados: DadosProfissional) => enviar<ProfissionalApi>('/profissionais', dados).then(profissional),
  atualizarProfissional: (id: number, dados: DadosProfissional) => substituir<ProfissionalApi>(`/profissionais/${id}`, dados).then(profissional),
  desativarProfissional: (id: number) => remover(`/profissionais/${id}`),
  adicionarDisponibilidade: (id: number, janela: DadosJanela) => enviar(`/profissionais/${id}/disponibilidades`, janela),
  encaminhamentos: (id: number) => obter<Encaminhamento[]>(`/profissionais/${id}/encaminhamentos`),
  encaminhar: (id: number, dados: DadosEncaminhamento) => enviar<Encaminhamento>(`/profissionais/${id}/encaminhamentos`, dados),
  procedimentosDoCirurgiao: (id: number) =>
    obter<ProcedimentoApi[]>(`/profissionais/${id}/procedimentos-cirurgicos`).then((l) => l.map(procedimento)),

  consultas: (filtro: { profissionalId?: number; pacienteId?: number; status?: StatusConsulta; modalidade?: ModalidadeConsulta; data?: string } = {}) =>
    obter<ConsultaApi[]>('/consultas', filtro).then((l) => l.map(consulta)),
  consulta: (id: number) => obter<ConsultaApi>(`/consultas/${id}`).then(consulta),
  agendarConsulta: (dados: NovaConsulta) => enviar<ConsultaApi>('/consultas', dados).then(consulta),
  filaEmergencia: (status?: StatusConsulta) => obter<ConsultaApi[]>('/consultas/emergencias', { status }).then((l) => l.map(consulta)),
  confirmarConsulta: (id: number) => alterar<ConsultaApi>(`/consultas/${id}/confirmacao`).then(consulta),
  iniciarConsulta: (id: number) => alterar<ConsultaApi>(`/consultas/${id}/inicio`).then(consulta),
  concluirConsulta: (id: number, observacoes: string) =>
    alterar<ConsultaApi>(`/consultas/${id}/conclusao`, observacoes.trim() ? { observacoes: observacoes.trim() } : {}).then(consulta),
  registrarFalta: (id: number) => alterar<ConsultaApi>(`/consultas/${id}/nao-comparecimento`).then(consulta),
  registrarObservacoes: (id: number, observacoes: string) => alterar<ConsultaApi>(`/consultas/${id}/observacoes`, { observacoes }).then(consulta),
  cancelarConsulta: (id: number) => remover(`/consultas/${id}`),

  procedimentos: (cirurgiaoId?: number) => obter<ProcedimentoApi[]>('/procedimentos-cirurgicos', { cirurgiaoId }).then((l) => l.map(procedimento)),
  agendarProcedimento: (dados: NovoProcedimento) => enviar<ProcedimentoApi>('/procedimentos-cirurgicos', dados).then(procedimento),
  iniciarProcedimento: (id: number, dataHoraEfetiva: string) =>
    alterar<ProcedimentoApi>(`/procedimentos-cirurgicos/${id}/inicio`, { dataHoraEfetiva: paraApi(dataHoraEfetiva) }).then(procedimento),
  concluirProcedimento: (id: number, dataHoraConclusao: string, observacoesPosOperatorias?: string) =>
    alterar<ProcedimentoApi>(`/procedimentos-cirurgicos/${id}/conclusao`, {
      dataHoraConclusao: paraApi(dataHoraConclusao),
      ...(observacoesPosOperatorias?.trim() ? { observacoesPosOperatorias: observacoesPosOperatorias.trim() } : {}),
    }).then(procedimento),
  cancelarProcedimento: (id: number) => alterar<ProcedimentoApi>(`/procedimentos-cirurgicos/${id}/cancelamento`).then(procedimento),

  internacoes: (filtro: { status?: StatusInternacao; pacienteId?: number; quartoId?: number } = {}) =>
    obter<InternacaoApi[]>('/internacoes', filtro).then((l) => l.map(internacao)),
  internacao: (id: number) => obter<InternacaoApi>(`/internacoes/${id}`).then(internacao),
  internar: (dados: NovaInternacao) => enviar<InternacaoApi>('/internacoes', { ...dados, dataEntrada: paraApi(dados.dataEntrada) }).then(internacao),
  registrarAlta: (id: number, dataEfetivaAlta: string) =>
    alterar<InternacaoApi>(`/internacoes/${id}/alta`, { dataEfetivaAlta: paraApi(dataEfetivaAlta) }).then(internacao),
  transferir: (id: number, quartoId: number) => alterar<InternacaoApi>(`/internacoes/${id}/transferencia`, { quartoId }).then(internacao),
  cancelarInternacao: (id: number) => alterar<InternacaoApi>(`/internacoes/${id}/cancelamento`).then(internacao),
  historicoInternacoes: (pacienteId?: number) =>
    obter<HistoricoInternacao[]>('/internacoes/historico', { pacienteId }).then((l) => l.map(historicoInternacao)),

  quartos: (filtro: { situacao?: SituacaoQuarto; andar?: number; tipo?: TipoQuarto } = {}) => obter<Quarto[]>('/quartos', filtro),
  todosOsQuartos: () =>
    Promise.all([obter<Quarto[]>('/quartos'), obter<Quarto[]>('/quartos', { situacao: 'DESATIVADO' })]).then(([ativos, desativados]) => [
      ...ativos,
      ...desativados,
    ]),
  quarto: (id: number) => obter<Quarto>(`/quartos/${id}`),
  quartosDisponiveis: (filtro: { tipo?: TipoQuarto; andar?: number } = {}) => obter<Quarto[]>('/quartos/disponiveis', filtro),
  cadastrarQuarto: (dados: DadosQuarto) => enviar<Quarto>('/quartos', dados),
  editarQuarto: (id: number, dados: DadosQuarto) => substituir<Quarto>(`/quartos/${id}`, dados),
  desativarQuarto: (id: number) => remover(`/quartos/${id}`),
  alterarSituacaoQuarto: (id: number, situacao: SituacaoAdministrativa) => alterar<Quarto>(`/quartos/${id}/situacao`, { situacao }),

  atendimentos: (filtro: { pacienteId?: number; profissionalId?: number; situacao?: string; modalidade?: string; de?: string; ate?: string } = {}) =>
    obter<Atendimento[]>('/atendimentos', filtro).then((l) => l.map(atendimento)),

  indicadores: (periodo: { inicio?: string; fim?: string } = {}) => obter<PainelIndicadores>('/indicadores', periodo),
}
