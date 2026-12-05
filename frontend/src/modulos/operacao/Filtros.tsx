import { useState } from 'react'
import { DoorOpen, Filter, Siren } from 'lucide-react'
import { CabecalhoCartao, CabecalhoPagina, Campo, Cartao, CorpoCartao, Entrada, EstadoVazio, Pagina, Selecao, Selo, Tabela, Td, Th } from '@/ds'
import { api } from '@/api/vitalis'
import { useCarregar } from '@/api/useCarregar'
import { ErroApi } from '@/componentes/ErroApi'
import { tiposQuarto } from '@/lib/rotulos'
import type { TipoQuarto } from '@/tipos/dominio'
import type { SituacaoConsultaApi } from '@/tipos/api'
import { dataHora, modalidades, prioridades, situacao, situacoes } from './rotulos'
import s from './Operacao.module.css'

const numero = (valor: string) => (valor ? Number(valor) : undefined)

export function Filtros() {
  const pacientes = useCarregar(() => api.pacientes(), [])
  const profissionais = useCarregar(() => api.profissionais(), [])
  const [filtro, setFiltro] = useState({ pacienteId: '', profissionalId: '', situacao: '', modalidade: '', de: '', ate: '' })
  const atendimentos = useCarregar(
    () =>
      api.atendimentos({
        pacienteId: numero(filtro.pacienteId),
        profissionalId: numero(filtro.profissionalId),
        situacao: filtro.situacao || undefined,
        modalidade: filtro.modalidade || undefined,
        de: filtro.de || undefined,
        ate: filtro.ate || undefined,
      }),
    [filtro],
  )
  const [tipoQuarto, setTipoQuarto] = useState('')
  const disponiveis = useCarregar(() => api.quartosDisponiveis({ tipo: (tipoQuarto || undefined) as TipoQuarto | undefined }), [tipoQuarto])
  const [situacaoFila, setSituacaoFila] = useState<SituacaoConsultaApi | ''>('AGUARDANDO')
  const fila = useCarregar(() => api.filaEmergencia(situacaoFila || undefined), [situacaoFila])

  const nomePaciente = (id: number) => pacientes.dados?.find((p) => p.id === id)?.nome ?? `#${id}`
  const atualizar = (campo: keyof typeof filtro, valor: string) => setFiltro({ ...filtro, [campo]: valor })

  return (
    <Pagina>
      <CabecalhoPagina
        titulo="Consultas e filtros"
        descricao="Cada filtro vira um critério (Predicate) combinado no servidor; a ordenação é um Comparator."
        migalhas={[{ rotulo: 'Operação' }, { rotulo: 'Consultas e filtros' }]}
      />
      <Cartao>
        <CabecalhoCartao titulo="Atendimentos" descricao="GET /atendimentos reúne consultas, emergências, cirurgias e internações" icone={<Filter />} />
        <CorpoCartao className={s.pilha}>
          <div className={s.filtros}>
            <Campo rotulo="Paciente">
              {(p) => (
                <Selecao {...p} value={filtro.pacienteId} onChange={(e) => atualizar('pacienteId', e.target.value)}>
                  <option value="">Todos</option>
                  {pacientes.dados?.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.nome}
                    </option>
                  ))}
                </Selecao>
              )}
            </Campo>
            <Campo rotulo="Profissional">
              {(p) => (
                <Selecao {...p} value={filtro.profissionalId} onChange={(e) => atualizar('profissionalId', e.target.value)}>
                  <option value="">Todos</option>
                  {profissionais.dados?.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.nome}
                    </option>
                  ))}
                </Selecao>
              )}
            </Campo>
            <Campo rotulo="Situação">
              {(p) => (
                <Selecao {...p} value={filtro.situacao} onChange={(e) => atualizar('situacao', e.target.value)}>
                  <option value="">Todas</option>
                  {Object.entries(situacoes).map(([valor, { rotulo }]) => (
                    <option key={valor} value={valor}>
                      {rotulo}
                    </option>
                  ))}
                </Selecao>
              )}
            </Campo>
            <Campo rotulo="Modalidade">
              {(p) => (
                <Selecao {...p} value={filtro.modalidade} onChange={(e) => atualizar('modalidade', e.target.value)}>
                  <option value="">Todas</option>
                  {Object.entries(modalidades).map(([valor, rotulo]) => (
                    <option key={valor} value={valor}>
                      {rotulo}
                    </option>
                  ))}
                </Selecao>
              )}
            </Campo>
            <Campo rotulo="De">{(p) => <Entrada {...p} type="date" value={filtro.de} onChange={(e) => atualizar('de', e.target.value)} />}</Campo>
            <Campo rotulo="Até">{(p) => <Entrada {...p} type="date" value={filtro.ate} onChange={(e) => atualizar('ate', e.target.value)} />}</Campo>
          </div>
          <ErroApi erro={atendimentos.erro} />
        </CorpoCartao>
        {atendimentos.dados && atendimentos.dados.length === 0 ? (
          <EstadoVazio icone={<Filter />} titulo="Nenhum atendimento com esses critérios" descricao="Remova algum filtro para ampliar a busca." />
        ) : (
          <Tabela>
            <thead>
              <tr>
                <Th>Início</Th>
                <Th>Modalidade</Th>
                <Th>Paciente</Th>
                <Th>Profissional</Th>
                <Th>Local</Th>
                <Th>Situação</Th>
              </tr>
            </thead>
            <tbody>
              {atendimentos.dados?.map((a) => (
                <tr key={`${a.modalidade}-${a.id}`}>
                  <Td>{dataHora(a.inicio)}</Td>
                  <Td>{modalidades[a.modalidade] ?? a.modalidade}</Td>
                  <Td>{a.pacienteNome}</Td>
                  <Td>{a.profissionalNome}</Td>
                  <Td className={s.mono}>{a.localReservado ?? ''}</Td>
                  <Td>
                    <Selo tom={situacao(a.situacao).tom}>{situacao(a.situacao).rotulo}</Selo>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        )}
      </Cartao>

      <div className={`${s.grade} ${s.duas}`}>
        <Cartao>
          <CabecalhoCartao
            titulo="Quartos disponíveis para internação"
            descricao="Ordenados por vagas livres"
            icone={<DoorOpen />}
            acoes={
              <Selecao aria-label="Tipo de quarto" value={tipoQuarto} onChange={(e) => setTipoQuarto(e.target.value)}>
                <option value="">Todos os tipos</option>
                {Object.entries(tiposQuarto).map(([valor, { rotulo }]) => (
                  <option key={valor} value={valor}>
                    {rotulo}
                  </option>
                ))}
              </Selecao>
            }
          />
          <ErroApi erro={disponiveis.erro} />
          {disponiveis.dados && disponiveis.dados.length === 0 ? (
            <EstadoVazio icone={<DoorOpen />} titulo="Nenhum quarto com vaga" />
          ) : (
            <Tabela>
              <thead>
                <tr>
                  <Th>Quarto</Th>
                  <Th>Tipo</Th>
                  <Th>Andar</Th>
                  <Th>Vagas</Th>
                </tr>
              </thead>
              <tbody>
                {disponiveis.dados?.map((q) => (
                  <tr key={q.id}>
                    <Td className={s.mono}>{q.numero}</Td>
                    <Td>{tiposQuarto[q.tipo].rotulo}</Td>
                    <Td>{q.andar}</Td>
                    <Td className={s.mono}>
                      {q.vagasDisponiveis} de {q.capacidadeMaxima}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Tabela>
          )}
        </Cartao>

        <Cartao>
          <CabecalhoCartao
            titulo="Fila de emergência"
            descricao="Prioridade decrescente, depois ordem de chegada"
            icone={<Siren />}
            acoes={
              <Selecao aria-label="Situação da fila" value={situacaoFila} onChange={(e) => setSituacaoFila(e.target.value as SituacaoConsultaApi | '')}>
                <option value="AGUARDANDO">Aguardando</option>
                <option value="EM_ATENDIMENTO">Em atendimento</option>
                <option value="CONCLUIDA">Concluídas</option>
                <option value="">Todas</option>
              </Selecao>
            }
          />
          <ErroApi erro={fila.erro} />
          {fila.dados && fila.dados.length === 0 ? (
            <EstadoVazio icone={<Siren />} titulo="Fila vazia" descricao="Registre uma emergência em Agendamentos." />
          ) : (
            <Tabela>
              <thead>
                <tr>
                  <Th>Prioridade</Th>
                  <Th>Paciente</Th>
                  <Th>Chegada</Th>
                </tr>
              </thead>
              <tbody>
                {fila.dados?.map((c) => (
                  <tr key={c.id}>
                    <Td>{c.prioridade && <Selo tom={prioridades[c.prioridade].tom}>{prioridades[c.prioridade].rotulo}</Selo>}</Td>
                    <Td>{nomePaciente(c.pacienteId)}</Td>
                    <Td>{dataHora(c.chegada)}</Td>
                  </tr>
                ))}
              </tbody>
            </Tabela>
          )}
        </Cartao>
      </div>
    </Pagina>
  )
}
