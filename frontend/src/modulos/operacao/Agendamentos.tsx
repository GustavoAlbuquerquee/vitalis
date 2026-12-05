import { useState, type FormEvent } from 'react'
import { CalendarPlus, Scissors } from 'lucide-react'
import { Alerta, AreaTexto, Botao, CabecalhoCartao, CabecalhoPagina, Campo, Cartao, CorpoCartao, Entrada, EstadoVazio, Pagina, Selecao, Selo, Tabela, Td, Th, useAviso } from '@/ds'
import { api } from '@/api/vitalis'
import { comoErroApi, type ErroApi as Erro } from '@/api/http'
import { useCarregar } from '@/api/useCarregar'
import { ErroApi } from '@/componentes/ErroApi'
import { especialidades } from '@/lib/rotulos'
import type { Especialidade } from '@/tipos/dominio'
import type { ModalidadeConsulta, PrioridadeEmergencia } from '@/tipos/api'
import { amanha, comSegundos, modalidades, prioridades, situacao } from './rotulos'
import s from './Operacao.module.css'

const tipos: Record<string, string> = { CLINICO_GERAL: 'Clínico geral', ESPECIALISTA: 'Especialista', CIRURGIAO: 'Cirurgião' }

export function Agendamentos() {
  const avisar = useAviso()
  const pacientes = useCarregar(() => api.pacientes(), [])
  const profissionais = useCarregar(() => api.profissionais(), [])
  const [dataAgenda, setDataAgenda] = useState(amanha())
  const agenda = useCarregar(() => api.consultas({ data: dataAgenda }), [dataAgenda])

  const [modalidade, setModalidade] = useState<ModalidadeConsulta>('ROTINA')
  const [pacienteId, setPacienteId] = useState('')
  const [profissionalId, setProfissionalId] = useState('')
  const [data, setData] = useState(amanha())
  const [horario, setHorario] = useState('09:00')
  const [duracao, setDuracao] = useState('30')
  const [especialidade, setEspecialidade] = useState<Especialidade>('CARDIOLOGIA')
  const [prioridade, setPrioridade] = useState<PrioridadeEmergencia>('MODERADA')
  const [motivo, setMotivo] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erroConsulta, setErroConsulta] = useState<Erro>()

  const [cirurgia, setCirurgia] = useState({ pacienteId: '', cirurgiaoId: '', descricao: '', tipoCirurgia: 'Eletiva', salaCirurgica: 'SC-01', duracaoMinutos: '60', dataHora: `${amanha()}T14:00` })
  const [erroCirurgia, setErroCirurgia] = useState<Erro>()
  const [enviandoCirurgia, setEnviandoCirurgia] = useState(false)

  const nomeProfissional = (id: number) => profissionais.dados?.find((p) => p.id === id)?.nome ?? `#${id}`
  const nomePaciente = (id: number) => pacientes.dados?.find((p) => p.id === id)?.nome ?? `#${id}`

  async function agendar(e: FormEvent) {
    e.preventDefault()
    setEnviando(true)
    setErroConsulta(undefined)
    try {
      const agendada = await api.agendarConsulta({
        modalidade,
        pacienteId: Number(pacienteId),
        profissionalId: Number(profissionalId),
        motivo,
        ...(modalidade === 'EMERGENCIA'
          ? { prioridade }
          : { data, horario, duracaoMinutos: Number(duracao), ...(modalidade === 'ESPECIALIZADA' ? { especialidade } : {}) }),
      })
      avisar({ titulo: `${modalidades[agendada.modalidade]} registrada`, descricao: `Atendimento #${agendada.id} gravado no banco.` })
      setMotivo('')
      agenda.recarregar()
    } catch (falha) {
      setErroConsulta(comoErroApi(falha))
    } finally {
      setEnviando(false)
    }
  }

  async function agendarCirurgia(e: FormEvent) {
    e.preventDefault()
    setEnviandoCirurgia(true)
    setErroCirurgia(undefined)
    try {
      const criado = await api.agendarProcedimento({
        pacienteId: Number(cirurgia.pacienteId),
        cirurgiaoId: Number(cirurgia.cirurgiaoId),
        descricao: cirurgia.descricao,
        tipoCirurgia: cirurgia.tipoCirurgia,
        salaCirurgica: cirurgia.salaCirurgica,
        duracaoMinutos: Number(cirurgia.duracaoMinutos),
        dataHoraPrevista: comSegundos(cirurgia.dataHora),
      })
      avisar({ titulo: 'Procedimento cirúrgico agendado', descricao: `Sala ${criado.salaCirurgica}, procedimento #${criado.id}.` })
    } catch (falha) {
      setErroCirurgia(comoErroApi(falha))
    } finally {
      setEnviandoCirurgia(false)
    }
  }

  const opcoesPacientes = (
    <>
      <option value="">Selecione</option>
      {pacientes.dados?.map((p) => (
        <option key={p.id} value={p.id}>
          {p.nome}
        </option>
      ))}
    </>
  )
  const opcoesProfissionais = (
    <>
      <option value="">Selecione</option>
      {profissionais.dados?.map((p) => (
        <option key={p.id} value={p.id}>
          {p.nome} ({tipos[p.tipo]}{p.especialidade ? `, ${especialidades[p.especialidade].rotulo}` : ''})
        </option>
      ))}
    </>
  )

  return (
    <Pagina>
      <CabecalhoPagina
        titulo="Agendamentos"
        descricao="Consultas e procedimentos gravados pela API. Conflitos de horário, de sala e de especialidade são recusados pelo servidor."
        migalhas={[{ rotulo: 'Operação' }, { rotulo: 'Agendamentos' }]}
      />
      <ErroApi erro={pacientes.erro ?? profissionais.erro} />
      <div className={`${s.grade} ${s.duas}`}>
        <Cartao>
          <CabecalhoCartao titulo="Agendar consulta" descricao="Rotina, especializada ou emergência" icone={<CalendarPlus />} />
          <CorpoCartao>
            <form onSubmit={agendar} className={s.pilha}>
              <Campo rotulo="Modalidade" obrigatorio>
                {(p) => (
                  <Selecao {...p} value={modalidade} onChange={(e) => setModalidade(e.target.value as ModalidadeConsulta)}>
                    <option value="ROTINA">Rotina</option>
                    <option value="ESPECIALIZADA">Especializada</option>
                    <option value="EMERGENCIA">Emergência</option>
                  </Selecao>
                )}
              </Campo>
              <Campo rotulo="Paciente" obrigatorio>
                {(p) => (
                  <Selecao {...p} required value={pacienteId} onChange={(e) => setPacienteId(e.target.value)}>
                    {opcoesPacientes}
                  </Selecao>
                )}
              </Campo>
              <Campo rotulo="Profissional responsável" obrigatorio>
                {(p) => (
                  <Selecao {...p} required value={profissionalId} onChange={(e) => setProfissionalId(e.target.value)}>
                    {opcoesProfissionais}
                  </Selecao>
                )}
              </Campo>
              {modalidade === 'ESPECIALIZADA' && (
                <Campo rotulo="Especialidade solicitada" obrigatorio ajuda="Precisa coincidir com a área do profissional (ProfissionalIncompativelException).">
                  {(p) => (
                    <Selecao {...p} value={especialidade} onChange={(e) => setEspecialidade(e.target.value as Especialidade)}>
                      {Object.entries(especialidades)
                        .filter(([valor]) => valor !== 'CLINICA_GERAL')
                        .map(([valor, { rotulo }]) => (
                          <option key={valor} value={valor}>
                            {rotulo}
                          </option>
                        ))}
                    </Selecao>
                  )}
                </Campo>
              )}
              {modalidade === 'EMERGENCIA' ? (
                <Campo rotulo="Classificação de prioridade" obrigatorio>
                  {(p) => (
                    <Selecao {...p} value={prioridade} onChange={(e) => setPrioridade(e.target.value as PrioridadeEmergencia)}>
                      {Object.entries(prioridades).map(([valor, { rotulo }]) => (
                        <option key={valor} value={valor}>
                          {rotulo}
                        </option>
                      ))}
                    </Selecao>
                  )}
                </Campo>
              ) : (
                <div className={`${s.grade} ${s.duas}`}>
                  <Campo rotulo="Data" obrigatorio>
                    {(p) => <Entrada {...p} type="date" required value={data} onChange={(e) => setData(e.target.value)} />}
                  </Campo>
                  <Campo rotulo="Horário" obrigatorio>
                    {(p) => <Entrada {...p} type="time" required value={horario} onChange={(e) => setHorario(e.target.value)} />}
                  </Campo>
                  <Campo rotulo="Duração (min)" obrigatorio>
                    {(p) => <Entrada {...p} type="number" min={1} max={1440} required value={duracao} onChange={(e) => setDuracao(e.target.value)} />}
                  </Campo>
                </div>
              )}
              <Campo rotulo="Motivo" obrigatorio>
                {(p) => <AreaTexto {...p} required value={motivo} onChange={(e) => setMotivo(e.target.value)} />}
              </Campo>
              <ErroApi erro={erroConsulta} />
              <div className={s.acoes}>
                <Botao type="submit" variante="primario" carregando={enviando}>
                  Agendar consulta
                </Botao>
              </div>
            </form>
          </CorpoCartao>
        </Cartao>

        <Cartao>
          <CabecalhoCartao titulo="Agendar procedimento cirúrgico" descricao="Somente cirurgiões ativos; a sala não pode estar reservada no período" icone={<Scissors />} />
          <CorpoCartao>
            <form onSubmit={agendarCirurgia} className={s.pilha}>
              <Campo rotulo="Paciente" obrigatorio>
                {(p) => (
                  <Selecao {...p} required value={cirurgia.pacienteId} onChange={(e) => setCirurgia({ ...cirurgia, pacienteId: e.target.value })}>
                    {opcoesPacientes}
                  </Selecao>
                )}
              </Campo>
              <Campo rotulo="Profissional responsável" obrigatorio ajuda="A lista mostra todos os profissionais: a API recusa quem não é cirurgião.">
                {(p) => (
                  <Selecao {...p} required value={cirurgia.cirurgiaoId} onChange={(e) => setCirurgia({ ...cirurgia, cirurgiaoId: e.target.value })}>
                    {opcoesProfissionais}
                  </Selecao>
                )}
              </Campo>
              <Campo rotulo="Descrição" obrigatorio>
                {(p) => <Entrada {...p} required value={cirurgia.descricao} onChange={(e) => setCirurgia({ ...cirurgia, descricao: e.target.value })} />}
              </Campo>
              <div className={`${s.grade} ${s.duas}`}>
                <Campo rotulo="Sala cirúrgica" obrigatorio>
                  {(p) => <Entrada {...p} mono required value={cirurgia.salaCirurgica} onChange={(e) => setCirurgia({ ...cirurgia, salaCirurgica: e.target.value })} />}
                </Campo>
                <Campo rotulo="Tipo" obrigatorio>
                  {(p) => <Entrada {...p} required value={cirurgia.tipoCirurgia} onChange={(e) => setCirurgia({ ...cirurgia, tipoCirurgia: e.target.value })} />}
                </Campo>
                <Campo rotulo="Início previsto" obrigatorio>
                  {(p) => <Entrada {...p} type="datetime-local" required value={cirurgia.dataHora} onChange={(e) => setCirurgia({ ...cirurgia, dataHora: e.target.value })} />}
                </Campo>
                <Campo rotulo="Duração (min)" obrigatorio>
                  {(p) => <Entrada {...p} type="number" min={1} max={1440} required value={cirurgia.duracaoMinutos} onChange={(e) => setCirurgia({ ...cirurgia, duracaoMinutos: e.target.value })} />}
                </Campo>
              </div>
              <ErroApi erro={erroCirurgia} />
              <div className={s.acoes}>
                <Botao type="submit" carregando={enviandoCirurgia}>
                  Agendar procedimento
                </Botao>
              </div>
            </form>
          </CorpoCartao>
        </Cartao>
      </div>

      <Cartao className={s.pilha}>
        <CabecalhoCartao
          titulo="Consultas do dia"
          descricao="Lidas de GET /consultas?data="
          acoes={<Entrada type="date" aria-label="Data da agenda" value={dataAgenda} onChange={(e) => setDataAgenda(e.target.value)} />}
        />
        <ErroApi erro={agenda.erro} />
        {agenda.dados && agenda.dados.length === 0 ? (
          <EstadoVazio icone={<CalendarPlus />} titulo="Nenhuma consulta nesta data" descricao="Agende pelo formulário acima." />
        ) : (
          <Tabela>
            <thead>
              <tr>
                <Th>Horário</Th>
                <Th>Paciente</Th>
                <Th>Profissional</Th>
                <Th>Modalidade</Th>
                <Th>Situação</Th>
              </tr>
            </thead>
            <tbody>
              {agenda.dados?.map((c) => (
                <tr key={c.id}>
                  <Td className={s.mono}>{c.horario.slice(0, 5)}</Td>
                  <Td>{nomePaciente(c.pacienteId)}</Td>
                  <Td>{nomeProfissional(c.profissionalId)}</Td>
                  <Td>{modalidades[c.modalidade]}</Td>
                  <Td>
                    <Selo tom={situacao(c.status).tom}>{situacao(c.status).rotulo}</Selo>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        )}
        {agenda.carregando && <Alerta titulo="Carregando agenda" />}
      </Cartao>
    </Pagina>
  )
}
