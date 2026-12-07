import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { ChevronLeft, ChevronRight, UserPlus, Users } from 'lucide-react'
import { BotaoIcone, BotaoLink, Busca, Cartao, CabecalhoPagina, EstadoVazio, Linha, Pagina, Pilulas, Selo, Tabela, Td, Th } from '@/ds'
import { Pessoa } from '@/componentes/dominio'
import { CpfProtegido } from '@/componentes/CpfProtegido'
import { EstadoDaCarga } from '@/componentes/ErroApi'
import { api } from '@/api/vitalis'
import { useCarregar } from '@/api/useCarregar'
import { hoje } from '@/lib/datas'
import { cidadeDoEndereco, formatarData, formatarTelefone, plural } from '@/lib/formato'
import { cn } from '@/lib/cn'
import type { Paciente } from '@/tipos/dominio'
import s from './ListaPacientes.module.css'

type Filtro = 'todos' | 'internados' | 'desativados'
const POR_PAGINA = 12

function filtroDaBusca(busca: string) {
  const termo = busca.trim()
  if (!termo) return {}
  return /^[\d.\-\s]+$/.test(termo) ? { cpf: termo.replace(/\D/g, '') } : { nome: termo }
}

export function ListaPacientes() {
  const [params, setParams] = useSearchParams()
  const busca = params.get('busca') ?? ''
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [pagina, setPagina] = useState(0)

  const pacientes = useCarregar(() => Promise.all([api.pacientes(filtroDaBusca(busca)), api.pacientes(filtroDaBusca(busca), false)]), [busca])
  const contexto = useCarregar(() => Promise.all([api.internacoes({ status: 'ATIVA' }), api.quartos(), api.consultas({ status: 'CONCLUIDA' })]), [])
  const [ativas, quartos, concluidas] = contexto.dados ?? [[], [], []]
  const [ativos, desativados] = pacientes.dados ?? [[], []]

  const montarLinha = (p: Paciente) => {
    const internacao = ativas.find((i) => i.pacienteId === p.id)
    const ultima = concluidas
      .filter((c) => c.pacienteId === p.id && c.data <= hoje())
      .sort((a, b) => `${a.data}${a.horario}`.localeCompare(`${b.data}${b.horario}`))
      .at(-1)
    return { p, internacao, quarto: internacao && quartos.find((q) => q.id === internacao.quartoId), ultima }
  }
  const linhas = ativos.map(montarLinha)

  const contagem = {
    todos: linhas.length,
    internados: linhas.filter((l) => l.internacao).length,
    desativados: desativados.length,
  }
  const filtradas = filtro === 'desativados' ? desativados.map(montarLinha) : filtro === 'internados' ? linhas.filter((l) => l.internacao) : linhas
  const paginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA))
  const atual = Math.min(pagina, paginas - 1)
  const visiveis = filtradas.slice(atual * POR_PAGINA, (atual + 1) * POR_PAGINA)

  const mudarBusca = (v: string) => {
    setPagina(0)
    setParams(v ? { busca: v } : {}, { replace: true })
  }

  return (
    <Pagina>
      <CabecalhoPagina
        titulo="Pacientes"
        descricao={busca ? `${plural(contagem.todos, 'paciente ativo encontrado', 'pacientes ativos encontrados')}` : `${plural(contagem.todos, 'paciente ativo', 'pacientes ativos')} no cadastro`}
        acoes={
          <BotaoLink to="/pacientes/novo" variante="primario" icone={<UserPlus />}>
            Novo paciente
          </BotaoLink>
        }
      />

      <div className={s.filtros}>
        <Busca valor={busca} aoMudar={mudarBusca} placeholder="Nome ou CPF" className={s.busca} aria-label="Buscar paciente por nome ou CPF" />
        <Pilulas
          rotulo="Filtrar pacientes"
          valor={filtro}
          aoMudar={(f) => (setFiltro(f), setPagina(0))}
          opcoes={[
            { valor: 'todos', rotulo: 'Ativos', contagem: contagem.todos },
            { valor: 'internados', rotulo: 'Internados', contagem: contagem.internados },
            { valor: 'desativados', rotulo: 'Desativados', contagem: contagem.desativados },
          ]}
        />
      </div>

      <EstadoDaCarga erro={pacientes.erro ?? contexto.erro} />

      <Cartao className={s.cartao}>
        {!pacientes.dados ? (
          <EstadoDaCarga carregando={pacientes.carregando} />
        ) : visiveis.length === 0 ? (
          <EstadoVazio
            icone={<Users />}
            titulo={busca ? `Nenhum paciente encontrado para “${busca}”` : 'Nenhum paciente neste filtro'}
            descricao="Confira a grafia ou busque pelos dígitos do CPF."
            acao={
              <BotaoLink to="/pacientes/novo" icone={<UserPlus />}>
                Cadastrar paciente
              </BotaoLink>
            }
          />
        ) : (
          <Tabela>
            <thead>
              <tr>
                <Th>Paciente</Th>
                <Th>CPF</Th>
                <Th className={s.direita}>Idade</Th>
                <Th>Telefone</Th>
                <Th>Cidade</Th>
                <Th>Situação</Th>
                <Th>Última consulta</Th>
              </tr>
            </thead>
            <tbody>
              {visiveis.map(({ p, internacao, quarto, ultima }) => (
                <Linha key={p.id} para={`/pacientes/${p.id}`}>
                  <Td className={s.colunaPaciente}>
                    <Pessoa nome={p.nome} detalhe={p.email} para={`/pacientes/${p.id}`} className={s.pessoa} />
                  </Td>
                  <Td className={s.dado}>
                    <CpfProtegido cpf={p.cpf} />
                  </Td>
                  <Td className={cn('tabular', s.direita, s.secundario)}>{p.idade}</Td>
                  <Td className={cn('tabular', s.dado)}>{formatarTelefone(p.telefone)}</Td>
                  <Td className={s.dado}>{cidadeDoEndereco(p.endereco) || <span className={s.apagado}>não informada</span>}</Td>
                  <Td>
                    {!p.ativo ? (
                      <Selo tom="neutral">Desativado</Selo>
                    ) : internacao ? (
                      <Selo tom="brand">Internado · {quarto?.numero ?? internacao.quartoId}</Selo>
                    ) : (
                      <span className={s.ambulatorial}>Ambulatorial</span>
                    )}
                  </Td>
                  <Td className={cn('tabular', s.dado)}>{ultima ? formatarData(ultima.data) : <span className={s.apagado}>nenhuma</span>}</Td>
                </Linha>
              ))}
            </tbody>
          </Tabela>
        )}
        {filtradas.length > POR_PAGINA && (
          <div className={s.paginacao}>
            <span className="tabular">
              {atual * POR_PAGINA + 1} a {Math.min((atual + 1) * POR_PAGINA, filtradas.length)} de {filtradas.length}
            </span>
            <div className={s.paginas}>
              <BotaoIcone rotulo="Página anterior" tamanho="sm" disabled={atual === 0} onClick={() => setPagina(atual - 1)}>
                <ChevronLeft />
              </BotaoIcone>
              <span className={cn('tabular', s.paginaAtual)}>
                {atual + 1} / {paginas}
              </span>
              <BotaoIcone rotulo="Próxima página" tamanho="sm" disabled={atual >= paginas - 1} onClick={() => setPagina(atual + 1)}>
                <ChevronRight />
              </BotaoIcone>
            </div>
          </div>
        )}
      </Cartao>
    </Pagina>
  )
}
