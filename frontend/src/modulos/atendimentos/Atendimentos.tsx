import { useState } from 'react'
import { Link } from 'react-router'
import { DoorOpen, Filter, Siren } from 'lucide-react'
import { BotaoLink, CabecalhoCartao, CabecalhoPagina, Campo, Cartao, CorpoCartao, Entrada, EstadoVazio, Pagina, Selecao, Selo, Tabela, Td, Th } from '@/ds'
import { api } from '@/api/vitalis'
import { useCarregar } from '@/api/useCarregar'
import { ErroApi } from '@/componentes/ErroApi'
import { formatarDataHora } from '@/lib/formato'
import { modalidades, opcoesSituacaoAtendimento, prioridades, situacaoAtendimento, tiposQuarto } from '@/lib/rotulos'
import type { Atendimento, StatusConsulta, TipoQuarto } from '@/tipos/dominio'
import s from './Atendimentos.module.css'

const numero = (valor: string) => (valor ? Number(valor) : undefined)

const destino = (a: Atendimento) => (a.modalidade === 'INTERNACAO' ? `/internacoes/${a.id}` : a.modalidade === 'CIRURGIA' ? '/procedimentos' : `/consultas/${a.id}`)

export function Atendimentos() {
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
  const [situacaoFila, setSituacaoFila] = useState<StatusConsulta | ''>('AGUARDANDO')
  const fila = useCarregar(() => api.filaEmergencia(situacaoFila || undefined), [situacaoFila])

  const nomePaciente = (id: number) => pacientes.dados?.find((p) => p.id === id)?.nome ?? `#${id}`
  const atualizar = (campo: keyof typeof filtro, valor: string) => setFiltro({ ...filtro, [campo]: valor })

  return (
    <Pagina>
      <CabecalhoPagina
        titulo="Atendimentos"
        descricao="Consultas, emergências, cirurgias e internações num só lugar. Cada filtro vira um critério combinado no servidor."
        migalhas={[{ rotulo: 'Gestão' }, { rotulo: 'Atendimentos' }]}
      />
      <Cartao>
        <CabecalhoCartao titulo="Atendimentos" descricao="Lidos de GET /atendimentos, do mais recente ao mais antigo" icone={<Filter />} />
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
                  {opcoesSituacaoAtendimento.map(({ valor, rotulo }) => (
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
                  <Td className={s.mono}>{formatarDataHora(a.inicio)}</Td>
                  <Td>
                    <Link to={destino(a)}>{modalidades[a.modalidade] ?? a.modalidade}</Link>
                  </Td>
                  <Td>{a.pacienteNome}</Td>
                  <Td>{a.profissionalNome}</Td>
                  <Td className={s.mono}>{a.localReservado ?? ''}</Td>
                  <Td>
                    <Selo tom={situacaoAtendimento(a.situacao).tom}>{situacaoAtendimento(a.situacao).rotulo}</Selo>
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
                    <Td className={s.mono}>
                      <Link to={`/quartos/${q.id}`}>{q.numero}</Link>
                    </Td>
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
              <Selecao aria-label="Situação da fila" value={situacaoFila} onChange={(e) => setSituacaoFila(e.target.value as StatusConsulta | '')}>
                <option value="AGUARDANDO">Aguardando</option>
                <option value="EM_ATENDIMENTO">Em atendimento</option>
                <option value="CONCLUIDA">Concluídas</option>
                <option value="">Todas</option>
              </Selecao>
            }
          />
          <ErroApi erro={fila.erro} />
          {fila.dados && fila.dados.length === 0 ? (
            <EstadoVazio
              icone={<Siren />}
              titulo="Fila vazia"
              descricao="Nenhuma emergência nesta situação."
              acao={
                <BotaoLink to="/consultas/nova?modalidade=EMERGENCIA" tamanho="sm" icone={<Siren />}>
                  Registrar emergência
                </BotaoLink>
              }
            />
          ) : (
            <Tabela>
              <thead>
                <tr>
                  <Th>Prioridade</Th>
                  <Th>Paciente</Th>
                  <Th>Chegada</Th>
                  <Th>Situação</Th>
                </tr>
              </thead>
              <tbody>
                {fila.dados?.map((c) => (
                  <tr key={c.id}>
                    <Td>{c.prioridade && <Selo tom={prioridades[c.prioridade].tom}>{prioridades[c.prioridade].rotulo}</Selo>}</Td>
                    <Td>
                      <Link to={`/consultas/${c.id}`}>{nomePaciente(c.pacienteId)}</Link>
                    </Td>
                    <Td className={s.mono}>{c.chegada ? formatarDataHora(c.chegada) : ''}</Td>
                    <Td>
                      <Selo tom={situacaoAtendimento(c.status).tom}>{situacaoAtendimento(c.status).rotulo}</Selo>
                    </Td>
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
