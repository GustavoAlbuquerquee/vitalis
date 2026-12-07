import { useCallback, useId, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ArrowLeftRight, ArrowRight, DoorOpen, History, LogOut, Stethoscope, Undo2, User } from 'lucide-react'
import {
  Alerta,
  Avatar,
  Botao,
  BotaoLink,
  BotaoSegurar,
  CabecalhoCartao,
  CabecalhoPagina,
  Campo,
  Cartao,
  CorpoCartao,
  Entrada,
  Etiqueta,
  Linha,
  ListaDefinicao,
  Modal,
  Pagina,
  PontosOcupacao,
  Selecao,
  Tabela,
  Td,
  Th,
  useAviso,
} from '@/ds'
import { Pessoa, SeloInternacao, SeloQuarto, diasInternado, nomeEspecialidade } from '@/componentes/dominio'
import { CargaDaPagina, ErroApi, EstadoDaCarga } from '@/componentes/ErroApi'
import { NaoEncontrada } from '@/app/NaoEncontrada'
import { api } from '@/api/vitalis'
import { useAcao, useCarregar } from '@/api/useCarregar'
import type { Internacao, Quarto } from '@/tipos/dominio'
import type { Tom } from '@/lib/rotulos'
import { hoje } from '@/lib/datas'
import { formatarData, formatarDataHora, formatarTelefone, plural, formatarDiaMes } from '@/lib/formato'
import { situacaoQuarto, tiposQuarto } from '@/lib/rotulos'
import { cn } from '@/lib/cn'
import { agora, prazoDaAlta } from './utilidades'
import s from './DetalheInternacao.module.css'
import { CpfProtegido } from '@/componentes/CpfProtegido'

type ModalAberto = 'alta' | 'transferir' | 'cancelar' | null

export function DetalheInternacao() {
  const { id } = useParams()
  const carga = useCarregar(async () => {
    const internacao = await api.internacao(Number(id))
    const [quarto, passagens] = await Promise.all([api.quarto(internacao.quartoId), api.internacoes({ pacienteId: internacao.pacienteId })])
    return { internacao, quarto, passagens }
  }, [id])

  if (carga.erro?.status === 404) return <NaoEncontrada titulo="Internação não encontrada" voltarPara="/internacoes" voltarRotulo="Voltar às internações" />
  if (!carga.dados) return <CargaDaPagina erro={carga.erro} />
  return <Ficha key={carga.dados.internacao.id} {...carga.dados} recarregar={carga.recarregar} />
}

function Ficha({ internacao, quarto, passagens, recarregar }: { internacao: Internacao; quarto: Quarto; passagens: Internacao[]; recarregar: () => void }) {
  const [modal, setModal] = useState<ModalAberto>(null)
  const fechar = useCallback(() => setModal(null), [])
  const paciente = internacao.paciente
  const prof = internacao.profissional
  const ativa = internacao.status === 'ATIVA'
  const dias = diasInternado(internacao)
  const [dataEntrada, horaEntrada] = internacao.dataEntrada.split('T')
  const prazo = prazoDaAlta(internacao.dataPrevistaAlta)
  const tomPrazo: Tom | undefined = prazo.atrasada ? 'danger' : internacao.dataPrevistaAlta === hoje() ? 'warn' : undefined
  const continuacao =
    internacao.status === 'TRANSFERIDA' ? passagens.find((p) => p.id !== internacao.id && p.dataEntrada === internacao.dataEfetivaAlta) : undefined

  return (
    <Pagina>
      <CabecalhoPagina
        migalhas={[{ rotulo: 'Internações', para: '/internacoes' }, { rotulo: paciente.nome }]}
        antes={<Avatar nome={paciente.nome} tamanho="lg" className={s.avatarCabecalho} />}
        titulo={paciente.nome}
        descricao={
          <span className={s.descricaoLinha}>
            <span>{internacao.motivo}</span>
            <SeloInternacao status={internacao.status} />
          </span>
        }
        acoes={
          ativa && (
            <>
              <Botao variante="fantasma" icone={<Undo2 />} onClick={() => setModal('cancelar')}>
                Cancelar internação
              </Botao>
              <Botao icone={<ArrowLeftRight />} onClick={() => setModal('transferir')}>
                Transferir
              </Botao>
              <Botao variante="primario" icone={<LogOut />} onClick={() => setModal('alta')}>
                Registrar alta
              </Botao>
            </>
          )
        }
      />

      <div className={s.colunas}>
        <div className={s.coluna}>
          {internacao.status === 'CANCELADA' && (
            <Alerta tom="danger" titulo="Internação cancelada">
              Registrada por engano e desfeita: o leito foi liberado, mas o registro continua no histórico (RN6).
            </Alerta>
          )}
          {internacao.status === 'TRANSFERIDA' && (
            <Alerta
              tom="info"
              titulo="Paciente transferido de quarto"
              acao={
                continuacao && (
                  <BotaoLink to={`/internacoes/${continuacao.id}`} tamanho="sm" iconeDireita={<ArrowRight />}>
                    Ver internação atual
                  </BotaoLink>
                )
              }
            >
              A transferência encerrou esta passagem pelo quarto {quarto.numero}
              {internacao.dataEfetivaAlta ? ` em ${formatarDataHora(internacao.dataEfetivaAlta)}` : ''} e abriu uma nova internação no quarto de destino.
            </Alerta>
          )}
          <Cartao>
            <h2 className="sr-only">Permanência</h2>
            <dl className={s.permanencia}>
              <Numero rotulo="Entrada" valor={formatarDiaMes(dataEntrada)} detalhe={`${dataEntrada.slice(0, 4)}, às ${horaEntrada}`} />
              {ativa ? (
                <Numero rotulo="Alta prevista" valor={formatarDiaMes(internacao.dataPrevistaAlta)} detalhe={prazo.texto} tomDetalhe={tomPrazo} />
              ) : (
                <Numero
                  rotulo={internacao.status === 'ALTA_CONCEDIDA' ? 'Alta efetiva' : 'Encerramento'}
                  valor={internacao.dataEfetivaAlta ? formatarDiaMes(internacao.dataEfetivaAlta.slice(0, 10)) : 'Sem registro'}
                  detalhe={`prevista ${formatarData(internacao.dataPrevistaAlta)}`}
                />
              )}
              <Numero rotulo={ativa ? 'Dias internado' : 'Permanência'} valor={dias} detalhe={dias === 1 ? 'dia' : 'dias'} />
              <Numero
                rotulo="Quarto"
                valor={
                  <Link to={`/quartos/${quarto.id}`} className={s.linkQuarto}>
                    {quarto.numero}
                  </Link>
                }
                detalhe={`${quarto.andar}º andar · ${tiposQuarto[quarto.tipo].rotulo}`}
              />
            </dl>
            {internacao.observacoes && (
              <div className={s.observacoes}>
                <p className={s.observacoesRotulo}>Observações</p>
                <p className={s.observacoesTexto}>{internacao.observacoes}</p>
              </div>
            )}
          </Cartao>

          <Cartao>
            <CabecalhoCartao titulo="Internações do paciente" icone={<History />} descricao="Cada transferência fecha uma passagem e abre outra no quarto de destino." />
            <Tabela>
              <thead>
                <tr>
                  <Th scope="col">Entrada</Th>
                  <Th scope="col">Saída</Th>
                  <Th scope="col">Motivo</Th>
                  <Th scope="col">Status</Th>
                </tr>
              </thead>
              <tbody>
                {passagens.map((p) => (
                  <Linha key={p.id} para={`/internacoes/${p.id}`} className={cn(p.id === internacao.id && s.passagemAtual)}>
                    <Td className="tabular">
                      <Link to={`/internacoes/${p.id}`}>{formatarDataHora(p.dataEntrada)}</Link>
                    </Td>
                    <Td className="tabular">{p.dataEfetivaAlta ? formatarDataHora(p.dataEfetivaAlta) : 'Em curso'}</Td>
                    <Td>{p.motivo}</Td>
                    <Td>
                      <SeloInternacao status={p.status} />
                    </Td>
                  </Linha>
                ))}
              </tbody>
            </Tabela>
          </Cartao>
        </div>

        <aside className={s.coluna} aria-label="Envolvidos na internação">
          <Cartao>
            <CabecalhoCartao titulo="Paciente" icone={<User />} />
            <CorpoCartao className={s.corpoPaciente}>
              <Pessoa nome={paciente.nome} para={`/pacientes/${paciente.id}`} detalhe={paciente.email} tamanho="lg" />
              <ListaDefinicao
                itens={[
                  { rotulo: 'CPF', valor: <CpfProtegido cpf={paciente.cpf} /> },
                  { rotulo: 'Idade', valor: `${paciente.idade} anos` },
                  { rotulo: 'Telefone', valor: formatarTelefone(paciente.telefone), mono: true },
                  { rotulo: 'Nascimento', valor: formatarData(paciente.dataNascimento) },
                ]}
              />
              <BotaoLink to={`/pacientes/${paciente.id}?aba=historico`} tamanho="sm" icone={<History />} className={s.verHistorico}>
                Ver histórico
              </BotaoLink>
            </CorpoCartao>
          </Cartao>

          <Cartao>
            <CabecalhoCartao
              titulo="Quarto"
              icone={<DoorOpen />}
              acoes={
                <BotaoLink to={`/quartos/${quarto.id}`} variante="fantasma" tamanho="sm" iconeDireita={<ArrowRight />}>
                  Abrir
                </BotaoLink>
              }
            />
            <CorpoCartao>
              <div className={s.quartoTopo}>
                <div>
                  <p className={cn(s.quartoNumero, 'tabular')}>{quarto.numero}</p>
                  <p className={s.quartoAndar}>{quarto.andar}º andar</p>
                </div>
                <div className={s.quartoSelos}>
                  <Etiqueta>{tiposQuarto[quarto.tipo].rotulo}</Etiqueta>
                  <SeloQuarto situacao={quarto.situacao} />
                </div>
              </div>
              <div className={s.quartoOcupacao}>
                <PontosOcupacao ocupacao={quarto.ocupacaoAtual} capacidade={quarto.capacidadeMaxima} situacao={quarto.situacao} />
                <span className={cn(s.quartoVagas, 'tabular')}>
                  {quarto.ocupacaoAtual}/{quarto.capacidadeMaxima} · {plural(quarto.vagasDisponiveis, 'vaga')}
                </span>
              </div>
            </CorpoCartao>
          </Cartao>

          <Cartao>
            <CabecalhoCartao titulo="Responsável" icone={<Stethoscope />} />
            <CorpoCartao>
              <Pessoa nome={prof.nome} para={`/profissionais/${prof.id}`} detalhe={nomeEspecialidade(prof)} />
              <p className={cn(s.registroProfissional, 'tabular')}>{prof.registroProfissional}</p>
            </CorpoCartao>
          </Cartao>
        </aside>
      </div>

      {modal === 'alta' && <ModalAlta internacao={internacao} quarto={quarto} aoFechar={fechar} aoConcluir={recarregar} />}
      {modal === 'transferir' && <ModalTransferir internacao={internacao} quarto={quarto} aoFechar={fechar} />}
      {modal === 'cancelar' && <ModalCancelar internacao={internacao} quarto={quarto} aoFechar={fechar} aoConcluir={recarregar} />}
    </Pagina>
  )
}

function Numero({ rotulo, valor, detalhe, tomDetalhe }: { rotulo: string; valor: ReactNode; detalhe?: ReactNode; tomDetalhe?: Tom }) {
  return (
    <div className={s.numero}>
      <dt className={s.numeroRotulo}>{rotulo}</dt>
      <dd className={cn(s.numeroValor, 'tabular')}>{valor}</dd>
      {detalhe && (
        <dd data-tom={tomDetalhe} className={s.numeroDetalhe}>
          {detalhe}
        </dd>
      )}
    </div>
  )
}

interface ModalProps {
  internacao: Internacao
  quarto: Quarto
  aoFechar: () => void
  aoConcluir: () => void
}

function ModalAlta({ internacao, quarto, aoFechar, aoConcluir }: ModalProps) {
  const avisar = useAviso()
  const envio = useAcao()
  const idForm = useId()
  const [data, setData] = useState(agora)
  const anterior = Boolean(data) && data < internacao.dataEntrada
  const invalida = !data || anterior

  const enviar = (e: FormEvent) => e.preventDefault()
  const confirmar = () =>
    envio.executar(async () => {
      await api.registrarAlta(internacao.id, data)
      avisar({ titulo: 'Alta registrada', descricao: `A vaga no quarto ${quarto.numero} foi liberada.` })
      aoFechar()
      aoConcluir()
    })

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo="Registrar alta"
      descricao={`Encerra a internação iniciada em ${formatarDataHora(internacao.dataEntrada)}.`}
      rodape={
        <>
          <Botao onClick={aoFechar}>Cancelar</Botao>
          <BotaoSegurar key={envio.falhas} variante="primario" icone={<LogOut />} disabled={invalida || envio.enviando} feito="Alta registrada" aoConfirmar={confirmar}>
            Segure para dar alta
          </BotaoSegurar>
        </>
      }
    >
      <form id={idForm} onSubmit={enviar} className={s.formulario} noValidate>
        <Campo rotulo="Data e hora da alta" obrigatorio erro={!data ? 'Informe quando a alta aconteceu.' : undefined} ajuda="Alta efetiva: quando o paciente de fato deixou o quarto.">
          {(p) => <Entrada {...p} type="datetime-local" mono value={data} min={internacao.dataEntrada} onChange={(e) => setData(e.target.value)} required />}
        </Campo>
        {anterior && (
          <Alerta tom="danger" titulo="A alta não pode ser anterior à entrada">
            A entrada foi em {formatarDataHora(internacao.dataEntrada)}. O servidor recusaria esta data (422, data de alta inválida).
          </Alerta>
        )}
        <Alerta titulo="O que acontece ao registrar a alta">
          <ul className={s.consequencias}>
            <li>A internação continua no histórico do paciente, com status Alta concedida. Nada é apagado (RN6).</li>
            <li>
              A vaga no quarto <span className={s.codigo}>{quarto.numero}</span> é liberada e a situação do quarto é recalculada (RN5).
            </li>
          </ul>
        </Alerta>
        <ErroApi erro={envio.erro} />
      </form>
    </Modal>
  )
}

function ModalCancelar({ internacao, quarto, aoFechar, aoConcluir }: ModalProps) {
  const avisar = useAviso()
  const envio = useAcao()
  const confirmar = () =>
    envio.executar(async () => {
      await api.cancelarInternacao(internacao.id)
      avisar({ titulo: 'Internação cancelada', descricao: `O leito no quarto ${quarto.numero} foi liberado.` })
      aoFechar()
      aoConcluir()
    })
  return (
    <Modal
      aberto
      largura="sm"
      aoFechar={aoFechar}
      titulo="Cancelar esta internação?"
      descricao="Use quando a internação foi registrada por engano. O leito é liberado na hora e o registro fica no histórico com status Cancelada."
      rodape={
        <>
          <Botao onClick={aoFechar}>Voltar</Botao>
          <BotaoSegurar key={envio.falhas} disabled={envio.enviando} feito="Internação cancelada" aoConfirmar={confirmar}>
            Segure para cancelar
          </BotaoSegurar>
        </>
      }
    >
      <ErroApi erro={envio.erro} />
    </Modal>
  )
}

const motivoIndisponivel = (q: Quarto) => `(${situacaoQuarto[q.situacao].rotulo.toLowerCase()})`

function ModalTransferir({ internacao, quarto, aoFechar }: Omit<ModalProps, 'aoConcluir'>) {
  const avisar = useAviso()
  const navegar = useNavigate()
  const envio = useAcao()
  const idForm = useId()
  const lista = useCarregar(() => api.quartos(), [])
  const [destinoId, setDestinoId] = useState('')
  const [tentou, setTentou] = useState(false)

  const quartos = (lista.dados ?? []).filter((q) => q.id !== quarto.id)
  const andares = [...new Set(quartos.map((q) => q.andar))].sort((a, b) => a - b)
  const destino = quartos.find((q) => q.id === Number(destinoId))
  const disponivel = (q: Quarto) => q.situacao === 'DISPONIVEL' && q.vagasDisponiveis > 0

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    setTentou(true)
    if (!destino || !disponivel(destino)) return
    envio.executar(async () => {
      const nova = await api.transferir(internacao.id, destino.id)
      avisar({ titulo: 'Paciente transferido', descricao: `Nova internação nº ${nova.id} no quarto ${destino.numero}; a vaga do ${quarto.numero} foi liberada.` })
      aoFechar()
      navegar(`/internacoes/${nova.id}`)
    })
  }

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo="Transferir de quarto"
      descricao={
        <>
          Hoje no quarto <span className={s.codigo}>{quarto.numero}</span> · {tiposQuarto[quarto.tipo].rotulo}, {quarto.andar}º andar.
        </>
      }
      rodape={
        <>
          <Botao onClick={aoFechar}>Cancelar</Botao>
          <Botao type="submit" form={idForm} variante="primario" icone={<ArrowLeftRight />} carregando={envio.enviando} disabled={Boolean(destino) && !disponivel(destino!)}>
            Transferir
          </Botao>
        </>
      }
    >
      <form id={idForm} onSubmit={enviar} className={s.formulario} noValidate>
        <EstadoDaCarga erro={lista.erro} carregando={lista.carregando} titulo="Carregando quartos…" />
        <Campo
          rotulo="Quarto de destino"
          obrigatorio
          erro={tentou && !destino ? 'Escolha o quarto para onde o paciente vai.' : undefined}
          ajuda="Quartos lotados ou bloqueados aparecem, mas não podem ser escolhidos (RN4)."
        >
          {(p) => (
            <Selecao {...p} value={destinoId} onChange={(e) => setDestinoId(e.target.value)} required>
              <option value="">Selecione um quarto…</option>
              {andares.map((andar) => (
                <optgroup key={andar} label={`${andar}º andar`}>
                  {quartos
                    .filter((q) => q.andar === andar)
                    .map((q) => (
                      <option key={q.id} value={q.id} disabled={!disponivel(q)}>
                        {q.numero} · {tiposQuarto[q.tipo].rotulo} · {disponivel(q) ? plural(q.vagasDisponiveis, 'vaga') : motivoIndisponivel(q)}
                      </option>
                    ))}
                </optgroup>
              ))}
            </Selecao>
          )}
        </Campo>

        {destino && (
          <div className={s.destino}>
            <div className={s.destinoTopo}>
              <p className={s.destinoTitulo}>
                Quarto <span className={s.codigo}>{destino.numero}</span>
                <span className={s.destinoAndar}> · {destino.andar}º andar</span>
              </p>
              <SeloQuarto situacao={destino.situacao} />
            </div>
            <div className={s.destinoOcupacao}>
              <PontosOcupacao ocupacao={destino.ocupacaoAtual} capacidade={destino.capacidadeMaxima} situacao={destino.situacao} />
              <span className="tabular">
                Capacidade {destino.capacidadeMaxima} · ocupação {destino.ocupacaoAtual} · {plural(destino.vagasDisponiveis, 'vaga')}
              </span>
            </div>
            {disponivel(destino) && (
              <p className={cn(s.destinoDepois, 'tabular')}>
                Após a transferência: {destino.ocupacaoAtual + 1}/{destino.capacidadeMaxima} no {destino.numero} e uma vaga liberada no {quarto.numero}.
              </p>
            )}
          </div>
        )}
        <ErroApi erro={envio.erro} />
      </form>
    </Modal>
  )
}
