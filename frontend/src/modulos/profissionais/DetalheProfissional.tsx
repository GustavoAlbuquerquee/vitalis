import { useCallback, useId, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { Archive, BedDouble, CalendarDays, CalendarOff, CalendarPlus, ChevronLeft, ChevronRight, Clock, Forward, Pencil, Plus, UserCheck } from 'lucide-react'
import {
  Alerta,
  AreaTexto,
  Avatar,
  Botao,
  BotaoIcone,
  BotaoLink,
  BotaoSegurar,
  CabecalhoCartao,
  CabecalhoPagina,
  Campo,
  Cartao,
  CorpoCartao,
  Entrada,
  EstadoVazio,
  ListaDefinicao,
  Modal,
  Pagina,
  Selecao,
  useAviso,
} from '@/ds'
import { Horario, Pessoa, SeloConsulta, SeloProcedimento, diasInternado, nomeEspecialidade } from '@/componentes/dominio'
import { especialidadeDoProfissional } from '@/dominio/profissionais'
import { CargaDaPagina, ErroApi } from '@/componentes/ErroApi'
import { api } from '@/api/vitalis'
import { useAcao, useCarregar } from '@/api/useCarregar'
import { conflitaCom } from '@/dominio/regras'
import { hoje, indiceDiaSemana, minutos, somarDias } from '@/lib/datas'
import { diaDaSemana, formatarDataHora, formatarDataLonga, formatarTelefone, plural, relativo } from '@/lib/formato'
import { diasSemana, especialidades } from '@/lib/rotulos'
import type { Consulta, DiaSemana, Disponibilidade, Encaminhamento, Especialidade, Internacao, Paciente, ProcedimentoCirurgico, ProfissionalSaude } from '@/tipos/dominio'
import type { DadosProfissional } from '@/tipos/api'
import { NaoEncontrada } from '@/app/NaoEncontrada'
import { cn } from '@/lib/cn'
import s from './DetalheProfissional.module.css'

const nosDias = (d: (typeof diasSemana)[number]) => `${d.valor === 'SABADO' || d.valor === 'DOMINGO' ? 'aos' : 'às'} ${d.rotulo.toLowerCase()}s`

const janelasDoDia = (p: ProfissionalSaude, dia: DiaSemana) =>
  p.disponibilidades.filter((j) => j.diaSemana === dia).sort((a, b) => a.horaInicio.localeCompare(b.horaInicio))

interface Contexto {
  p: ProfissionalSaude
  consultas: Consulta[]
  internacoes: Internacao[]
  procedimentos: ProcedimentoCirurgico[]
  encaminhamentos: Encaminhamento[]
  pacientes: Paciente[]
}

export function DetalheProfissional() {
  const { id } = useParams()
  const carga = useCarregar(async (): Promise<Contexto> => {
    const profissionalId = Number(id)
    const p = await api.profissional(profissionalId)
    const [consultas, ativas, procedimentos, encaminhamentos, pacientes] = await Promise.all([
      api.consultas({ profissionalId }),
      api.internacoes({ status: 'ATIVA' }),
      p.tipo === 'CIRURGIAO' ? api.procedimentosDoCirurgiao(profissionalId) : Promise.resolve([]),
      p.tipo === 'CLINICO_GERAL' ? api.encaminhamentos(profissionalId) : Promise.resolve([]),
      api.pacientes(),
    ])
    return { p, consultas, internacoes: ativas.filter((i) => i.profissionalId === profissionalId), procedimentos, encaminhamentos, pacientes }
  }, [id])

  if (carga.erro?.status === 404) return <NaoEncontrada titulo="Profissional não encontrado" voltarPara="/profissionais" voltarRotulo="Voltar aos profissionais" />
  if (!carga.dados) return <CargaDaPagina erro={carga.erro} />
  return <Ficha key={carga.dados.p.id} ctx={carga.dados} recarregar={carga.recarregar} />
}

function corpoDoProfissional(p: ProfissionalSaude, ativo: boolean): DadosProfissional {
  return {
    tipo: p.tipo,
    nome: p.nome,
    registroProfissional: p.registroProfissional,
    telefone: p.telefone,
    email: p.email,
    ativo,
    especialidade: p.tipo === 'ESPECIALISTA' ? p.especialidade : undefined,
    areaCirurgica: p.tipo === 'CIRURGIAO' ? p.areaCirurgica : undefined,
  }
}

function Ficha({ ctx, recarregar }: { ctx: Contexto; recarregar: () => void }) {
  const { p, consultas, internacoes, procedimentos } = ctx
  const dia = hoje()
  const avisar = useAviso()
  const reativacao = useAcao()
  const [desativar, setDesativar] = useState(false)
  const fecharDesativar = useCallback(() => setDesativar(false), [])
  const nomeDoPaciente = (id: number) => ctx.pacientes.find((x) => x.id === id)?.nome ?? `Paciente ${id}`

  const concluidas30 = consultas.filter((c) => c.status === 'CONCLUIDA' && c.data >= somarDias(dia, -30) && c.data <= dia).length
  const agendadas7 = consultas.filter((c) => (c.status === 'AGENDADA' || c.status === 'CONFIRMADA') && c.data >= dia && c.data <= somarDias(dia, 7)).length

  const numeros =
    p.tipo === 'CIRURGIAO'
      ? [
          { rotulo: 'Procedimentos concluídos', detalhe: 'Registrados', valor: procedimentos.filter((x) => x.status === 'CONCLUIDO').length },
          { rotulo: 'Procedimentos agendados', detalhe: 'Próximos', valor: procedimentos.filter((x) => x.status === 'AGENDADO').length },
          { rotulo: 'Em andamento', detalhe: 'Procedimentos', valor: procedimentos.filter((x) => x.status === 'EM_ANDAMENTO').length },
        ]
      : [
          { rotulo: 'Consultas concluídas', detalhe: 'Últimos 30 dias', valor: concluidas30 },
          { rotulo: 'Consultas agendadas', detalhe: 'Próximos 7 dias', valor: agendadas7 },
          { rotulo: 'Internações ativas', detalhe: 'Sob responsabilidade', valor: internacoes.length },
        ]

  const reativar = () =>
    reativacao.executar(async () => {
      await api.atualizarProfissional(p.id, corpoDoProfissional(p, true))
      avisar({ titulo: 'Profissional reativado', descricao: `${p.nome} voltou a receber consultas e procedimentos.` })
      recarregar()
    })

  return (
    <Pagina>
      <CabecalhoPagina
        migalhas={[{ rotulo: 'Profissionais', para: '/profissionais' }, { rotulo: p.nome }]}
        antes={<Avatar nome={p.nome} tamanho="xl" />}
        titulo={p.nome}
        descricao={
          <span className={s.subtitulo}>
            {nomeEspecialidade(p)}
            <span className={s.separador} aria-hidden>
              ·
            </span>
            <span className={cn(s.registro, 'tabular')}>{p.registroProfissional}</span>
          </span>
        }
        acoes={
          p.ativo ? (
            <>
              <Botao variante="fantasma" icone={<Archive />} onClick={() => setDesativar(true)}>
                Desativar
              </Botao>
              <BotaoLink to={`/profissionais/${p.id}/editar`} icone={<Pencil />}>
                Editar
              </BotaoLink>
              {p.tipo !== 'CIRURGIAO' && (
                <BotaoLink to={`/consultas/nova?profissionalId=${p.id}`} variante="primario" icone={<CalendarPlus />}>
                  Agendar consulta
                </BotaoLink>
              )}
            </>
          ) : (
            <>
              <BotaoLink to={`/profissionais/${p.id}/editar`} icone={<Pencil />}>
                Editar
              </BotaoLink>
              <Botao variante="primario" icone={<UserCheck />} onClick={reativar} carregando={reativacao.enviando}>
                Reativar
              </Botao>
            </>
          )
        }
      />

      {!p.ativo && (
        <Alerta tom="warn" titulo="Profissional desativado" className={s.aviso}>
          Não recebe consultas novas nem procedimentos e não aparece entre os disponíveis no agendamento. Disponibilidades e atendimentos anteriores continuam aqui.
        </Alerta>
      )}
      <ErroApi erro={reativacao.erro} className={s.aviso} />

      <div className={s.colunas}>
        <div className={s.coluna}>
          {p.tipo !== 'CIRURGIAO' && <AgendaDoDia p={p} consultas={consultas} nomeDoPaciente={nomeDoPaciente} />}
          <DisponibilidadeSemanal p={p} aoAlterar={recarregar} />
          {p.tipo === 'CLINICO_GERAL' && <Encaminhamentos ctx={ctx} nomeDoPaciente={nomeDoPaciente} aoAlterar={recarregar} />}
        </div>

        <div className={s.coluna}>
          <Cartao>
            <CabecalhoCartao titulo="Contato" />
            <CorpoCartao>
              <ListaDefinicao
                colunas={1}
                itens={[
                  {
                    rotulo: 'Telefone',
                    valor: (
                      <a href={`tel:+55${p.telefone.replace(/\D/g, '')}`} className={cn(s.linkContato, 'tabular')}>
                        {formatarTelefone(p.telefone)}
                      </a>
                    ),
                  },
                  {
                    rotulo: 'E-mail',
                    valor: (
                      <a href={`mailto:${p.email}`} className={s.linkContato}>
                        {p.email}
                      </a>
                    ),
                  },
                  { rotulo: `Registro profissional (${especialidades[especialidadeDoProfissional(p) ?? 'CLINICA_GERAL'].conselho})`, valor: p.registroProfissional, mono: true },
                ]}
              />
            </CorpoCartao>
          </Cartao>

          {p.tipo === 'CIRURGIAO' && (
            <Cartao>
              <CabecalhoCartao
                titulo="Procedimentos cirúrgicos"
                descricao="Procedimentos em que este cirurgião é o responsável."
                acoes={
                  <BotaoLink to="/procedimentos" variante="fantasma" tamanho="sm">
                    Abrir cirurgias
                  </BotaoLink>
                }
              />
              {procedimentos.length === 0 ? (
                <p className={s.semInternacoes}>Nenhum procedimento registrado.</p>
              ) : (
                <ul className={s.procedimentos}>
                  {procedimentos.map((procedimento) => (
                    <li key={procedimento.id} className={s.procedimento}>
                      <strong>{procedimento.descricao}</strong>
                      <span>{procedimento.pacienteNome}</span>
                      <span>
                        {procedimento.tipoCirurgia} · sala {procedimento.salaCirurgica} · {formatarDataHora(procedimento.dataHoraEfetiva ?? procedimento.dataHoraPrevista)}
                      </span>
                      <span>
                        <SeloProcedimento status={procedimento.status} />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Cartao>
          )}

          <Cartao>
            <CabecalhoCartao titulo="Números" />
            <dl className={s.numeros}>
              {numeros.map((n) => (
                <div key={n.rotulo} className={s.numero}>
                  <dt className={s.numeroRotulo}>
                    {n.rotulo}
                    <span className={s.numeroDetalhe}>{n.detalhe}</span>
                  </dt>
                  <dd className={cn(s.numeroValor, 'tabular')}>{n.valor}</dd>
                </div>
              ))}
            </dl>
            <div className={s.internacoesTopo}>
              <h3 className={s.internacoesTitulo}>
                <BedDouble aria-hidden />
                Internações sob responsabilidade
              </h3>
            </div>
            {internacoes.length === 0 ? (
              <p className={s.semInternacoes}>Nenhuma internação ativa sob responsabilidade deste profissional.</p>
            ) : (
              <ul className={s.internacoes}>
                {internacoes.map((i) => (
                  <li key={i.id}>
                    <Link to={`/internacoes/${i.id}`} className={s.internacao}>
                      <Pessoa nome={i.paciente.nome} tamanho="sm" detalhe={i.motivo} className={s.internacaoPessoa} />
                      <span className={cn(s.internacaoDias, 'tabular')}>{plural(diasInternado(i), 'dia')}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Cartao>
        </div>
      </div>

      {desativar && <ModalDesativar p={p} aoFechar={fecharDesativar} aoConcluir={recarregar} />}
    </Pagina>
  )
}

function ModalDesativar({ p, aoFechar, aoConcluir }: { p: ProfissionalSaude; aoFechar: () => void; aoConcluir: () => void }) {
  const avisar = useAviso()
  const envio = useAcao()
  const confirmar = () =>
    envio.executar(async () => {
      await api.desativarProfissional(p.id)
      avisar({ titulo: 'Profissional desativado', descricao: `${p.nome} não recebe novos atendimentos. O histórico foi mantido.` })
      aoFechar()
      aoConcluir()
    })
  return (
    <Modal
      aberto
      largura="sm"
      aoFechar={aoFechar}
      titulo={`Desativar ${p.nome}?`}
      descricao="Desativação lógica: nada é apagado. Para voltar atrás, use Reativar nesta mesma página."
      rodape={
        <>
          <Botao variante="fantasma" onClick={aoFechar}>
            Voltar
          </Botao>
          <BotaoSegurar key={envio.falhas} icone={<Archive />} disabled={envio.enviando} feito="Profissional desativado" aoConfirmar={confirmar}>
            Segure para desativar
          </BotaoSegurar>
        </>
      }
    >
      <div className={s.formulario}>
        <Alerta titulo="O que acontece ao desativar">
          <ul className={s.consequencias}>
            <li>Consultas novas passam a ser recusadas (409) e procedimentos também (422).</li>
            <li>O profissional sai da lista de disponíveis do agendamento.</li>
            <li>Disponibilidades, encaminhamentos e atendimentos anteriores continuam registrados.</li>
          </ul>
        </Alerta>
        <ErroApi erro={envio.erro} />
      </div>
    </Modal>
  )
}

function AgendaDoDia({ p, consultas: todas, nomeDoPaciente }: { p: ProfissionalSaude; consultas: Consulta[]; nomeDoPaciente: (id: number) => string }) {
  const [dia, setDia] = useState(hoje)
  const semana = diasSemana[indiceDiaSemana(dia)]
  const janelas = janelasDoDia(p, semana.valor)
  const consultas = todas.filter((c) => c.data === dia).sort((a, b) => a.horario.localeCompare(b.horario))
  const ativas = consultas.filter((c) => c.status !== 'CANCELADA' && c.status !== 'NAO_COMPARECEU').length

  return (
    <Cartao>
      <CabecalhoCartao
        titulo="Agenda do dia"
        descricao={
          <span className={s.dataAgenda}>
            {diaDaSemana(dia)}, {formatarDataLonga(dia)} · {relativo(dia)}
          </span>
        }
        acoes={
          <>
            <BotaoIcone rotulo="Dia anterior" tamanho="sm" onClick={() => setDia((d) => somarDias(d, -1))}>
              <ChevronLeft />
            </BotaoIcone>
            <Botao tamanho="sm" onClick={() => setDia(hoje())} disabled={dia === hoje()}>
              Hoje
            </Botao>
            <BotaoIcone rotulo="Próximo dia" tamanho="sm" onClick={() => setDia((d) => somarDias(d, 1))}>
              <ChevronRight />
            </BotaoIcone>
          </>
        }
      />

      <div className={s.faixa}>
        <Clock className={s.faixaIcone} aria-hidden />
        {janelas.length ? (
          <>
            <span>
              Atende{' '}
              {janelas.map((j, i) => (
                <span key={j.id}>
                  {i > 0 && ' e '}
                  <span className={cn(s.janelaHorario, 'tabular')}>
                    {j.horaInicio} às {j.horaFim}
                  </span>
                </span>
              ))}
            </span>
            <span className={cn(s.faixaContagem, 'tabular')}>· {plural(ativas, 'consulta')}</span>
          </>
        ) : (
          <span>Não atende {nosDias(semana)}: sem janela de disponibilidade neste dia da semana.</span>
        )}
      </div>

      {consultas.length === 0 ? (
        janelas.length ? (
          <EstadoVazio
            icone={<CalendarDays />}
            titulo="Nenhuma consulta neste dia"
            descricao="A agenda está livre nas janelas de disponibilidade."
            acao={
              p.ativo &&
              dia >= hoje() && (
                <BotaoLink to={`/consultas/nova?profissionalId=${p.id}&data=${dia}`} tamanho="sm" icone={<CalendarPlus />}>
                  Agendar consulta
                </BotaoLink>
              )
            }
          />
        ) : (
          <EstadoVazio icone={<CalendarOff />} titulo={`Não atende ${nosDias(semana)}`} descricao="Escolha outro dia ou adicione uma janela de disponibilidade para este dia da semana." />
        )
      ) : (
        <ul className={s.consultas}>
          {consultas.map((c) => {
            const nome = nomeDoPaciente(c.pacienteId)
            return (
              <li key={c.id} className={s.consulta}>
                <Link to={`/consultas/${c.id}`} className={s.consultaLink} aria-label={`Consulta das ${c.horario} com ${nome}`} />
                <Horario c={c} className={cn(s.consultaHorario, (c.status === 'CANCELADA' || c.status === 'NAO_COMPARECEU') && s.cancelada)} />
                <Pessoa nome={nome} para={`/pacientes/${c.pacienteId}`} detalhe={c.motivo} className={s.consultaPessoa} />
                <span className={s.consultaSelo}>
                  <SeloConsulta status={c.status} />
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </Cartao>
  )
}

const HORA_INICIO = 7
const HORA_FIM = 19
const ALTURA_HORA = 36

function DisponibilidadeSemanal({ p, aoAlterar }: { p: ProfissionalSaude; aoAlterar: () => void }) {
  const [aberto, setAberto] = useState(false)
  const fechar = useCallback(() => setAberto(false), [])
  const indiceHoje = indiceDiaSemana(hoje())
  const horas = Array.from({ length: HORA_FIM - HORA_INICIO + 1 }, (_, i) => HORA_INICIO + i)
  const totalMinutos = p.disponibilidades.reduce((soma, j) => soma + minutos(j.horaFim) - minutos(j.horaInicio), 0)
  const diasComJanela = diasSemana.filter((d) => p.disponibilidades.some((j) => j.diaSemana === d.valor)).length

  const posicao = (j: Disponibilidade) => {
    const ini = Math.max(minutos(j.horaInicio), HORA_INICIO * 60)
    const fim = Math.min(minutos(j.horaFim), HORA_FIM * 60)
    return { top: ((ini - HORA_INICIO * 60) / 60) * ALTURA_HORA, height: Math.max(((fim - ini) / 60) * ALTURA_HORA, 18) }
  }

  return (
    <Cartao>
      <CabecalhoCartao
        titulo="Disponibilidade semanal"
        descricao={
          p.disponibilidades.length
            ? `${plural(p.disponibilidades.length, 'janela')} em ${plural(diasComJanela, 'dia')} · ${Math.round((totalMinutos / 60) * 10) / 10}h por semana`
            : 'Nenhuma janela cadastrada'
        }
        acoes={
          p.ativo && (
          <Botao tamanho="sm" icone={<Plus />} onClick={() => setAberto(true)}>
            <span className={s.somenteTelaLarga}>Adicionar janela</span>
          </Botao>
          )
        }
      />
      <div className={s.rolagem}>
        <div className={s.semana}>
          <div />
          {diasSemana.map((d, i) => (
            <div key={d.valor} className={cn(s.diaNome, i === indiceHoje && s.diaNomeHoje)}>
              {d.curto}
              {i === indiceHoje && <span className="sr-only"> (hoje)</span>}
            </div>
          ))}

          <div className={s.horas} style={{ height: (HORA_FIM - HORA_INICIO) * ALTURA_HORA }} aria-hidden>
            {horas.map((h) => (
              <span key={h} className={cn(s.hora, 'tabular')} style={{ top: (h - HORA_INICIO) * ALTURA_HORA }}>
                {String(h).padStart(2, '0')}h
              </span>
            ))}
          </div>

          {diasSemana.map((d, i) => (
            <div key={d.valor} className={cn(s.diaColuna, i === 6 && s.diaColunaUltima, i === indiceHoje && s.diaColunaHoje)}>
              {horas.slice(0, -1).map((h) => (
                <div key={h} className={s.linhaHora} style={{ height: ALTURA_HORA }} aria-hidden />
              ))}
              <div className={s.linhaFim} aria-hidden />
              {janelasDoDia(p, d.valor).map((j) => (
                <div
                  key={j.id}
                  title={`${d.rotulo}, ${j.horaInicio} às ${j.horaFim}`}
                  className={cn(s.janela, 'tabular')}
                  style={posicao(j)}
                >
                  <span className="sr-only">{d.rotulo}, </span>
                  {j.horaInicio} a <wbr />
                  {j.horaFim}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      {aberto && <NovaJanela p={p} aoFechar={fechar} aoConcluir={aoAlterar} />}
    </Cartao>
  )
}

function NovaJanela({ p, aoFechar, aoConcluir }: { p: ProfissionalSaude; aoFechar: () => void; aoConcluir: () => void }) {
  const avisar = useAviso()
  const envio = useAcao()
  const formId = useId()
  const [dia, setDia] = useState<DiaSemana>('SEGUNDA')
  const [inicio, setInicio] = useState('08:00')
  const [fim, setFim] = useState('12:00')

  const completo = Boolean(inicio && fim)
  const invertido = completo && minutos(fim) <= minutos(inicio)
  const sobrepostas =
    completo && !invertido
      ? janelasDoDia(p, dia).filter((j) => conflitaCom({ inicio: minutos(inicio), fim: minutos(fim) }, { inicio: minutos(j.horaInicio), fim: minutos(j.horaFim) }))
      : []
  const valido = completo && !invertido
  const rotuloDia = diasSemana.find((d) => d.valor === dia)!

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (!valido) return
    envio.executar(async () => {
      await api.adicionarDisponibilidade(p.id, { diaSemana: dia, horaInicio: inicio, horaFim: fim })
      avisar({ titulo: 'Janela de disponibilidade adicionada', descricao: `${rotuloDia.rotulo}, das ${inicio} às ${fim}.` })
      aoFechar()
      aoConcluir()
    })
  }

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo="Adicionar janela de disponibilidade"
      descricao={`Horário em que ${p.nome} atende, toda semana.`}
      rodape={
        <>
          <Botao variante="fantasma" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao variante="primario" type="submit" form={formId} disabled={!valido} carregando={envio.enviando}>
            Adicionar janela
          </Botao>
        </>
      }
    >
      <form id={formId} onSubmit={enviar} noValidate className={s.formulario}>
        <div className={s.campos}>
          <Campo rotulo="Dia da semana" obrigatorio className={s.campoLargo}>
            {(props) => (
              <Selecao {...props} value={dia} onChange={(e) => setDia(e.target.value as DiaSemana)}>
                {diasSemana.map((d) => (
                  <option key={d.valor} value={d.valor}>
                    {d.rotulo}
                  </option>
                ))}
              </Selecao>
            )}
          </Campo>
          <Campo rotulo="Início" obrigatorio erro={!inicio ? 'Informe o horário de início' : undefined}>
            {(props) => <Entrada {...props} type="time" mono value={inicio} onChange={(e) => setInicio(e.target.value)} />}
          </Campo>
          <Campo rotulo="Fim" obrigatorio erro={!fim ? 'Informe o horário de fim' : invertido ? 'O fim precisa ser depois do início' : undefined}>
            {(props) => <Entrada {...props} type="time" mono value={fim} onChange={(e) => setFim(e.target.value)} />}
          </Campo>
        </div>

        {sobrepostas.length > 0 && (
          <Alerta tom="warn" titulo="Sobrepõe uma janela existente">
            {rotuloDia.rotulo} já tem janela das {sobrepostas.map((j) => `${j.horaInicio} às ${j.horaFim}`).join(' e das ')}. A API recusa janelas sobrepostas no mesmo dia (409).
          </Alerta>
        )}
        <ErroApi erro={envio.erro} />
      </form>
    </Modal>
  )
}

function Encaminhamentos({ ctx, nomeDoPaciente, aoAlterar }: { ctx: Contexto; nomeDoPaciente: (id: number) => string; aoAlterar: () => void }) {
  const [aberto, setAberto] = useState(false)
  const fechar = useCallback(() => setAberto(false), [])
  const lista = ctx.encaminhamentos
  return (
    <Cartao>
      <CabecalhoCartao
        titulo="Encaminhamentos"
        icone={<Forward />}
        descricao={lista.length ? `${plural(lista.length, 'paciente encaminhado', 'pacientes encaminhados')} a especialistas` : 'O clínico geral encaminha pacientes para especialistas.'}
        acoes={
          ctx.p.ativo && (
            <Botao tamanho="sm" icone={<Plus />} onClick={() => setAberto(true)}>
              <span className={s.somenteTelaLarga}>Encaminhar paciente</span>
            </Botao>
          )
        }
      />
      {lista.length === 0 ? (
        <p className={s.semInternacoes}>Nenhum encaminhamento registrado.</p>
      ) : (
        <ul className={s.procedimentos}>
          {lista.map((e, n) => (
            <li key={`${e.pacienteId}-${e.especialidade}-${n}`} className={s.procedimento}>
              <strong>
                <Link to={`/pacientes/${e.pacienteId}`} className={s.linkContato}>
                  {nomeDoPaciente(e.pacienteId)}
                </Link>
              </strong>
              <span>Para {especialidades[e.especialidade].rotulo.toLowerCase()} · {e.motivo}</span>
            </li>
          ))}
        </ul>
      )}
      {aberto && <NovoEncaminhamento ctx={ctx} aoFechar={fechar} aoConcluir={aoAlterar} />}
    </Cartao>
  )
}

function NovoEncaminhamento({ ctx, aoFechar, aoConcluir }: { ctx: Contexto; aoFechar: () => void; aoConcluir: () => void }) {
  const avisar = useAviso()
  const envio = useAcao()
  const formId = useId()
  const [pacienteId, setPacienteId] = useState('')
  const [especialidade, setEspecialidade] = useState<Especialidade>('CARDIOLOGIA')
  const [motivo, setMotivo] = useState('')
  const [tentou, setTentou] = useState(false)
  const erros = {
    paciente: !pacienteId ? 'Escolha o paciente' : undefined,
    motivo: !motivo.trim() ? 'Descreva o motivo do encaminhamento' : undefined,
  }

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    setTentou(true)
    if (erros.paciente || erros.motivo) return
    envio.executar(async () => {
      await api.encaminhar(ctx.p.id, { pacienteId: Number(pacienteId), especialidade, motivo: motivo.trim() })
      avisar({ titulo: 'Paciente encaminhado', descricao: `Encaminhamento para ${especialidades[especialidade].rotulo.toLowerCase()} gravado pela API.` })
      aoFechar()
      aoConcluir()
    })
  }

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo="Encaminhar paciente"
      descricao={`${ctx.p.nome} encaminha o paciente para atendimento especializado.`}
      rodape={
        <>
          <Botao variante="fantasma" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao variante="primario" type="submit" form={formId} icone={<Forward />} carregando={envio.enviando}>
            Encaminhar
          </Botao>
        </>
      }
    >
      <form id={formId} onSubmit={enviar} noValidate className={s.formulario}>
        <div className={s.campos}>
          <Campo rotulo="Paciente" obrigatorio erro={tentou ? erros.paciente : undefined} className={s.campoLargo}>
            {(props) => (
              <Selecao {...props} value={pacienteId} onChange={(e) => setPacienteId(e.target.value)}>
                <option value="" disabled>
                  Escolha…
                </option>
                {ctx.pacientes.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.nome}
                  </option>
                ))}
              </Selecao>
            )}
          </Campo>
          <Campo rotulo="Especialidade" obrigatorio className={s.campoLargo}>
            {(props) => (
              <Selecao {...props} value={especialidade} onChange={(e) => setEspecialidade(e.target.value as Especialidade)}>
                {(Object.keys(especialidades) as Especialidade[])
                  .filter((x) => x !== 'CLINICA_GERAL')
                  .map((x) => (
                    <option key={x} value={x}>
                      {especialidades[x].rotulo}
                    </option>
                  ))}
              </Selecao>
            )}
          </Campo>
          <Campo rotulo="Motivo" obrigatorio erro={tentou ? erros.motivo : undefined} className={s.campoLargo}>
            {(props) => <AreaTexto {...props} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: sopro cardíaco a investigar" />}
          </Campo>
        </div>
        <ErroApi erro={envio.erro} />
      </form>
    </Modal>
  )
}
