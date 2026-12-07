import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { BedDouble, CalendarDays, CalendarPlus, FileClock, Pencil, Scissors, Stethoscope } from 'lucide-react'
import { Abas, Alerta, BotaoLink, CabecalhoCartao, CabecalhoPagina, Cartao, CorpoCartao, EstadoVazio, ListaDefinicao, Pagina, Pilulas, Selo } from '@/ds'
import { Horario, diasInternado, nomeEspecialidade } from '@/componentes/dominio'
import { NaoEncontrada } from '@/app/NaoEncontrada'
import { Pulseira } from '@/componentes/Pulseira'
import { CpfProtegido } from '@/componentes/CpfProtegido'
import { CargaDaPagina } from '@/componentes/ErroApi'
import { api } from '@/api/vitalis'
import { useCarregar } from '@/api/useCarregar'
import type { Atendimento, Consulta, Internacao, Paciente, ProfissionalSaude, Quarto } from '@/tipos/dominio'
import { hoje } from '@/lib/datas'
import { diaDaSemanaCurto, formatarData, formatarDataHora, formatarDataLonga, formatarTelefone, partesDoEndereco, plural, relativo } from '@/lib/formato'
import { modalidades, situacaoAtendimento } from '@/lib/rotulos'
import { cn } from '@/lib/cn'
import s from './DetalhePaciente.module.css'

type Aba = 'geral' | 'historico'
type TipoEvento = 'consulta' | 'internacao' | 'cirurgia'

interface Contexto {
  paciente: Paciente
  consultas: Consulta[]
  internacoes: Internacao[]
  historico: Atendimento[]
  profissionais: ProfissionalSaude[]
  quartos: Quarto[]
}

const tipoDoAtendimento = (a: Atendimento): TipoEvento => (a.modalidade === 'INTERNACAO' ? 'internacao' : a.modalidade === 'CIRURGIA' ? 'cirurgia' : 'consulta')

export function DetalhePaciente() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const carga = useCarregar(async (): Promise<Contexto> => {
    const pacienteId = Number(id)
    const [paciente, consultas, internacoes, historico, profissionais, quartos] = await Promise.all([
      api.paciente(pacienteId),
      api.consultas({ pacienteId }),
      api.internacoes({ pacienteId }),
      api.historicoPaciente(pacienteId),
      api.profissionais(),
      api.todosOsQuartos(),
    ])
    return { paciente, consultas, internacoes, historico, profissionais, quartos }
  }, [id])

  if (carga.erro?.status === 404) return <NaoEncontrada titulo="Paciente não encontrado" voltarPara="/pacientes" voltarRotulo="Voltar aos pacientes" />
  if (!carga.dados) return <CargaDaPagina erro={carga.erro} />

  const ctx = carga.dados
  const paciente = ctx.paciente
  const aba: Aba = params.get('aba') === 'historico' ? 'historico' : 'geral'
  const internacao = ctx.internacoes.find((i) => i.status === 'ATIVA')
  const quarto = internacao && ctx.quartos.find((q) => q.id === internacao.quartoId)

  return (
    <Pagina>
      <CabecalhoPagina
        migalhas={[{ rotulo: 'Pacientes', para: '/pacientes' }, { rotulo: paciente.nome }]}
        antes={<Pulseira paciente={paciente} quarto={quarto?.numero} />}
        acoes={
          <>
            <BotaoLink to={`/pacientes/${paciente.id}/editar`} icone={<Pencil />}>
              {paciente.ativo ? 'Editar' : 'Editar ou reativar'}
            </BotaoLink>
            {paciente.ativo && !internacao && (
              <BotaoLink to={`/internacoes/nova?pacienteId=${paciente.id}`} icone={<BedDouble />}>
                Internar
              </BotaoLink>
            )}
            {paciente.ativo && (
              <BotaoLink to={`/consultas/nova?pacienteId=${paciente.id}`} variante="primario" icone={<CalendarPlus />}>
                Agendar consulta
              </BotaoLink>
            )}
          </>
        }
      />

      <Abas<Aba>
        rotulo="Seções do paciente"
        className={s.abas}
        valor={aba}
        aoMudar={(a) => setParams(a === 'geral' ? {} : { aba: a }, { replace: true })}
        opcoes={[
          { valor: 'geral', rotulo: 'Visão geral' },
          { valor: 'historico', rotulo: 'Histórico médico', contagem: ctx.historico.length },
        ]}
      />

      {aba === 'geral' ? <VisaoGeral ctx={ctx} /> : <Historico ctx={ctx} />}
    </Pagina>
  )
}

function VisaoGeral({ ctx }: { ctx: Contexto }) {
  const p = ctx.paciente
  const internacao = ctx.internacoes.find((i) => i.status === 'ATIVA')
  const quarto = internacao && ctx.quartos.find((q) => q.id === internacao.quartoId)
  const proximas = ctx.consultas
    .filter((c) => (c.status === 'AGENDADA' || c.status === 'CONFIRMADA') && c.data >= hoje())
    .sort((a, b) => `${a.data}${a.horario}`.localeCompare(`${b.data}${b.horario}`))
  const concluidas = ctx.consultas.filter((c) => c.status === 'CONCLUIDA')
  const agora = `${hoje()}T23:59`
  const recentes = ctx.historico.filter((h) => h.inicio <= agora).slice(0, 4)
  const endereco = partesDoEndereco(p.endereco)
  const profissional = (id: number) => ctx.profissionais.find((x) => x.id === id)

  return (
    <div className={s.visaoGeral}>
      <div className={s.coluna}>
        {!p.ativo && (
          <Alerta tom="warn" titulo="Cadastro desativado">
            O paciente não aparece nas buscas e não pode ser agendado. O histórico continua disponível (RN6). Para reativar, abra Editar.
          </Alerta>
        )}
        {internacao && (
          <Alerta
            tom="info"
            titulo={`Internado no quarto ${quarto?.numero ?? internacao.quartoId} há ${plural(diasInternado(internacao), 'dia')}`}
            acao={
              <BotaoLink to={`/internacoes/${internacao.id}`} tamanho="sm">
                Ver internação
              </BotaoLink>
            }
          >
            {internacao.motivo} · alta prevista {relativo(internacao.dataPrevistaAlta)} ({formatarData(internacao.dataPrevistaAlta)})
          </Alerta>
        )}

        <Cartao>
          <CabecalhoCartao titulo="Próximas consultas" icone={<CalendarDays />} />
          {proximas.length === 0 ? (
            <EstadoVazio
              className={s.vazioCompacto}
              icone={<CalendarDays />}
              titulo="Nenhuma consulta agendada"
              acao={
                p.ativo && (
                  <BotaoLink to={`/consultas/nova?pacienteId=${p.id}`} tamanho="sm" icone={<CalendarPlus />}>
                    Agendar consulta
                  </BotaoLink>
                )
              }
            />
          ) : (
            <ul className={s.lista}>
              {proximas.map((c) => {
                const prof = profissional(c.profissionalId)
                return (
                  <li key={c.id}>
                    <Link to={`/consultas/${c.id}`} className={s.consulta}>
                      <div className={s.dia}>
                        <span className={s.diaSemana}>{diaDaSemanaCurto(c.data)}</span>
                        <span className={s.diaNumero}>{c.data.slice(8)}</span>
                      </div>
                      <div className={s.texto}>
                        <p className={s.consultaMotivo}>{c.motivo}</p>
                        <p className={s.linhaSecundaria}>{prof ? `${prof.nome} · ${nomeEspecialidade(prof)}` : `Profissional ${c.profissionalId}`}</p>
                      </div>
                      <div className={s.quando}>
                        <Horario c={c} />
                        <p className={s.quandoRelativo}>{relativo(c.data)}</p>
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </Cartao>

        <Cartao>
          <CabecalhoCartao
            titulo="Atendimentos recentes"
            icone={<FileClock />}
            acoes={
              <BotaoLink to="?aba=historico" variante="fantasma" tamanho="sm">
                Histórico completo
              </BotaoLink>
            }
          />
          {recentes.length === 0 ? (
            <EstadoVazio className={s.vazioCompacto} icone={<FileClock />} titulo="Nenhum atendimento até hoje" />
          ) : (
            <ul className={s.lista}>
              {recentes.map((h) => (
                <li key={`${h.modalidade}-${h.id}`} className={s.itemRecente}>
                  <LinhaEvento atendimento={h} ctx={ctx} />
                </li>
              ))}
            </ul>
          )}
        </Cartao>
      </div>

      <div className={s.coluna}>
        <Cartao>
          <CabecalhoCartao titulo="Resumo" />
          <CorpoCartao className={s.resumo}>
            {[
              [concluidas.length, 'consultas concluídas'],
              [ctx.internacoes.length, 'internações'],
              [proximas.length, 'agendadas'],
            ].map(([n, r]) => (
              <div key={r} className={s.resumoItem}>
                <p className={s.resumoNumero}>{n}</p>
                <p className={s.resumoRotulo}>{r}</p>
              </div>
            ))}
          </CorpoCartao>
        </Cartao>
        <Cartao>
          <CabecalhoCartao titulo="Dados pessoais" />
          <CorpoCartao>
            <ListaDefinicao
              colunas={1}
              itens={[
                { rotulo: 'CPF', valor: <CpfProtegido cpf={p.cpf} /> },
                { rotulo: 'Data de nascimento', valor: `${formatarDataLonga(p.dataNascimento)} · ${p.idade} anos` },
                { rotulo: 'Telefone', valor: formatarTelefone(p.telefone) },
                { rotulo: 'E-mail', valor: p.email },
              ]}
            />
          </CorpoCartao>
        </Cartao>
        <Cartao>
          <CabecalhoCartao titulo="Endereço" />
          <CorpoCartao className={s.endereco}>
            {endereco.bairro ? (
              <>
                <p>
                  {endereco.logradouro}, {endereco.numero}
                  {endereco.complemento && ` · ${endereco.complemento}`}
                </p>
                <p className={s.enderecoBairro}>
                  {endereco.bairro} · {endereco.cidade}
                  {endereco.uf && `/${endereco.uf}`}
                </p>
              </>
            ) : (
              <p>{p.endereco || 'Não informado'}</p>
            )}
          </CorpoCartao>
        </Cartao>
      </div>
    </div>
  )
}

function descricaoDoAtendimento(a: Atendimento, ctx: Contexto) {
  const tipo = tipoDoAtendimento(a)
  if (tipo === 'consulta') {
    const c = ctx.consultas.find((x) => x.id === a.id)
    return { para: `/consultas/${a.id}`, titulo: c?.motivo ?? modalidades[a.modalidade], nota: c?.observacoes ?? null, consulta: c }
  }
  if (tipo === 'internacao') {
    const i = ctx.internacoes.find((x) => x.id === a.id)
    return { para: `/internacoes/${a.id}`, titulo: i?.motivo ?? modalidades.INTERNACAO, nota: i?.observacoes ?? null, internacao: i }
  }
  return { para: '/procedimentos', titulo: modalidades.CIRURGIA, nota: null }
}

function SeloAtendimento({ situacao }: { situacao: string }) {
  const { rotulo, tom } = situacaoAtendimento(situacao)
  return <Selo tom={tom}>{rotulo}</Selo>
}

function LinhaEvento({ atendimento: a, ctx }: { atendimento: Atendimento; ctx: Contexto }) {
  const info = descricaoDoAtendimento(a, ctx)
  const quarto = info.internacao && ctx.quartos.find((q) => q.id === info.internacao!.quartoId)
  return (
    <Link to={info.para} className={s.evento}>
      <IconeEvento tipo={tipoDoAtendimento(a)} />
      <div className={s.texto}>
        <p className={s.eventoTitulo}>{info.titulo}</p>
        <p className={s.linhaSecundaria}>
          {formatarData(a.inicio.slice(0, 10))} · {info.internacao ? `${plural(diasInternado(info.internacao), 'dia')} · quarto ${quarto?.numero ?? info.internacao.quartoId}` : a.profissionalNome}
        </p>
      </div>
      <SeloAtendimento situacao={a.situacao} />
    </Link>
  )
}

function IconeEvento({ tipo }: { tipo: TipoEvento }) {
  return (
    <span data-tom={tipo === 'consulta' ? 'info' : tipo === 'cirurgia' ? 'warn' : 'brand'} className={s.iconeEvento} aria-hidden>
      {tipo === 'consulta' ? <Stethoscope /> : tipo === 'cirurgia' ? <Scissors /> : <BedDouble />}
    </span>
  )
}

type FiltroHistorico = 'tudo' | TipoEvento

function Historico({ ctx }: { ctx: Contexto }) {
  const [filtro, setFiltro] = useState<FiltroHistorico>('tudo')
  const eventos = ctx.historico
  const visiveis = eventos.filter((e) => filtro === 'tudo' || tipoDoAtendimento(e) === filtro)
  const porAno = visiveis.reduce<Record<string, Atendimento[]>>((acc, e) => {
    const ano = e.inicio.slice(0, 4)
    ;(acc[ano] ??= []).push(e)
    return acc
  }, {})
  const contar = (t: TipoEvento) => eventos.filter((e) => tipoDoAtendimento(e) === t).length

  return (
    <div className={s.historico}>
      <div>
        <Pilulas<FiltroHistorico>
          rotulo="Filtrar histórico"
          className={s.filtros}
          valor={filtro}
          aoMudar={setFiltro}
          opcoes={[
            { valor: 'tudo', rotulo: 'Tudo', contagem: eventos.length },
            { valor: 'consulta', rotulo: 'Consultas', contagem: contar('consulta') },
            { valor: 'internacao', rotulo: 'Internações', contagem: contar('internacao') },
            { valor: 'cirurgia', rotulo: 'Cirurgias', contagem: contar('cirurgia') },
          ]}
        />
        {visiveis.length === 0 ? (
          <Cartao>
            <EstadoVazio icone={<FileClock />} titulo="Sem atendimentos registrados" descricao="Consultas, internações e cirurgias aparecem aqui assim que são registradas." />
          </Cartao>
        ) : (
          Object.entries(porAno)
            .sort(([a], [b]) => b.localeCompare(a))
            .map(([ano, lista]) => (
              <section key={ano} className={s.ano}>
                <h2 className={s.anoTitulo}>{ano}</h2>
                <ol className={s.linhaTempo}>
                  {lista.map((e) => (
                    <ItemHistorico key={`${e.modalidade}-${e.id}`} atendimento={e} ctx={ctx} />
                  ))}
                </ol>
              </section>
            ))
        )}
      </div>
      <aside>
        <Alerta tom="info" titulo="O histórico vem da API">
          Lista de GET /pacientes/{ctx.paciente.id}/historico, do mais recente ao mais antigo. Nada é apagado: atendimentos cancelados continuam aqui com o status correspondente (RN6).
        </Alerta>
      </aside>
    </div>
  )
}

function ItemHistorico({ atendimento: a, ctx }: { atendimento: Atendimento; ctx: Contexto }) {
  const info = descricaoDoAtendimento(a, ctx)
  const tipo = tipoDoAtendimento(a)
  const futuro = a.inicio.slice(0, 10) > hoje()
  const quarto = info.internacao && ctx.quartos.find((q) => q.id === info.internacao!.quartoId)
  const fim = a.fim ? formatarDataHora(a.fim) : 'em curso'
  const meta =
    tipo === 'internacao'
      ? `${formatarDataHora(a.inicio)} até ${fim} · quarto ${quarto?.numero ?? info.internacao?.quartoId ?? ''} · ${a.profissionalNome}`
      : `${formatarDataHora(a.inicio)} · ${a.profissionalNome}${a.localReservado ? ` · sala ${a.localReservado}` : ''} · ${modalidades[a.modalidade]}`

  return (
    <li className={s.itemHistorico}>
      <span className={s.marcador}>
        <IconeEvento tipo={tipo} />
      </span>
      <Cartao className={cn(s.cartaoEvento, futuro && s.futuro)}>
        <div className={s.eventoCabecalho}>
          <div className={s.eventoInfo}>
            <p className={s.eventoTipo}>
              {tipo === 'consulta' ? 'Consulta' : tipo === 'internacao' ? 'Internação' : 'Cirurgia'}
              {futuro && ' · agendada'}
            </p>
            <Link to={info.para} className={s.eventoLink}>
              {info.titulo}
            </Link>
            <p className={s.eventoMeta}>{meta}</p>
          </div>
          <SeloAtendimento situacao={a.situacao} />
        </div>
        {info.nota && <p className={s.nota}>{info.nota}</p>}
      </Cartao>
    </li>
  )
}
