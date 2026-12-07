import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { CalendarX, ClipboardCheck, NotebookPen, Play, UserCheck, UserX } from 'lucide-react'
import {
  Alerta,
  AreaTexto,
  Botao,
  BotaoLink,
  BotaoSegurar,
  CabecalhoCartao,
  CabecalhoPagina,
  Campo,
  Cartao,
  CorpoCartao,
  ListaDefinicao,
  Modal,
  Pagina,
  Selo,
  useAviso,
} from '@/ds'
import StatusMark from '@/ds/react-bits/StatusMark'
import { Horario, Pessoa, SeloConsulta, nomeEspecialidade } from '@/componentes/dominio'
import { CargaDaPagina, ErroApi } from '@/componentes/ErroApi'
import { CpfProtegido } from '@/componentes/CpfProtegido'
import { NaoEncontrada } from '@/app/NaoEncontrada'
import { api } from '@/api/vitalis'
import { useAcao, useCarregar } from '@/api/useCarregar'
import { transicoesPermitidas, type TransicaoConsulta } from '@/dominio/regras'
import { hoje } from '@/lib/datas'
import { diaDaSemana, formatarData, formatarDataHora, formatarDataLonga, formatarTelefone, relativo } from '@/lib/formato'
import { especialidades, modalidades, prioridades } from '@/lib/rotulos'
import type { Consulta, Paciente, ProfissionalSaude } from '@/tipos/dominio'
import { cn } from '@/lib/cn'
import s from './DetalheConsulta.module.css'

type ModalAberto = 'concluir' | 'faltou' | 'cancelar' | 'observacoes' | null

export function DetalheConsulta() {
  const { id } = useParams()
  const carga = useCarregar(async () => {
    const consulta = await api.consulta(Number(id))
    const [paciente, profissional, doPaciente] = await Promise.all([
      api.paciente(consulta.pacienteId),
      api.profissional(consulta.profissionalId),
      api.consultas({ pacienteId: consulta.pacienteId }),
    ])
    return { consulta, paciente, profissional, doPaciente }
  }, [id])

  if (carga.erro?.status === 404) return <NaoEncontrada titulo="Consulta não encontrada" voltarPara="/consultas" voltarRotulo="Voltar à agenda" />
  if (!carga.dados) return <CargaDaPagina erro={carga.erro} />
  return <Ficha key={carga.dados.consulta.id} {...carga.dados} recarregar={carga.recarregar} />
}

interface FichaProps {
  consulta: Consulta
  paciente: Paciente
  profissional: ProfissionalSaude
  doPaciente: Consulta[]
  recarregar: () => void
}

const sucesso: Record<TransicaoConsulta | 'observacoes', string> = {
  confirmar: 'Presença confirmada',
  iniciar: 'Atendimento iniciado',
  concluir: 'Consulta concluída',
  faltou: 'Falta registrada',
  cancelar: 'Consulta cancelada',
  observacoes: 'Observações registradas',
}

function Ficha({ consulta: c, paciente, profissional: prof, doPaciente, recarregar }: FichaProps) {
  const avisar = useAviso()
  const acao = useAcao()
  const [modal, setModal] = useState<ModalAberto>(null)
  const [observacoes, setObservacoes] = useState(c.observacoes ?? '')
  const emergencia = c.modalidade === 'EMERGENCIA'
  const permitidas = transicoesPermitidas(c)
  const pode = (t: TransicaoConsulta) => permitidas.includes(t)

  const anteriores = doPaciente
    .filter((x) => x.id !== c.id)
    .sort((a, b) => `${b.data}${b.horario}`.localeCompare(`${a.data}${a.horario}`))
    .slice(0, 4)

  const abrir = (m: ModalAberto) => {
    acao.limpar()
    setModal(m)
  }
  const fechar = () => setModal(null)

  const executar = (t: TransicaoConsulta | 'observacoes') =>
    acao.executar(async () => {
      if (t === 'confirmar') await api.confirmarConsulta(c.id)
      if (t === 'iniciar') await api.iniciarConsulta(c.id)
      if (t === 'concluir') await api.concluirConsulta(c.id, observacoes)
      if (t === 'faltou') await api.registrarFalta(c.id)
      if (t === 'cancelar') await api.cancelarConsulta(c.id)
      if (t === 'observacoes') await api.registrarObservacoes(c.id, observacoes.trim())
      avisar({ titulo: sucesso[t], descricao: `Consulta nº ${c.id} gravada pela API.` })
      setModal(null)
      recarregar()
    })

  const migalhaAgenda = `/consultas${c.data !== hoje() ? `?data=${c.data}` : ''}`

  return (
    <Pagina>
      <CabecalhoPagina
        migalhas={[{ rotulo: 'Agenda', para: migalhaAgenda }, { rotulo: `Consulta nº ${c.id}` }]}
        titulo={c.motivo}
        descricao={
          <span className={s.descricao}>
            <SeloConsulta status={c.status} />
            {emergencia && c.prioridade && <Selo tom={prioridades[c.prioridade].tom}>Prioridade {prioridades[c.prioridade].rotulo.toLowerCase()}</Selo>}
            <span>{modalidades[c.modalidade]}</span>
            <span>
              <span className="inicial-maiuscula">{diaDaSemana(c.data)}</span>, {formatarDataLonga(c.data)}
            </span>
            <Horario c={c} />
          </span>
        }
        acoes={
          <>
            {pode('cancelar') && (
              <Botao variante="fantasma" icone={<CalendarX />} onClick={() => abrir('cancelar')}>
                Cancelar
              </Botao>
            )}
            {pode('faltou') && (
              <Botao icone={<UserX />} onClick={() => abrir('faltou')}>
                Registrar falta
              </Botao>
            )}
            {pode('confirmar') && (
              <Botao variante="primario" icone={<UserCheck />} carregando={acao.enviando && modal === null} onClick={() => executar('confirmar')}>
                Confirmar presença
              </Botao>
            )}
            {pode('iniciar') && (
              <Botao variante="primario" icone={<Play />} carregando={acao.enviando && modal === null} onClick={() => executar('iniciar')}>
                Iniciar atendimento
              </Botao>
            )}
            {pode('concluir') && (
              <Botao variante="primario" icone={<ClipboardCheck />} onClick={() => abrir('concluir')}>
                Concluir atendimento
              </Botao>
            )}
            {c.status === 'CONCLUIDA' && (
              <Botao icone={<NotebookPen />} onClick={() => abrir('observacoes')}>
                {c.observacoes ? 'Editar observações' : 'Registrar observações'}
              </Botao>
            )}
          </>
        }
      />

      <div className={s.colunas}>
        <div className={s.pilha}>
          {modal === null && <ErroApi erro={acao.erro} />}
          {c.status === 'CANCELADA' && (
            <Alerta tom="danger" titulo="Consulta cancelada">
              O registro foi mantido no histórico do paciente (RN6). Para atendê-lo, agende uma nova consulta.
            </Alerta>
          )}
          {c.status === 'NAO_COMPARECEU' && (
            <Alerta tom="warn" titulo="O paciente não compareceu">
              O horário do profissional foi liberado e a falta fica no histórico do paciente.
            </Alerta>
          )}
          {c.status === 'AGENDADA' && c.data === hoje() && (
            <Alerta tom="info" titulo={`Consulta de hoje, às ${c.horario}`}>
              Confirme a presença quando o paciente chegar à recepção. Depois, inicie e conclua o atendimento.
            </Alerta>
          )}

          <Cartao>
            <CabecalhoCartao titulo="Andamento" descricao="Cada etapa é uma transição gravada pela API; só as transições válidas ficam disponíveis." />
            <CorpoCartao>
              <Etapas c={c} />
            </CorpoCartao>
          </Cartao>

          <Cartao>
            <CabecalhoCartao titulo="Atendimento" />
            <CorpoCartao>
              <ListaDefinicao
                colunas={3}
                itens={
                  emergencia
                    ? [
                        { rotulo: 'Chegada', valor: c.chegada ? formatarDataHora(c.chegada) : 'Sem registro' },
                        { rotulo: 'Prioridade', valor: c.prioridade ? prioridades[c.prioridade].rotulo : 'Sem registro' },
                        { rotulo: 'Modalidade', valor: modalidades[c.modalidade] },
                      ]
                    : [
                        { rotulo: 'Data', valor: `${formatarData(c.data)} (${relativo(c.data)})` },
                        { rotulo: 'Horário', valor: <Horario c={c} /> },
                        { rotulo: 'Duração', valor: `${c.duracaoMinutos} minutos` },
                        { rotulo: 'Modalidade', valor: modalidades[c.modalidade] },
                        { rotulo: 'Especialidade', valor: c.especialidade ? especialidades[c.especialidade].rotulo : 'Clínica geral' },
                      ]
                }
              />
              <div className={s.observacoes}>
                <p className={s.observacoesRotulo}>Observações médicas</p>
                {c.observacoes ? (
                  <p className={s.observacoesTexto}>{c.observacoes}</p>
                ) : (
                  <p className={s.observacoesVazio}>{c.status === 'CONCLUIDA' ? 'Sem observações registradas.' : 'Registradas na conclusão do atendimento.'}</p>
                )}
              </div>
            </CorpoCartao>
          </Cartao>
        </div>

        <div className={s.pilha}>
          <Cartao>
            <CabecalhoCartao titulo="Paciente" />
            <CorpoCartao className={s.corpoPaciente}>
              <Pessoa nome={paciente.nome} detalhe={`${paciente.idade} anos`} para={`/pacientes/${paciente.id}`} tamanho="lg" />
              <ListaDefinicao
                colunas={1}
                itens={[
                  { rotulo: 'CPF', valor: <CpfProtegido cpf={paciente.cpf} /> },
                  { rotulo: 'Telefone', valor: formatarTelefone(paciente.telefone) },
                ]}
              />
              <BotaoLink to={`/pacientes/${paciente.id}?aba=historico`} tamanho="sm" className={s.alinharInicio}>
                Ver histórico médico
              </BotaoLink>
            </CorpoCartao>
          </Cartao>
          <Cartao>
            <CabecalhoCartao titulo="Profissional responsável" />
            <CorpoCartao>
              <Pessoa nome={prof.nome} detalhe={`${nomeEspecialidade(prof)} · ${prof.registroProfissional}`} para={`/profissionais/${prof.id}`} tamanho="lg" />
            </CorpoCartao>
          </Cartao>
          {anteriores.length > 0 && (
            <Cartao>
              <CabecalhoCartao titulo="Outras consultas do paciente" />
              <ul className={s.anteriores}>
                {anteriores.map((x) => (
                  <li key={x.id}>
                    <Link to={`/consultas/${x.id}`} className={s.anterior}>
                      <div className={s.anteriorTexto}>
                        <p className={s.anteriorMotivo}>{x.motivo}</p>
                        <p className={cn(s.anteriorData, 'tabular')}>
                          {formatarData(x.data)} · {x.horario}
                        </p>
                      </div>
                      <SeloConsulta status={x.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            </Cartao>
          )}
        </div>
      </div>

      <Modal
        aberto={modal === 'concluir'}
        aoFechar={fechar}
        titulo="Concluir atendimento"
        descricao={`${paciente.nome} · iniciado ${c.iniciadoEm ? `em ${formatarDataHora(c.iniciadoEm)}` : 'agora'}`}
        largura="lg"
        rodape={
          <>
            <Botao variante="fantasma" onClick={fechar}>
              Voltar
            </Botao>
            <Botao variante="primario" icone={<ClipboardCheck />} carregando={acao.enviando} onClick={() => executar('concluir')}>
              Concluir consulta
            </Botao>
          </>
        }
      >
        <div className={s.alertas}>
          <Campo rotulo="Observações médicas" ajuda="Ficam no histórico do paciente. Podem ser registradas agora ou depois da conclusão.">
            {(p) => <AreaTexto {...p} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} className={s.campoObservacoes} placeholder="Queixa, exame físico, conduta…" />}
          </Campo>
          <ErroApi erro={acao.erro} />
        </div>
      </Modal>

      <Modal
        aberto={modal === 'observacoes'}
        aoFechar={fechar}
        titulo={c.observacoes ? 'Editar observações médicas' : 'Registrar observações médicas'}
        descricao="A API só aceita observações depois que a consulta foi concluída."
        largura="lg"
        rodape={
          <>
            <Botao variante="fantasma" onClick={fechar}>
              Voltar
            </Botao>
            <Botao variante="primario" icone={<NotebookPen />} carregando={acao.enviando} disabled={!observacoes.trim()} onClick={() => executar('observacoes')}>
              Salvar observações
            </Botao>
          </>
        }
      >
        <div className={s.alertas}>
          <Campo rotulo="Observações médicas" obrigatorio>
            {(p) => <AreaTexto {...p} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} className={s.campoObservacoes} />}
          </Campo>
          <ErroApi erro={acao.erro} />
        </div>
      </Modal>

      <Modal
        aberto={modal === 'faltou'}
        aoFechar={fechar}
        largura="sm"
        titulo="Registrar falta?"
        descricao={`A consulta fica com status "Não compareceu" e o horário de ${prof.nome.split(' ').slice(0, 2).join(' ')} é liberado.`}
        rodape={
          <>
            <Botao variante="fantasma" onClick={fechar}>
              Voltar
            </Botao>
            <Botao variante="primario" icone={<UserX />} carregando={acao.enviando} onClick={() => executar('faltou')}>
              Registrar falta
            </Botao>
          </>
        }
      >
        <ErroApi erro={acao.erro} />
      </Modal>

      <Modal
        aberto={modal === 'cancelar'}
        aoFechar={fechar}
        largura="sm"
        titulo="Cancelar consulta?"
        descricao="A consulta não é apagada: muda para Cancelada e continua no histórico (RN6)."
        rodape={
          <>
            <Botao variante="fantasma" onClick={fechar}>
              Voltar
            </Botao>
            <BotaoSegurar key={acao.falhas} feito="Consulta cancelada" aoConfirmar={() => executar('cancelar')}>
              Segure para cancelar
            </BotaoSegurar>
          </>
        }
      >
        <ErroApi erro={acao.erro} />
      </Modal>
    </Pagina>
  )
}

type EstadoEtapa = 'done' | 'pending' | 'failed'

function Etapas({ c }: { c: Consulta }) {
  const emergencia = c.modalidade === 'EMERGENCIA'
  const iniciou = Boolean(c.iniciadoEm) || c.status === 'EM_ATENDIMENTO' || c.status === 'CONCLUIDA'
  const confirmou = iniciou || c.status === 'CONFIRMADA' || c.status === 'AGUARDANDO'
  const etapas: { titulo: string; detalhe: string; estado: EstadoEtapa }[] = [
    emergencia
      ? { titulo: 'Chegada', detalhe: c.chegada ? formatarDataHora(c.chegada) : 'Sem registro', estado: 'done' }
      : { titulo: 'Agendada', detalhe: `${formatarData(c.data)} · ${c.horario}`, estado: 'done' },
  ]
  if (!emergencia && c.status !== 'CANCELADA' && c.status !== 'NAO_COMPARECEU') {
    etapas.push({ titulo: 'Presença confirmada', detalhe: confirmou ? 'Paciente na recepção' : 'Aguardando a chegada', estado: confirmou ? 'done' : 'pending' })
  }
  if (iniciou || (c.status !== 'CANCELADA' && c.status !== 'NAO_COMPARECEU')) {
    etapas.push({ titulo: 'Em atendimento', detalhe: c.iniciadoEm ? formatarDataHora(c.iniciadoEm) : 'Ainda não iniciado', estado: iniciou ? 'done' : 'pending' })
  }
  if (c.status === 'CANCELADA') etapas.push({ titulo: 'Cancelada', detalhe: 'Encerrada sem atendimento', estado: 'failed' })
  else if (c.status === 'NAO_COMPARECEU') etapas.push({ titulo: 'Não compareceu', detalhe: 'Falta registrada', estado: 'failed' })
  else etapas.push({ titulo: 'Concluída', detalhe: c.concluidoEm ? formatarDataHora(c.concluidoEm) : 'Ainda não concluída', estado: c.status === 'CONCLUIDA' ? 'done' : 'pending' })

  return (
    <ol className={s.etapas}>
      {etapas.map((e) => (
        <li key={e.titulo} className={cn(s.etapa, e.estado === 'pending' && s.etapaPendente)}>
          <StatusMark status={e.estado} size={20} color="var(--ink-3)" doneColor="var(--ok)" errorColor="var(--danger)" />
          <div>
            <p className={s.etapaTitulo}>{e.titulo}</p>
            <p className={cn(s.etapaDetalhe, 'tabular')}>{e.detalhe}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}
