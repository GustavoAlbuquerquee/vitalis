import { useCallback, useId, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Ban, CheckCheck, Play, Scissors } from 'lucide-react'
import {
  Alerta,
  AreaTexto,
  Botao,
  BotaoSegurar,
  CabecalhoCartao,
  CabecalhoPagina,
  Campo,
  Cartao,
  CorpoCartao,
  Entrada,
  EstadoVazio,
  Modal,
  Pagina,
  Pilulas,
  Selecao,
  Tabela,
  Td,
  Th,
  useAviso,
} from '@/ds'
import { SeloProcedimento } from '@/componentes/dominio'
import { ErroApi, EstadoDaCarga } from '@/componentes/ErroApi'
import { api } from '@/api/vitalis'
import { comoErroApi } from '@/api/http'
import { useAcao, useCarregar } from '@/api/useCarregar'
import { hhmm, hoje, isoData, somarDias } from '@/lib/datas'
import { formatarDataHora, plural } from '@/lib/formato'
import { statusProcedimento } from '@/lib/rotulos'
import { cn } from '@/lib/cn'
import type { Paciente, ProcedimentoCirurgico, ProfissionalSaude, StatusProcedimento } from '@/tipos/dominio'
import s from './Procedimentos.module.css'

type Filtro = StatusProcedimento | 'TODOS'

function agora(): string {
  const d = new Date()
  return `${isoData(d)}T${hhmm(d.getHours() * 60 + d.getMinutes())}`
}

export function Procedimentos() {
  const carga = useCarregar(() => Promise.all([api.procedimentos(), api.pacientes(), api.profissionais({ tipo: 'CIRURGIAO' })]), [])
  const [filtro, setFiltro] = useState<Filtro>('TODOS')
  const [concluir, setConcluir] = useState<ProcedimentoCirurgico>()
  const [cancelar, setCancelar] = useState<ProcedimentoCirurgico>()
  const fechar = useCallback(() => {
    setConcluir(undefined)
    setCancelar(undefined)
  }, [])

  const [procedimentos, pacientes, cirurgioes] = carga.dados ?? [[], [], []]
  const ordenados = [...procedimentos].sort((a, b) => (a.dataHoraEfetiva ?? a.dataHoraPrevista).localeCompare(b.dataHoraEfetiva ?? b.dataHoraPrevista))
  const visiveis = ordenados.filter((p) => filtro === 'TODOS' || p.status === filtro)
  const contar = (st: StatusProcedimento) => procedimentos.filter((p) => p.status === st).length

  return (
    <Pagina>
      <CabecalhoPagina titulo="Cirurgias" descricao="Procedimentos cirúrgicos gravados pela API. Conflitos de cirurgião, paciente e sala são recusados pelo servidor." />

      <div className={s.pilha}>
        <Cartao className={s.pilha}>
          <CabecalhoCartao titulo="Procedimentos" descricao="Em ordem de horário. As ações seguem a situação de cada procedimento." />
          <CorpoCartao className={s.pilha}>
            <Pilulas<Filtro>
              rotulo="Filtrar por situação"
              valor={filtro}
              aoMudar={setFiltro}
              opcoes={[
                { valor: 'TODOS', rotulo: 'Todos', contagem: procedimentos.length },
                ...(Object.keys(statusProcedimento) as StatusProcedimento[]).map((st) => ({ valor: st as Filtro, rotulo: statusProcedimento[st].rotulo, contagem: contar(st) })),
              ]}
            />
          </CorpoCartao>
          {!carga.dados ? (
            <CorpoCartao>
              <EstadoDaCarga erro={carga.erro} carregando />
            </CorpoCartao>
          ) : visiveis.length === 0 ? (
            <EstadoVazio icone={<Scissors />} titulo="Nenhum procedimento nesta situação" descricao="Agende pelo formulário abaixo ou troque o filtro." />
          ) : (
            <Tabela>
              <thead>
                <tr>
                  <Th>Início</Th>
                  <Th>Paciente</Th>
                  <Th>Cirurgião</Th>
                  <Th>Procedimento</Th>
                  <Th>Sala</Th>
                  <Th>Situação</Th>
                  <Th>Ações</Th>
                </tr>
              </thead>
              <tbody>
                {visiveis.map((p) => (
                  <tr key={p.id}>
                    <Td className={s.mono}>
                      {formatarDataHora(p.dataHoraEfetiva ?? p.dataHoraPrevista)}
                      <p className={s.secundario}>{p.dataHoraEfetiva ? 'efetivo' : `previsto · ${p.duracaoMinutos} min`}</p>
                    </Td>
                    <Td>
                      <Link to={`/pacientes/${p.pacienteId}`}>{p.pacienteNome}</Link>
                    </Td>
                    <Td>
                      <Link to={`/profissionais/${p.cirurgiaoId}`}>{p.cirurgiaoNome}</Link>
                    </Td>
                    <Td>
                      {p.descricao}
                      <p className={s.secundario}>{p.tipoCirurgia}</p>
                    </Td>
                    <Td className={s.mono}>{p.salaCirurgica}</Td>
                    <Td>
                      <SeloProcedimento status={p.status} />
                    </Td>
                    <Td>
                      <AcoesDoProcedimento p={p} aoConcluir={() => setConcluir(p)} aoCancelar={() => setCancelar(p)} aoAlterar={carga.recarregar} />
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Tabela>
          )}
        </Cartao>

        <div className={cn(s.grade, s.duas)}>
          <NovoProcedimento pacientes={pacientes} cirurgioes={cirurgioes.filter((c) => c.ativo)} aoConcluir={carga.recarregar} />

          <Cartao>
            <CabecalhoCartao titulo="Como funciona" icone={<Scissors />} />
            <CorpoCartao className={s.pilha}>
              <Alerta titulo="Ciclo de um procedimento">
                <ul className={s.lista}>
                  <li>Agendado: reserva o cirurgião, o paciente e a sala pela duração informada.</li>
                  <li>Em andamento: começa com Iniciar, registrando a hora efetiva.</li>
                  <li>Concluído: registra a hora de término e as observações pós-operatórias.</li>
                  <li>Cancelado: libera a reserva. Procedimento concluído não pode ser cancelado.</li>
                </ul>
              </Alerta>
              <p className={s.secundario}>
                {plural(contar('AGENDADO'), 'agendado')} · {contar('EM_ANDAMENTO')} em andamento · {plural(contar('CONCLUIDO'), 'concluído')}
              </p>
            </CorpoCartao>
          </Cartao>
        </div>

      </div>

      {concluir && <ModalConcluir p={concluir} aoFechar={fechar} aoConcluir={carga.recarregar} />}
      {cancelar && <ModalCancelar p={cancelar} aoFechar={fechar} aoConcluir={carga.recarregar} />}
    </Pagina>
  )
}

function AcoesDoProcedimento({ p, aoConcluir, aoCancelar, aoAlterar }: { p: ProcedimentoCirurgico; aoConcluir: () => void; aoCancelar: () => void; aoAlterar: () => void }) {
  const avisar = useAviso()
  const [enviando, setEnviando] = useState(false)
  const iniciar = async () => {
    setEnviando(true)
    try {
      await api.iniciarProcedimento(p.id, agora())
      avisar({ titulo: 'Procedimento iniciado', descricao: `${p.descricao}, sala ${p.salaCirurgica}.` })
      aoAlterar()
    } catch (falha) {
      const erro = comoErroApi(falha)
      avisar({ tom: 'danger', titulo: 'Não foi possível iniciar', descricao: erro.mensagem })
    } finally {
      setEnviando(false)
    }
  }
  if (p.status === 'CONCLUIDO' || p.status === 'CANCELADO') return <span className={s.secundario}>Encerrado</span>
  return (
    <div className={s.acoesLinha}>
      {p.status === 'AGENDADO' && (
        <Botao tamanho="sm" variante="primario" icone={<Play />} onClick={iniciar} carregando={enviando}>
          Iniciar
        </Botao>
      )}
      {p.status === 'EM_ANDAMENTO' && (
        <Botao tamanho="sm" variante="primario" icone={<CheckCheck />} onClick={aoConcluir}>
          Concluir
        </Botao>
      )}
      <Botao tamanho="sm" variante="fantasma" icone={<Ban />} onClick={aoCancelar}>
        Cancelar
      </Botao>
    </div>
  )
}

function NovoProcedimento({ pacientes, cirurgioes, aoConcluir }: { pacientes: Paciente[]; cirurgioes: ProfissionalSaude[]; aoConcluir: () => void }) {
  const avisar = useAviso()
  const envio = useAcao()
  const [dados, setDados] = useState({
    pacienteId: '',
    cirurgiaoId: '',
    descricao: '',
    tipoCirurgia: 'Eletiva',
    salaCirurgica: 'SC-01',
    duracaoMinutos: '60',
    dataHora: `${somarDias(hoje(), 1)}T14:00`,
    observacoes: '',
  })
  const mudar = (campo: keyof typeof dados, valor: string) => setDados((d) => ({ ...d, [campo]: valor }))

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    envio.executar(async () => {
      const criado = await api.agendarProcedimento({
        pacienteId: Number(dados.pacienteId),
        cirurgiaoId: Number(dados.cirurgiaoId),
        descricao: dados.descricao.trim(),
        tipoCirurgia: dados.tipoCirurgia.trim(),
        salaCirurgica: dados.salaCirurgica.trim(),
        duracaoMinutos: Number(dados.duracaoMinutos),
        dataHoraPrevista: `${dados.dataHora}:00`,
        observacoesPreOperatorias: dados.observacoes.trim() || undefined,
      })
      avisar({ titulo: 'Procedimento agendado', descricao: `${criado.descricao}, sala ${criado.salaCirurgica} em ${formatarDataHora(criado.dataHoraPrevista)}.` })
      setDados((d) => ({ ...d, descricao: '', observacoes: '' }))
      aoConcluir()
    })
  }

  return (
    <Cartao>
      <CabecalhoCartao titulo="Agendar procedimento" descricao="Só cirurgiões ativos. A sala não pode estar reservada no período." icone={<Scissors />} />
      <CorpoCartao>
        <form onSubmit={enviar} className={s.pilha}>
          <Campo rotulo="Paciente" obrigatorio>
            {(p) => (
              <Selecao {...p} required value={dados.pacienteId} onChange={(e) => mudar('pacienteId', e.target.value)}>
                <option value="">Selecione</option>
                {pacientes.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.nome}
                  </option>
                ))}
              </Selecao>
            )}
          </Campo>
          <Campo rotulo="Cirurgião responsável" obrigatorio>
            {(p) => (
              <Selecao {...p} required value={dados.cirurgiaoId} onChange={(e) => mudar('cirurgiaoId', e.target.value)}>
                <option value="">Selecione</option>
                {cirurgioes.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.nome}
                    {x.tipo === 'CIRURGIAO' ? ` (${x.areaCirurgica})` : ''}
                  </option>
                ))}
              </Selecao>
            )}
          </Campo>
          <Campo rotulo="Descrição" obrigatorio>
            {(p) => <Entrada {...p} required value={dados.descricao} onChange={(e) => mudar('descricao', e.target.value)} placeholder="Ex.: apendicectomia videolaparoscópica" />}
          </Campo>
          <div className={cn(s.grade, s.duas)}>
            <Campo rotulo="Sala cirúrgica" obrigatorio>
              {(p) => <Entrada {...p} mono required value={dados.salaCirurgica} onChange={(e) => mudar('salaCirurgica', e.target.value)} />}
            </Campo>
            <Campo rotulo="Tipo" obrigatorio>
              {(p) => <Entrada {...p} required value={dados.tipoCirurgia} onChange={(e) => mudar('tipoCirurgia', e.target.value)} />}
            </Campo>
            <Campo rotulo="Início previsto" obrigatorio>
              {(p) => <Entrada {...p} type="datetime-local" mono required value={dados.dataHora} onChange={(e) => mudar('dataHora', e.target.value)} />}
            </Campo>
            <Campo rotulo="Duração (min)" obrigatorio>
              {(p) => <Entrada {...p} type="number" mono min={1} max={1440} required value={dados.duracaoMinutos} onChange={(e) => mudar('duracaoMinutos', e.target.value)} />}
            </Campo>
          </div>
          <Campo rotulo="Observações pré-operatórias">
            {(p) => <AreaTexto {...p} value={dados.observacoes} onChange={(e) => mudar('observacoes', e.target.value)} />}
          </Campo>
          <ErroApi erro={envio.erro} />
          <div className={s.acoes}>
            <Botao type="submit" variante="primario" carregando={envio.enviando}>
              Agendar procedimento
            </Botao>
          </div>
        </form>
      </CorpoCartao>
    </Cartao>
  )
}

interface ModalProps {
  p: ProcedimentoCirurgico
  aoFechar: () => void
  aoConcluir: () => void
}

function ModalConcluir({ p, aoFechar, aoConcluir }: ModalProps) {
  const avisar = useAviso()
  const envio = useAcao()
  const idForm = useId()
  const [fim, setFim] = useState(agora)
  const [observacoes, setObservacoes] = useState('')
  const anterior = Boolean(p.dataHoraEfetiva) && fim < p.dataHoraEfetiva!

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    envio.executar(async () => {
      await api.concluirProcedimento(p.id, fim, observacoes.trim() || undefined)
      avisar({ titulo: 'Procedimento concluído', descricao: `${p.descricao}, sala ${p.salaCirurgica} liberada.` })
      aoFechar()
      aoConcluir()
    })
  }

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo="Concluir procedimento"
      descricao={`${p.descricao} · ${p.pacienteNome}. Iniciado em ${p.dataHoraEfetiva ? formatarDataHora(p.dataHoraEfetiva) : 'horário não registrado'}.`}
      rodape={
        <>
          <Botao onClick={aoFechar}>Voltar</Botao>
          <Botao type="submit" form={idForm} variante="primario" icone={<CheckCheck />} disabled={!fim} carregando={envio.enviando}>
            Concluir procedimento
          </Botao>
        </>
      }
    >
      <form id={idForm} onSubmit={enviar} noValidate className={s.pilha}>
        <Campo rotulo="Término" obrigatorio>
          {(props) => <Entrada {...props} type="datetime-local" mono value={fim} onChange={(e) => setFim(e.target.value)} />}
        </Campo>
        {anterior && (
          <Alerta tom="warn" titulo="Término antes do início">
            A API recusa conclusão anterior ao início (400).
          </Alerta>
        )}
        <Campo rotulo="Observações pós-operatórias">
          {(props) => <AreaTexto {...props} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />}
        </Campo>
        <ErroApi erro={envio.erro} />
      </form>
    </Modal>
  )
}

function ModalCancelar({ p, aoFechar, aoConcluir }: ModalProps) {
  const avisar = useAviso()
  const envio = useAcao()
  const confirmar = () =>
    envio.executar(async () => {
      await api.cancelarProcedimento(p.id)
      avisar({ titulo: 'Procedimento cancelado', descricao: `A reserva da sala ${p.salaCirurgica} foi liberada.` })
      aoFechar()
      aoConcluir()
    })
  return (
    <Modal
      aberto
      largura="sm"
      aoFechar={aoFechar}
      titulo="Cancelar procedimento?"
      descricao={`${p.descricao} · ${p.pacienteNome} · ${formatarDataHora(p.dataHoraEfetiva ?? p.dataHoraPrevista)}. O registro continua no histórico com a situação Cancelado.`}
      rodape={
        <>
          <Botao onClick={aoFechar}>Voltar</Botao>
          <BotaoSegurar key={envio.falhas} icone={<Ban />} disabled={envio.enviando} feito="Procedimento cancelado" aoConfirmar={confirmar}>
            Segure para cancelar
          </BotaoSegurar>
        </>
      }
    >
      <ErroApi erro={envio.erro} />
    </Modal>
  )
}
