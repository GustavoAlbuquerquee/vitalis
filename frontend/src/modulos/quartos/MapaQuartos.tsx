import { useCallback, useId, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { BedDouble, DoorClosed, DoorOpen, Plus, SearchX, Wrench } from 'lucide-react'
import {
  BarraProgresso,
  Botao,
  CabecalhoPagina,
  Cartao,
  EstadoVazio,
  Etiqueta,
  Metrica,
  Modal,
  Pagina,
  Pilulas,
  LeitosOcupacao,
  Selecao,
  useAviso,
} from '@/ds'
import { SeloQuarto } from '@/componentes/dominio'
import { ErroApi, EstadoDaCarga } from '@/componentes/ErroApi'
import { api } from '@/api/vitalis'
import { useAcao, useCarregar } from '@/api/useCarregar'
import type { Quarto, SituacaoQuarto, TipoQuarto } from '@/tipos/dominio'
import { plural } from '@/lib/formato'
import { situacaoQuarto, tiposQuarto } from '@/lib/rotulos'
import { cn } from '@/lib/cn'
import { CamposQuarto, validarQuarto } from './CamposQuarto'
import s from './MapaQuartos.module.css'

type FiltroSituacao = SituacaoQuarto | 'TODOS'

const situacoes = Object.keys(situacaoQuarto) as SituacaoQuarto[]
const tipos = Object.keys(tiposQuarto) as TipoQuarto[]

export function MapaQuartos() {
  const [situacao, setSituacao] = useState<FiltroSituacao>('TODOS')
  const [tipo, setTipo] = useState<TipoQuarto | ''>('')
  const [novoAberto, setNovoAberto] = useState(false)
  const fecharNovo = useCallback(() => setNovoAberto(false), [])

  const carga = useCarregar(() => Promise.all([api.todosOsQuartos(), api.internacoes({ status: 'ATIVA' })]), [])
  const [todos, ativas] = carga.dados ?? [[], []]
  const quartos = todos.filter((q) => q.ativo)
  const ocupantes = (quartoId: number) => ativas.filter((i) => i.quartoId === quartoId).map((i) => i.paciente.nome.split(' ')[0])

  const operacionais = quartos.filter((q) => !q.bloqueio)
  const capacidade = operacionais.reduce((t, q) => t + q.capacidadeMaxima, 0)
  const ocupadas = operacionais.reduce((t, q) => t + q.ocupacaoAtual, 0)
  const vagas = operacionais.reduce((t, q) => t + q.vagasDisponiveis, 0)
  const lotados = quartos.filter((q) => q.situacao === 'OCUPADO').length
  const emManutencao = quartos.filter((q) => q.situacao === 'MANUTENCAO').length
  const interditados = quartos.filter((q) => q.situacao === 'INTERDITADO').length

  const doTipo = todos.filter((q) => !tipo || q.tipo === tipo)
  const filtrados = doTipo.filter((q) => (situacao === 'TODOS' ? q.ativo : q.situacao === situacao))
  const andares = [...new Set(filtrados.map((q) => q.andar))].sort((a, b) => a - b)

  return (
    <Pagina>
      <CabecalhoPagina
        titulo="Quartos"
        descricao="Situação derivada da ocupação, nunca digitada."
        acoes={
          <Botao icone={<Plus />} onClick={() => setNovoAberto(true)}>
            Novo quarto
          </Botao>
        }
      />

      <div className={s.metricas}>
        <Metrica rotulo="Vagas livres" icone={<BedDouble />} valor={vagas} detalhe={`em ${plural(quartos.filter((q) => q.situacao === 'DISPONIVEL').length, 'quarto disponível', 'quartos disponíveis')}`} />
        <Metrica
          rotulo="Ocupação"
          icone={<DoorOpen />}
          valor={capacidade ? Math.round((ocupadas / capacidade) * 100) : 0}
          unidade="%"
          detalhe={`${ocupadas} de ${capacidade} vagas`}
        >
          <BarraProgresso valor={ocupadas} total={capacidade} />
        </Metrica>
        <Metrica rotulo="Quartos lotados" icone={<DoorClosed />} valor={lotados} detalhe={`de ${plural(operacionais.length, 'quarto operacional', 'quartos operacionais')}`} />
        <Metrica rotulo="Bloqueados" icone={<Wrench />} valor={emManutencao + interditados} detalhe={`${emManutencao} em manutenção · ${plural(interditados, 'interditado')}`} />
      </div>

      <div className={s.filtros}>
        <Pilulas
          rotulo="Filtrar por situação"
          valor={situacao}
          aoMudar={setSituacao}
          opcoes={[
            { valor: 'TODOS' as FiltroSituacao, rotulo: 'Ativos', contagem: doTipo.filter((q) => q.ativo).length },
            ...situacoes.map((sit) => ({ valor: sit as FiltroSituacao, rotulo: situacaoQuarto[sit].rotulo, contagem: doTipo.filter((q) => q.situacao === sit).length })),
          ]}
        />
        <div className={s.filtroTipo}>
          <Selecao aria-label="Filtrar por tipo de quarto" value={tipo} onChange={(e) => setTipo(e.target.value as TipoQuarto | '')}>
            <option value="">Todos os tipos</option>
            {tipos.map((t) => (
              <option key={t} value={t}>
                {tiposQuarto[t].rotulo}
              </option>
            ))}
          </Selecao>
        </div>
      </div>

      <Legenda />

      {!carga.dados ? (
        <EstadoDaCarga erro={carga.erro} carregando />
      ) : filtrados.length === 0 ? (
        <Cartao className={s.vazio}>
          <EstadoVazio
            icone={<SearchX />}
            titulo="Nenhum quarto com esses filtros"
            descricao="Troque a situação ou o tipo para ver outros quartos."
            acao={
              <Botao
                onClick={() => {
                  setSituacao('TODOS')
                  setTipo('')
                }}
              >
                Limpar filtros
              </Botao>
            }
          />
        </Cartao>
      ) : (
        <div className={s.andares}>
          {andares.map((andar) => {
            const doAndar = filtrados.filter((q) => q.andar === andar)
            const todosDoAndar = quartos.filter((q) => q.andar === andar && !q.bloqueio)
            const cap = todosDoAndar.reduce((t, q) => t + q.capacidadeMaxima, 0)
            const oc = todosDoAndar.reduce((t, q) => t + q.ocupacaoAtual, 0)
            return (
              <section key={andar} aria-labelledby={`andar-${andar}`}>
                <div className={s.andarTopo}>
                  <h2 id={`andar-${andar}`} className={s.andarTitulo}>
                    {andar}º andar
                  </h2>
                  <p className={cn(s.andarResumo, 'tabular')}>
                    {oc}/{cap} vagas ocupadas · {plural(doAndar.length, 'quarto')}
                  </p>
                </div>
                <ul className={s.grade}>
                  {doAndar.map((q) => (
                    <li key={q.id} className={s.celula}>
                      <BlocoQuarto quarto={q} ocupantes={ocupantes(q.id)} />
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}
        </div>
      )}

      {novoAberto && <ModalNovoQuarto quartos={todos} aoFechar={fecharNovo} aoConcluir={carga.recarregar} />}
    </Pagina>
  )
}

function BlocoQuarto({ quarto: q, ocupantes }: { quarto: Quarto; ocupantes: string[] }) {
  const bloqueado = Boolean(q.bloqueio) || !q.ativo
  return (
    <Link
      to={`/quartos/${q.id}`}
      className={s.bloco}
    >
      <div data-tom={situacaoQuarto[q.situacao].tom} className={s.faixa} aria-hidden />
      <div className={s.blocoCorpo}>
        <div className={s.blocoTopo}>
          <span className={cn(s.numero, 'tabular')}>
            <span className="sr-only">Quarto </span>
            {q.numero}
          </span>
          <Etiqueta>{tiposQuarto[q.tipo].rotulo}</Etiqueta>
        </div>
        <div className={s.ocupacao}>
          <LeitosOcupacao ocupacao={q.ocupacaoAtual} capacidade={q.capacidadeMaxima} situacao={q.situacao} />
          <p className={cn(s.ocupacaoTexto, 'tabular')}>
            {q.ocupacaoAtual}/{q.capacidadeMaxima} · {bloqueado ? 'sem vagas' : plural(q.vagasDisponiveis, 'vaga')}
          </p>
        </div>
        <SeloQuarto situacao={q.situacao} />
        <p className={s.ocupantes} title={ocupantes.join(', ') || undefined}>
          {ocupantes.length ? ocupantes.join(', ') : !q.ativo ? 'Quarto desativado' : bloqueado ? 'Não recebe pacientes' : 'Nenhum paciente'}
        </p>
      </div>
    </Link>
  )
}

function Legenda() {
  const itens: { rotulo: string; ocupacao: number; situacao: SituacaoQuarto }[] = [
    { rotulo: 'Vaga ocupada', ocupacao: 1, situacao: 'DISPONIVEL' },
    { rotulo: 'Vaga livre', ocupacao: 0, situacao: 'DISPONIVEL' },
    { rotulo: 'Quarto lotado', ocupacao: 1, situacao: 'OCUPADO' },
    { rotulo: 'Bloqueado', ocupacao: 0, situacao: 'MANUTENCAO' },
  ]
  return (
    <div className={s.legenda}>
      <span className={s.legendaTitulo}>Legenda</span>
      {itens.map((i) => (
        <span key={i.rotulo} className={s.legendaItem}>
          <span aria-hidden className={s.legendaPonto}>
            <LeitosOcupacao ocupacao={i.ocupacao} capacidade={1} situacao={i.situacao} />
          </span>
          {i.rotulo}
        </span>
      ))}
      <span>Um leito por vaga, visto de cima: coberto = ocupado, vazio = vaga, tracejado = quarto bloqueado.</span>
    </div>
  )
}

function ModalNovoQuarto({ quartos, aoFechar, aoConcluir }: { quartos: Quarto[]; aoFechar: () => void; aoConcluir: () => void }) {
  const avisar = useAviso()
  const envio = useAcao()
  const idForm = useId()
  const [dados, setDados] = useState({ numero: '', andar: '', capacidade: '2', tipo: 'ENFERMARIA' as TipoQuarto })
  const [tentou, setTentou] = useState(false)

  const duplicado = quartos.some((q) => q.numero === dados.numero.trim())
  const erros = validarQuarto(dados)
  const mostrar = {
    numero: duplicado ? 'Já existe um quarto com este número.' : tentou ? erros.numero : undefined,
    andar: tentou ? erros.andar : undefined,
    capacidade: tentou ? erros.capacidade : undefined,
  }

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    setTentou(true)
    if (Object.values(erros).some(Boolean)) return
    envio.executar(async () => {
      const criado = await api.cadastrarQuarto({ numero: dados.numero.trim(), andar: Number(dados.andar), capacidadeMaxima: Number(dados.capacidade), tipo: dados.tipo })
      avisar({ titulo: 'Quarto cadastrado', descricao: `Quarto ${criado.numero} com ${plural(criado.capacidadeMaxima, 'leito')}, gravado pela API.` })
      aoFechar()
      aoConcluir()
    })
  }

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo="Novo quarto"
      descricao="A situação não é informada: o quarto nasce disponível e passa a ser calculada pela ocupação."
      rodape={
        <>
          <Botao onClick={aoFechar}>Cancelar</Botao>
          <Botao type="submit" form={idForm} variante="primario" icone={<Plus />} carregando={envio.enviando}>
            Cadastrar quarto
          </Botao>
        </>
      }
    >
      <form id={idForm} onSubmit={enviar} noValidate className={s.formulario}>
        <CamposQuarto dados={dados} aoMudar={(campo, valor) => setDados((d) => ({ ...d, [campo]: valor }))} erros={mostrar} />
        <ErroApi erro={envio.erro} />
      </form>
    </Modal>
  )
}
