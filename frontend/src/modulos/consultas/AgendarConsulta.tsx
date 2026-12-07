import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Siren, UserCheck } from 'lucide-react'
import { AreaTexto, Avatar, Botao, CabecalhoCartao, CabecalhoPagina, Campo, Cartao, CorpoCartao, Entrada, Modal, Pagina, Secao, Segmentado, Selecao, useAviso } from '@/ds'
import StatusMark from '@/ds/react-bits/StatusMark'
import { Horario, nomeEspecialidade } from '@/componentes/dominio'
import { ErroApi, EstadoDaCarga } from '@/componentes/ErroApi'
import { especialidadeDoProfissional } from '@/dominio/profissionais'
import { api } from '@/api/vitalis'
import { useAcao, useCarregar } from '@/api/useCarregar'
import { cabeNaDisponibilidade, conflitaCom, consultaOcupaAgenda, intervaloDaConsulta } from '@/dominio/regras'
import { hhmm, hoje, indiceDiaSemana, isoData, minutos, paraDate, somarDias } from '@/lib/datas'
import { diaDaSemana, formatarData, plural } from '@/lib/formato'
import { diasSemana, especialidades, prioridades } from '@/lib/rotulos'
import type { Consulta, Especialidade, Paciente, PrioridadeEmergencia, ProfissionalSaude } from '@/tipos/dominio'
import { cn } from '@/lib/cn'
import { Comprovante } from './Comprovante'
import s from './AgendarConsulta.module.css'

const DURACOES = [20, 30, 45, 60]
type Tipo = 'agendada' | 'emergencia'

const fimDoPeriodo = (data: string, horario: string, duracao: number) => {
  const fim = paraDate(`${data}T${horario}`)
  fim.setMinutes(fim.getMinutes() + duracao)
  return `${isoData(fim)}T${hhmm(fim.getHours() * 60 + fim.getMinutes())}`
}

const atuaNaArea = (p: ProfissionalSaude, area: Especialidade | '') => !area || especialidadeDoProfissional(p) === area

const nosDias = (data: string) => {
  const d = diasSemana[indiceDiaSemana(data)]
  return `${d.valor === 'SABADO' || d.valor === 'DOMINGO' ? 'aos' : 'às'} ${d.rotulo.toLowerCase()}s`
}

export function AgendarConsulta() {
  const cadastros = useCarregar(() => Promise.all([api.pacientes(), api.profissionais()]), [])
  if (!cadastros.dados)
    return (
      <Pagina>
        <CabecalhoPagina migalhas={[{ rotulo: 'Agenda', para: '/consultas' }, { rotulo: 'Agendar consulta' }]} titulo="Agendar consulta" />
        <EstadoDaCarga erro={cadastros.erro} carregando />
      </Pagina>
    )
  const [pacientes, profissionais] = cadastros.dados
  return <Formulario pacientes={pacientes.filter((p) => p.ativo)} profissionais={profissionais.filter((p) => p.ativo)} />
}

function Formulario({ pacientes, profissionais }: { pacientes: Paciente[]; profissionais: ProfissionalSaude[] }) {
  const [params] = useSearchParams()
  const navegar = useNavigate()
  const avisar = useAviso()
  const envio = useAcao()

  const sugerido = profissionais.find((p) => p.id === Number(params.get('profissionalId')))
  const [tipo, setTipo] = useState<Tipo>(params.get('modalidade') === 'EMERGENCIA' ? 'emergencia' : 'agendada')
  const [pacienteId, setPacienteId] = useState(params.get('pacienteId') ?? '')
  const [area, setArea] = useState<Especialidade | ''>(sugerido ? (especialidadeDoProfissional(sugerido) ?? '') : 'CLINICA_GERAL')
  const [profissionalId, setProfissionalId] = useState(sugerido ? String(sugerido.id) : '')
  const [data, setData] = useState(params.get('data') ?? (new Date().getHours() >= 18 ? somarDias(hoje(), 1) : hoje()))
  const [horario, setHorario] = useState(params.get('horario') ?? '')
  const [duracao, setDuracao] = useState(30)
  const [prioridade, setPrioridade] = useState<PrioridadeEmergencia>('MODERADA')
  const [motivo, setMotivo] = useState('')
  const [tentou, setTentou] = useState(false)
  const [criada, setCriada] = useState<Consulta>()

  const emergencia = tipo === 'emergencia'
  const daArea = profissionais.filter((p) => atuaNaArea(p, emergencia ? '' : area))
  const profissional = profissionais.find((p) => p.id === Number(profissionalId))
  const paciente = pacientes.find((p) => p.id === Number(pacienteId))
  const modalidade = emergencia ? 'EMERGENCIA' : area && area !== 'CLINICA_GERAL' ? 'ESPECIALIZADA' : 'ROTINA'

  const disponiveis = useCarregar(
    () =>
      !emergencia && horario
        ? api.profissionaisDisponiveis({ especialidade: area || undefined, inicio: `${data}T${horario}`, fim: fimDoPeriodo(data, horario, duracao) })
        : Promise.resolve(undefined),
    [emergencia, area, data, horario, duracao],
  )
  const livres = disponiveis.dados
  const agenda = useCarregar(
    () => (profissional && !emergencia ? api.consultas({ profissionalId: profissional.id, data }) : Promise.resolve([] as Consulta[])),
    [profissional?.id, data, emergencia],
  )
  const ocupadas = useMemo(
    () => (agenda.dados ?? []).filter(consultaOcupaAgenda).sort((a, b) => a.horario.localeCompare(b.horario)),
    [agenda.dados],
  )

  const dia = diasSemana[indiceDiaSemana(data)].valor
  const janelas = profissional?.disponibilidades.filter((j) => j.diaSemana === dia) ?? []
  const agoraMin = new Date().getHours() * 60 + new Date().getMinutes()
  const sugestoes = (profissional ? janelas : [{ horaInicio: '07:00', horaFim: '19:00' }])
    .flatMap((j) => {
      const lista: string[] = []
      for (let t = minutos(j.horaInicio); t + duracao <= minutos(j.horaFim); t += 30) lista.push(hhmm(t))
      return lista
    })
    .filter((h) => data > hoje() || (data === hoje() && minutos(h) > agoraMin))
  const livreNoSlot = (h: string) => {
    const iv = intervaloDaConsulta({ data, horario: h, duracaoMinutos: duracao })
    return !ocupadas.some((c) => conflitaCom(iv, intervaloDaConsulta(c)))
  }
  const proximoDia = profissional
    ? Array.from({ length: 14 }, (_, i) => somarDias(data, i + 1)).find((d) =>
        profissional.disponibilidades.some((j) => j.diaSemana === diasSemana[indiceDiaSemana(d)].valor),
      )
    : undefined

  const novo = horario ? intervaloDaConsulta({ data, horario, duracaoMinutos: duracao }) : undefined
  const conflito = novo && ocupadas.find((c) => conflitaCom(novo, intervaloDaConsulta(c)))
  const noPassado = data < hoje() || (data === hoje() && horario !== '' && minutos(horario) <= agoraMin)
  const naJanela = profissional && horario ? cabeNaDisponibilidade(profissional, data, horario, duracao) : undefined
  const estaLivre = profissional && livres ? livres.some((p) => p.id === profissional.id) : undefined
  const compativel = profissional ? atuaNaArea(profissional, area) : undefined

  const verificacoes: { ok: boolean | undefined; titulo: string; detalhe: ReactNode; regra: string }[] = emergencia
    ? [
        {
          ok: paciente && profissional ? true : undefined,
          titulo: 'Paciente e profissional definidos',
          detalhe: 'A emergência entra na fila assim que é registrada, com a chegada marcada pelo servidor.',
          regra: 'RN2',
        },
        {
          ok: undefined,
          titulo: 'Uma emergência aberta por paciente',
          detalhe: 'A API recusa uma nova emergência se o paciente já tem outra aguardando ou em atendimento.',
          regra: '409',
        },
      ]
    : [
        {
          ok: paciente && profissional ? true : undefined,
          titulo: 'Paciente e profissional definidos',
          detalhe: 'Toda consulta tem um paciente e um profissional responsável.',
          regra: 'RN2',
        },
        {
          ok: horario ? !noPassado : undefined,
          titulo: 'Data futura',
          detalhe: noPassado ? 'Não é possível agendar no passado.' : 'O agendamento não pode ser retroativo.',
          regra: 'RF3',
        },
        {
          ok: compativel,
          titulo: 'Profissional da área escolhida',
          detalhe:
            compativel === false
              ? `${profissional?.nome} não atua em ${area ? especialidades[area].rotulo.toLowerCase() : 'nenhuma área'}.`
              : 'Na consulta especializada, a especialidade precisa ser a do profissional.',
          regra: '422',
        },
        {
          ok: estaLivre,
          titulo: 'Profissional livre no horário',
          detalhe:
            estaLivre === false
              ? naJanela === false
                ? `${profissional?.nome} não atende neste horário ${nosDias(data)}.`
                : conflito
                  ? `Conflita com a consulta das ${conflito.horario}.`
                  : 'O profissional já tem outro atendimento neste período.'
              : 'Consultado em GET /profissionais/disponiveis: disponibilidade (RF7) e agenda sem conflito (RN3).',
          regra: 'RN3',
        },
      ]
  const bloqueado = verificacoes.some((v) => v.ok === false)
  const completo = Boolean(paciente && profissional && motivo.trim() && (emergencia || (horario && !bloqueado)))

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    setTentou(true)
    if (!completo || !paciente || !profissional) return
    envio.executar(async () => {
      const consulta = await api.agendarConsulta({
        modalidade,
        pacienteId: paciente.id,
        profissionalId: profissional.id,
        motivo: motivo.trim(),
        ...(emergencia
          ? { prioridade }
          : { data, horario, duracaoMinutos: duracao, ...(modalidade === 'ESPECIALIZADA' && area ? { especialidade: area } : {}) }),
      })
      if (emergencia) {
        avisar({ titulo: 'Emergência registrada', descricao: `Atendimento nº ${consulta.id} entrou na fila com prioridade ${prioridades[prioridade].rotulo.toLowerCase()}.` })
        navegar(`/consultas/${consulta.id}`)
      } else {
        avisar({ titulo: 'Consulta agendada', descricao: `Consulta nº ${consulta.id} gravada pela API.` })
        setCriada(consulta)
      }
    })
  }

  const concluir = () => criada && navegar(`/consultas/${criada.id}`)

  const mudarArea = (valor: Especialidade | '') => {
    setArea(valor)
    if (profissional && !atuaNaArea(profissional, valor)) setProfissionalId('')
  }

  const outros = daArea.filter((p) => !livres?.some((l) => l.id === p.id))

  return (
    <Pagina>
      <CabecalhoPagina
        migalhas={[{ rotulo: 'Agenda', para: '/consultas' }, { rotulo: emergencia ? 'Registrar emergência' : 'Agendar consulta' }]}
        titulo={emergencia ? 'Registrar emergência' : 'Agendar consulta'}
        acoes={
          <Segmentado<Tipo>
            rotulo="Tipo de atendimento"
            valor={tipo}
            aoMudar={(t) => {
              setTipo(t)
              envio.limpar()
            }}
            opcoes={[
              { valor: 'agendada', rotulo: 'Consulta agendada' },
              { valor: 'emergencia', rotulo: <><Siren /> Emergência</> },
            ]}
          />
        }
      />

      <form onSubmit={enviar} noValidate className={s.formulario}>
        <Cartao className={s.cartaoForm}>
          <Secao titulo="Quem" descricao={emergencia ? 'O paciente que chegou e o profissional que vai recebê-lo.' : 'O paciente e a área de atendimento.'}>
            <Campo rotulo="Paciente" obrigatorio erro={tentou && !paciente ? 'Escolha o paciente.' : undefined}>
              {(p) => (
                <Selecao {...p} value={pacienteId} onChange={(e) => setPacienteId(e.target.value)}>
                  <option value="">Selecione…</option>
                  {pacientes.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.nome}
                    </option>
                  ))}
                </Selecao>
              )}
            </Campo>
            {!emergencia && (
              <Campo
                rotulo="Área de atendimento"
                obrigatorio
                ajuda={modalidade === 'ESPECIALIZADA' ? 'Consulta especializada: só especialistas da área.' : 'Consulta de rotina.'}
              >
                {(p) => (
                  <Selecao {...p} value={area} onChange={(e) => mudarArea(e.target.value as Especialidade | '')}>
                    <option value="">Qualquer profissional (rotina)</option>
                    {(Object.keys(especialidades) as Especialidade[]).map((k) => (
                      <option key={k} value={k}>
                        {especialidades[k].rotulo} {k === 'CLINICA_GERAL' ? '(rotina)' : '(especializada)'}
                      </option>
                    ))}
                  </Selecao>
                )}
              </Campo>
            )}
          </Secao>

          {!emergencia && (
            <Secao titulo="Quando" descricao="Com profissional escolhido, os horários respeitam a disponibilidade e a agenda dele.">
              <Campo rotulo="Data" obrigatorio colunas={3} ajuda={<span className="inicial-maiuscula">{diaDaSemana(data)}</span>}>
                {(p) => <Entrada {...p} type="date" min={hoje()} value={data} onChange={(e) => setData(e.target.value)} />}
              </Campo>
              <Campo rotulo="Duração" obrigatorio colunas={3}>
                {(p) => (
                  <Selecao {...p} value={duracao} onChange={(e) => setDuracao(Number(e.target.value))}>
                    {DURACOES.map((d) => (
                      <option key={d} value={d}>
                        {d} minutos
                      </option>
                    ))}
                  </Selecao>
                )}
              </Campo>
              <div>
                <p className={s.rotuloHorario}>
                  Horário<span className={s.obrigatorio}>*</span>
                </p>
                {sugestoes.length === 0 ? (
                  <div className={cn(s.semHorarios, s.semHorariosAcao)}>
                    {profissional ? (janelas.length ? 'Sem horários livres neste dia.' : `${profissional.nome} não atende neste dia da semana.`) : 'Sem horários neste dia.'}
                    {proximoDia && (
                      <Botao tamanho="sm" onClick={() => (setData(proximoDia), setHorario(''))}>
                        Ir para {diaDaSemana(proximoDia)}, {formatarData(proximoDia)}
                      </Botao>
                    )}
                  </div>
                ) : (
                  <div role="radiogroup" aria-label="Horário" className={s.horarios}>
                    {sugestoes.map((h) => {
                      const ok = !profissional || livreNoSlot(h)
                      const ativo = h === horario
                      return (
                        <button
                          key={h}
                          type="button"
                          role="radio"
                          aria-checked={ativo}
                          disabled={!ok}
                          onClick={() => setHorario(h)}
                          className={cn(s.slot, ativo ? s.slotAtivo : ok ? s.slotLivre : s.slotOcupado)}
                        >
                          {h}
                        </button>
                      )
                    })}
                  </div>
                )}
                <div className={s.outroHorario}>
                  <span className={s.semQuebra}>Outro horário:</span>
                  <Entrada type="time" step={300} value={horario} onChange={(e) => setHorario(e.target.value)} aria-label="Horário manual" />
                </div>
              </div>
            </Secao>
          )}

          <Secao
            titulo="Profissional"
            descricao={
              emergencia
                ? 'Qualquer profissional ativo pode receber a emergência.'
                : horario
                  ? `Sugeridos pela API: quem está livre ${formatarData(data)} às ${horario}${area ? ` em ${especialidades[area].rotulo.toLowerCase()}` : ''}.`
                  : 'Escolha a data e o horário para ver quem está livre, ou escolha o profissional para ver os horários dele.'
            }
          >
            {!emergencia && horario && (
              <div className={s.colunaCheia}>
                <EstadoDaCarga erro={disponiveis.erro} carregando={disponiveis.carregando && !livres} titulo="Consultando profissionais disponíveis…" />
                {livres && livres.length === 0 && <p className={s.semHorarios}>Ninguém da área está livre neste horário. Tente outro horário ou outra data.</p>}
                {livres && livres.length > 0 && (
                  <div role="radiogroup" aria-label="Profissionais livres" className={s.livres}>
                    {livres.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        role="radio"
                        aria-checked={p.id === profissional?.id}
                        onClick={() => setProfissionalId(String(p.id))}
                        className={cn(s.livre, p.id === profissional?.id && s.livreAtivo)}
                      >
                        <Avatar nome={p.nome} tamanho="sm" />
                        <span className={s.livreTexto}>
                          <span className={s.livreNome}>{p.nome}</span>
                          <span className={s.livreDetalhe}>{nomeEspecialidade(p)}</span>
                        </span>
                        {p.id === profissional?.id && <UserCheck className={s.livreMarca} aria-hidden />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            <Campo
              rotulo="Profissional"
              obrigatorio
              erro={tentou && !profissional ? 'Escolha o profissional.' : undefined}
              ajuda={!emergencia && horario && livres ? `${plural(livres.length, 'profissional livre', 'profissionais livres')} neste horário.` : undefined}
            >
              {(p) => (
                <Selecao {...p} value={profissionalId} onChange={(e) => setProfissionalId(e.target.value)}>
                  <option value="">Selecione…</option>
                  {!emergencia && horario && livres ? (
                    <>
                      <optgroup label="Livres neste horário">
                        {livres.map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.nome} · {nomeEspecialidade(x)}
                          </option>
                        ))}
                      </optgroup>
                      {outros.length > 0 && (
                        <optgroup label="Ocupados ou fora da disponibilidade">
                          {outros.map((x) => (
                            <option key={x.id} value={x.id}>
                              {x.nome} · {nomeEspecialidade(x)}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </>
                  ) : (
                    daArea.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.nome} · {nomeEspecialidade(x)}
                      </option>
                    ))
                  )}
                </Selecao>
              )}
            </Campo>
            {emergencia && (
              <Campo rotulo="Classificação de prioridade" obrigatorio colunas={3}>
                {(p) => (
                  <Selecao {...p} value={prioridade} onChange={(e) => setPrioridade(e.target.value as PrioridadeEmergencia)}>
                    {(Object.keys(prioridades) as PrioridadeEmergencia[]).map((k) => (
                      <option key={k} value={k}>
                        {prioridades[k].rotulo}
                      </option>
                    ))}
                  </Selecao>
                )}
              </Campo>
            )}
          </Secao>

          <Secao titulo="Por quê" descricao="O motivo aparece na agenda e no histórico do paciente.">
            <Campo rotulo={emergencia ? 'Queixa principal' : 'Motivo da consulta'} obrigatorio erro={tentou && !motivo.trim() ? 'Descreva o motivo.' : undefined}>
              {(p) => <AreaTexto {...p} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder={emergencia ? 'Ex.: dor torácica há duas horas' : 'Ex.: dor torácica há três dias'} />}
            </Campo>
          </Secao>
        </Cartao>

        <div className={s.lateral}>
          <Cartao>
            <CabecalhoCartao titulo="Verificação" descricao="As regras de negócio, avaliadas enquanto você preenche" />
            <ul className={s.verificacoes}>
              {verificacoes.map((v) => (
                <li key={v.titulo} className={s.verificacao}>
                  <span className={s.icone} role="img" aria-label={v.ok === undefined ? 'Pendente' : v.ok ? 'Atendida' : 'Violada'}>
                    <StatusMark status={v.ok === undefined ? 'pending' : v.ok ? 'done' : 'failed'} size={18} color="var(--ink-3)" doneColor="var(--ok)" errorColor="var(--danger)" />
                  </span>
                  <div className={s.verificacaoTexto}>
                    <p className={cn(s.verificacaoTitulo, v.ok === false && s.violada)}>
                      {v.titulo}
                      <span className={s.regra}>{v.regra}</span>
                    </p>
                    <p className={s.verificacaoDetalhe}>{v.detalhe}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className={s.rodapeVerificacao}>
              <ErroApi erro={envio.erro} className={s.erroEnvio} />
              <Botao type="submit" variante="primario" className={s.botaoCheio} disabled={bloqueado} carregando={envio.enviando} icone={emergencia ? <Siren /> : undefined}>
                {emergencia ? 'Registrar emergência' : 'Agendar consulta'}
              </Botao>
              {paciente && profissional && !emergencia && horario && !bloqueado && (
                <p className={s.resumo}>
                  {formatarData(data)} às {horario} · {duracao} min
                </p>
              )}
            </div>
          </Cartao>

          {profissional && !emergencia && (
            <Cartao>
              <CabecalhoCartao titulo={`Agenda de ${profissional.nome.split(' ').slice(0, 2).join(' ')}`} descricao={formatarData(data)} />
              <CorpoCartao className={s.corpoAgenda}>
                {ocupadas.length === 0 ? (
                  <p className={s.semAtendimento}>Nenhum atendimento neste dia.</p>
                ) : (
                  <ul className={s.ocupadas}>
                    {ocupadas.map((c) => (
                      <li key={c.id} className={cn(s.ocupada, conflito?.id === c.id && s.ocupadaConflito)}>
                        <Horario c={c} className={s.ocupadaHorario} />
                        <span className={s.ocupadaPaciente}>{pacientes.find((p) => p.id === c.pacienteId)?.nome ?? `Paciente ${c.pacienteId}`}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </CorpoCartao>
            </Cartao>
          )}
        </div>
      </form>
      {criada && paciente && profissional && (
        <Modal aberto aoFechar={concluir} titulo="Consulta agendada" largura="lg" rodape={<Botao onClick={concluir}>Abrir a consulta</Botao>}>
          <Comprovante paciente={paciente} profissional={profissional} data={criada.data} horario={criada.horario} duracao={criada.duracaoMinutos ?? duracao} aoDestacar={() => window.setTimeout(concluir, 700)} />
        </Modal>
      )}
    </Pagina>
  )
}
