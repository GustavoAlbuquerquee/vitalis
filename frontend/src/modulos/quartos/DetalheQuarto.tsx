import { useCallback, useId, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { Archive, BedDouble, DoorOpen, History, Lock, LockOpen, Pencil, Plus, Wrench } from 'lucide-react'
import {
  Alerta,
  Botao,
  BotaoLink,
  BotaoSegurar,
  CabecalhoCartao,
  CabecalhoPagina,
  Cartao,
  CorpoCartao,
  EstadoVazio,
  Etiqueta,
  Linha,
  ListaDefinicao,
  Modal,
  Pagina,
  PontosOcupacao,
  Segmentado,
  Tabela,
  Td,
  Th,
  useAviso,
} from '@/ds'
import { Pessoa, SeloInternacao, SeloQuarto, diasInternado } from '@/componentes/dominio'
import { CargaDaPagina, ErroApi } from '@/componentes/ErroApi'
import { api } from '@/api/vitalis'
import { useAcao, useCarregar } from '@/api/useCarregar'
import { NaoEncontrada } from '@/app/NaoEncontrada'
import type { BloqueioQuarto, Internacao, Quarto } from '@/tipos/dominio'
import { formatarData, formatarDataHora, plural, relativo } from '@/lib/formato'
import { hoje } from '@/lib/datas'
import { situacaoQuarto, tiposQuarto } from '@/lib/rotulos'
import { cn } from '@/lib/cn'
import { CamposQuarto, validarQuarto, type DadosFormularioQuarto } from './CamposQuarto'
import s from './DetalheQuarto.module.css'

type ModalAberto = 'bloquear' | 'liberar' | 'editar' | 'desativar' | null

export function DetalheQuarto() {
  const { id } = useParams()
  const carga = useCarregar(() => Promise.all([api.quarto(Number(id)), api.internacoes({ quartoId: Number(id) })]), [id])

  if (carga.erro?.status === 404) return <NaoEncontrada titulo="Quarto não encontrado" voltarPara="/quartos" voltarRotulo="Voltar aos quartos" />
  if (!carga.dados) return <CargaDaPagina erro={carga.erro} />
  const [quarto, historico] = carga.dados
  return <Ficha key={quarto.id} quarto={quarto} historico={historico} recarregar={carga.recarregar} />
}

function Ficha({ quarto, historico, recarregar }: { quarto: Quarto; historico: Internacao[]; recarregar: () => void }) {
  const [modal, setModal] = useState<ModalAberto>(null)
  const fechar = useCallback(() => setModal(null), [])

  const passagens = [...historico].sort((a, b) => b.dataEntrada.localeCompare(a.dataEntrada))
  const ativas = passagens.filter((i) => i.status === 'ATIVA')
  const vagasLivres = Math.max(0, quarto.capacidadeMaxima - ativas.length)
  const bloqueado = Boolean(quarto.bloqueio) || !quarto.ativo

  return (
    <Pagina>
      <CabecalhoPagina
        migalhas={[{ rotulo: 'Quartos', para: '/quartos' }, { rotulo: `Quarto ${quarto.numero}` }]}
        titulo={
          <>
            Quarto <span className={s.numeroTitulo}>{quarto.numero}</span>
          </>
        }
        descricao={
          <span className={s.descricaoLinha}>
            <Etiqueta>{tiposQuarto[quarto.tipo].rotulo}</Etiqueta>
            <span>{quarto.andar}º andar</span>
            <SeloQuarto situacao={quarto.situacao} />
          </span>
        }
        acoes={
          quarto.ativo && (
            <>
              <Botao variante="fantasma" icone={<Archive />} onClick={() => setModal('desativar')}>
                Desativar
              </Botao>
              <Botao icone={<Pencil />} onClick={() => setModal('editar')}>
                Editar
              </Botao>
              {quarto.bloqueio ? (
                <Botao variante="primario" icone={<LockOpen />} onClick={() => setModal('liberar')}>
                  Liberar quarto
                </Botao>
              ) : (
                <Botao icone={<Wrench />} onClick={() => setModal('bloquear')}>
                  Colocar em manutenção
                </Botao>
              )}
            </>
          )
        }
      />

      {!quarto.ativo && (
        <Alerta tom="warn" titulo="Quarto desativado" className={s.avisoDesativado}>
          Não recebe internações nem transferências e saiu do mapa de quartos. O histórico continua aqui e o número {quarto.numero} segue reservado.
        </Alerta>
      )}

      <div className={s.colunas}>
        <div className={s.coluna}>
          <Cartao>
            <CabecalhoCartao
              titulo="Ocupação"
              icone={<BedDouble />}
              descricao={`${quarto.ocupacaoAtual} de ${quarto.capacidadeMaxima} ${quarto.capacidadeMaxima === 1 ? 'vaga ocupada' : 'vagas ocupadas'}${bloqueado ? ' · quarto bloqueado' : ''}`}
              acoes={<PontosOcupacao ocupacao={quarto.ocupacaoAtual} capacidade={quarto.capacidadeMaxima} situacao={quarto.situacao} />}
            />
            <CorpoCartao>
              <ul className={s.vagas}>
                {ativas.map((i, n) => (
                  <li key={i.id} className={s.celula}>
                    <VagaOcupada internacao={i} posicao={n + 1} />
                  </li>
                ))}
                {Array.from({ length: vagasLivres }, (_, n) => (
                  <li key={`livre-${n}`} className={s.celula}>
                    <VagaLivre quarto={quarto} posicao={ativas.length + n + 1} />
                  </li>
                ))}
              </ul>
            </CorpoCartao>
          </Cartao>

          <Cartao className={s.historico}>
            <CabecalhoCartao titulo="Histórico de ocupação" icone={<History />} descricao="Todas as internações que passaram por este quarto. Nada é apagado (RN6)." />
            {passagens.length === 0 ? (
              <EstadoVazio icone={<History />} titulo="Nenhuma internação neste quarto" descricao="Quando alguém for internado aqui, a passagem fica registrada nesta lista." />
            ) : (
              <Tabela>
                <caption className="sr-only">Histórico de ocupação do quarto {quarto.numero}</caption>
                <thead>
                  <tr>
                    <Th scope="col">Paciente</Th>
                    <Th scope="col">Entrada</Th>
                    <Th scope="col">Saída</Th>
                    <Th scope="col">Status</Th>
                  </tr>
                </thead>
                <tbody>
                  {passagens.map((i) => (
                    <Linha key={i.id} para={`/internacoes/${i.id}`}>
                      <Td className={s.celulaPaciente}>
                        <Link to={`/internacoes/${i.id}`} className={s.linkPaciente} aria-label={`Internação de ${i.paciente.nome}`}>
                          <Pessoa nome={i.paciente.nome} tamanho="sm" detalhe={i.motivo} />
                        </Link>
                      </Td>
                      <Td className={cn(s.celulaData, 'tabular')}>{formatarDataHora(i.dataEntrada)}</Td>
                      <Td className={cn(s.celulaData, 'tabular')}>
                        {i.dataEfetivaAlta ? formatarDataHora(i.dataEfetivaAlta) : <span className={s.semSaida}>{i.status === 'ATIVA' ? 'em curso' : 'sem registro'}</span>}
                      </Td>
                      <Td>
                        <SeloInternacao status={i.status} />
                      </Td>
                    </Linha>
                  ))}
                </tbody>
              </Tabela>
            )}
          </Cartao>
        </div>

        <aside className={s.coluna} aria-label="Ficha do quarto">
          <Cartao>
            <CabecalhoCartao titulo="Ficha" icone={<DoorOpen />} />
            <CorpoCartao>
              <ListaDefinicao
                itens={[
                  { rotulo: 'Número', valor: quarto.numero, mono: true },
                  { rotulo: 'Andar', valor: `${quarto.andar}º` },
                  { rotulo: 'Tipo', valor: tiposQuarto[quarto.tipo].rotulo },
                  { rotulo: 'Capacidade máxima', valor: plural(quarto.capacidadeMaxima, 'paciente') },
                  { rotulo: 'Ocupação atual', valor: `${quarto.ocupacaoAtual} de ${quarto.capacidadeMaxima}` },
                  { rotulo: 'Vagas', valor: bloqueado ? `0 · ${situacaoQuarto[quarto.situacao].rotulo.toLowerCase()}` : quarto.vagasDisponiveis },
                ]}
              />
            </CorpoCartao>
          </Cartao>
          <Alerta titulo="A situação é recalculada a cada internação e alta">
            Ocupação é contada a partir das internações ativas, nunca digitada, e o quarto nunca passa da capacidade máxima (RN5). Só manutenção, interdição e desativação são decisões administrativas.
          </Alerta>
        </aside>
      </div>

      {modal === 'bloquear' && <ModalBloquear quarto={quarto} aoFechar={fechar} aoConcluir={recarregar} />}
      {modal === 'liberar' && <ModalLiberar quarto={quarto} aoFechar={fechar} aoConcluir={recarregar} />}
      {modal === 'editar' && <ModalEditar quarto={quarto} aoFechar={fechar} aoConcluir={recarregar} />}
      {modal === 'desativar' && <ModalDesativar quarto={quarto} aoFechar={fechar} aoConcluir={recarregar} />}
    </Pagina>
  )
}

function VagaOcupada({ internacao: i, posicao }: { internacao: Internacao; posicao: number }) {
  const dias = diasInternado(i)
  const dia = hoje()
  const atrasada = i.dataPrevistaAlta < dia
  return (
    <Link to={`/internacoes/${i.id}`} className={s.vaga}>
      <p className={s.vagaRotulo}>Vaga {posicao}</p>
      <Pessoa nome={i.paciente.nome} detalhe={i.motivo} />
      <div className={s.vagaRodape}>
        <span className={cn(s.dias, 'tabular')}>{dias === 0 ? 'entrou hoje' : `${plural(dias, 'dia')} internado`}</span>
        <span data-tom={atrasada ? 'danger' : i.dataPrevistaAlta === dia ? 'warn' : undefined} className={cn(s.alta, 'tabular')}>
          Alta {atrasada ? `atrasada (${formatarData(i.dataPrevistaAlta)})` : relativo(i.dataPrevistaAlta)}
        </span>
      </div>
    </Link>
  )
}

function VagaLivre({ quarto, posicao }: { quarto: Quarto; posicao: number }) {
  const bloqueado = Boolean(quarto.bloqueio) || !quarto.ativo
  return (
    <div className={s.vagaLivre}>
      <p className={s.vagaRotulo}>Vaga {posicao}</p>
      {bloqueado ? (
        <>
          <p className={s.livreTitulo}>
            <Lock aria-hidden />
            Bloqueada
          </p>
          <p className={s.livreNota}>Quarto {situacaoQuarto[quarto.situacao].rotulo.toLowerCase()}: não recebe pacientes.</p>
        </>
      ) : (
        <>
          <p className={s.livreTitulo}>Vaga livre</p>
          <BotaoLink to={`/internacoes/nova?quartoId=${quarto.id}`} variante="fantasma" tamanho="sm" icone={<Plus />} className={s.internarAqui}>
            Internar aqui
          </BotaoLink>
        </>
      )}
    </div>
  )
}

interface ModalProps {
  quarto: Quarto
  aoFechar: () => void
  aoConcluir: () => void
}

function ModalBloquear({ quarto, aoFechar, aoConcluir }: ModalProps) {
  const avisar = useAviso()
  const envio = useAcao()
  const idForm = useId()
  const [bloqueio, setBloqueio] = useState<BloqueioQuarto>('MANUTENCAO')
  const temPacientes = quarto.ocupacaoAtual > 0

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    if (temPacientes) return
    envio.executar(async () => {
      await api.alterarSituacaoQuarto(quarto.id, bloqueio)
      avisar({ titulo: bloqueio === 'MANUTENCAO' ? 'Quarto em manutenção' : 'Quarto interditado', descricao: `O quarto ${quarto.numero} deixou de receber internações.` })
      aoFechar()
      aoConcluir()
    })
  }

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo={`Bloquear o quarto ${quarto.numero}`}
      descricao="Um quarto bloqueado deixa de receber internações até ser liberado."
      rodape={
        <>
          <Botao onClick={aoFechar}>Cancelar</Botao>
          <Botao type="submit" form={idForm} variante={bloqueio === 'INTERDITADO' ? 'perigo' : 'primario'} icone={<Lock />} disabled={temPacientes} carregando={envio.enviando}>
            {bloqueio === 'MANUTENCAO' ? 'Colocar em manutenção' : 'Interditar'}
          </Botao>
        </>
      }
    >
      <form id={idForm} onSubmit={enviar} noValidate className={s.formulario}>
        <div className={s.grupo}>
          <span className={s.grupoRotulo}>Situação</span>
          <Segmentado
            rotulo="Situação do bloqueio"
            valor={bloqueio}
            aoMudar={setBloqueio}
            className={s.segmentado}
            opcoes={[
              { valor: 'MANUTENCAO', rotulo: situacaoQuarto.MANUTENCAO.rotulo },
              { valor: 'INTERDITADO', rotulo: situacaoQuarto.INTERDITADO.rotulo },
            ]}
          />
        </div>
        {temPacientes && (
          <Alerta tom="danger" titulo="Há pacientes internados neste quarto">
            {plural(quarto.ocupacaoAtual, 'internação ativa', 'internações ativas')} no quarto {quarto.numero}. Transfira os pacientes ou registre as altas antes de bloqueá-lo: a API recusa a mudança (409).
          </Alerta>
        )}
        <ErroApi erro={envio.erro} />
      </form>
    </Modal>
  )
}

function ModalLiberar({ quarto, aoFechar, aoConcluir }: ModalProps) {
  const avisar = useAviso()
  const envio = useAcao()
  const livres = quarto.capacidadeMaxima - quarto.ocupacaoAtual
  const liberar = () =>
    envio.executar(async () => {
      await api.alterarSituacaoQuarto(quarto.id, 'DISPONIVEL')
      avisar({ titulo: 'Quarto liberado', descricao: `O quarto ${quarto.numero} voltou a receber internações.` })
      aoFechar()
      aoConcluir()
    })
  return (
    <Modal
      aberto
      largura="sm"
      aoFechar={aoFechar}
      titulo={`Liberar o quarto ${quarto.numero}?`}
      descricao={
        <>
          Hoje em {situacaoQuarto[quarto.situacao].rotulo.toLowerCase()}. Ao liberar, o quarto volta a receber internações e a situação passa a ser derivada da ocupação:{' '}
          {plural(livres, 'vaga')} {livres === 1 ? 'fica disponível' : 'ficam disponíveis'}.
        </>
      }
      rodape={
        <>
          <Botao onClick={aoFechar}>Cancelar</Botao>
          <Botao variante="primario" icone={<LockOpen />} onClick={liberar} carregando={envio.enviando}>
            Liberar quarto
          </Botao>
        </>
      }
    >
      <ErroApi erro={envio.erro} />
    </Modal>
  )
}

function ModalEditar({ quarto, aoFechar, aoConcluir }: ModalProps) {
  const avisar = useAviso()
  const envio = useAcao()
  const idForm = useId()
  const [dados, setDados] = useState<DadosFormularioQuarto>({
    numero: quarto.numero,
    andar: String(quarto.andar),
    capacidade: String(quarto.capacidadeMaxima),
    tipo: quarto.tipo,
  })
  const [tentou, setTentou] = useState(false)
  const ocupado = quarto.ocupacaoAtual > 0
  const erros = validarQuarto(dados)
  const mostrar = tentou ? erros : {}

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    setTentou(true)
    if (ocupado || Object.values(erros).some(Boolean)) return
    envio.executar(async () => {
      const salvo = await api.editarQuarto(quarto.id, { numero: dados.numero.trim(), andar: Number(dados.andar), capacidadeMaxima: Number(dados.capacidade), tipo: dados.tipo })
      avisar({ titulo: 'Quarto atualizado', descricao: `Quarto ${salvo.numero}: ${tiposQuarto[salvo.tipo].rotulo.toLowerCase()} com ${plural(salvo.capacidadeMaxima, 'leito')}.` })
      aoFechar()
      aoConcluir()
    })
  }

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo={`Editar o quarto ${quarto.numero}`}
      descricao="Número, andar, tipo e capacidade. A situação continua calculada pela ocupação."
      rodape={
        <>
          <Botao onClick={aoFechar}>Cancelar</Botao>
          <Botao type="submit" form={idForm} variante="primario" icone={<Pencil />} disabled={ocupado} carregando={envio.enviando}>
            Salvar alterações
          </Botao>
        </>
      }
    >
      <form id={idForm} onSubmit={enviar} noValidate className={s.formularioQuarto}>
        <CamposQuarto dados={dados} aoMudar={(campo, valor) => setDados((d) => ({ ...d, [campo]: valor }))} erros={mostrar} />
        {ocupado && (
          <Alerta tom="danger" titulo="Quarto com internação ativa">
            Registre a alta, a transferência ou o cancelamento de {plural(quarto.ocupacaoAtual, 'internação ativa', 'internações ativas')} antes de editar: a API recusa a alteração (409 QUARTO_OCUPADO).
          </Alerta>
        )}
        <ErroApi erro={envio.erro} />
      </form>
    </Modal>
  )
}

function ModalDesativar({ quarto, aoFechar, aoConcluir }: ModalProps) {
  const avisar = useAviso()
  const envio = useAcao()
  const ocupado = quarto.ocupacaoAtual > 0
  const confirmar = () =>
    envio.executar(async () => {
      await api.desativarQuarto(quarto.id)
      avisar({ titulo: 'Quarto desativado', descricao: `O quarto ${quarto.numero} saiu do mapa. O histórico foi mantido.` })
      aoFechar()
      aoConcluir()
    })

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo={`Desativar o quarto ${quarto.numero}?`}
      descricao="Desativação lógica: o quarto não é apagado, porque o histórico de internações aponta para ele."
      rodape={
        <>
          <Botao onClick={aoFechar}>Voltar</Botao>
          <BotaoSegurar key={envio.falhas} icone={<Archive />} disabled={ocupado || envio.enviando} feito="Quarto desativado" aoConfirmar={confirmar}>
            Segure para desativar
          </BotaoSegurar>
        </>
      }
    >
      <div className={s.formulario}>
        {ocupado ? (
          <Alerta tom="danger" titulo="Há pacientes internados neste quarto">
            Registre a alta ou a transferência de {plural(quarto.ocupacaoAtual, 'internação ativa', 'internações ativas')} antes de desativar: a API recusa (409 QUARTO_OCUPADO).
          </Alerta>
        ) : (
          <Alerta titulo="O que acontece ao desativar">
            <ul className={s.consequencias}>
              <li>O quarto sai do mapa, da lista de quartos disponíveis e dos indicadores de ocupação.</li>
              <li>Internações e transferências para ele passam a ser recusadas.</li>
              <li>O histórico continua acessível e o número {quarto.numero} segue reservado.</li>
            </ul>
          </Alerta>
        )}
        <ErroApi erro={envio.erro} />
      </div>
    </Modal>
  )
}
