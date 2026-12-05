import { useState, type FormEvent } from 'react'
import { BedDouble, History, LogOut } from 'lucide-react'
import { Botao, CabecalhoCartao, CabecalhoPagina, Campo, Cartao, CorpoCartao, Entrada, EstadoVazio, Pagina, Selecao, Selo, Tabela, Td, Th, useAviso } from '@/ds'
import { api } from '@/api/vitalis'
import { comoErroApi, type ErroApi as Erro } from '@/api/http'
import { useCarregar } from '@/api/useCarregar'
import { ErroApi } from '@/componentes/ErroApi'
import { situacaoQuarto, tiposQuarto } from '@/lib/rotulos'
import { agora, comSegundos, dataHora, situacao } from './rotulos'
import s from './Operacao.module.css'

export function GestaoInternacoes() {
  const avisar = useAviso()
  const pacientes = useCarregar(() => api.pacientes(), [])
  const profissionais = useCarregar(() => api.profissionais(), [])
  const quartos = useCarregar(() => api.quartos(), [])
  const ativas = useCarregar(() => api.internacoes({ status: 'ATIVA' }), [])
  const [pacienteHistorico, setPacienteHistorico] = useState('')
  const historico = useCarregar(
    () => api.historicoInternacoes(pacienteHistorico ? Number(pacienteHistorico) : undefined),
    [pacienteHistorico],
  )

  const [form, setForm] = useState({ pacienteId: '', profissionalId: '', quartoId: '', dataEntrada: agora(), dataPrevistaAlta: '', motivo: '' })
  const [erro, setErro] = useState<Erro>()
  const [erroAlta, setErroAlta] = useState<Erro>()
  const [enviando, setEnviando] = useState(false)
  const [dandoAlta, setDandoAlta] = useState<number>()

  const atualizarTudo = () => {
    quartos.recarregar()
    ativas.recarregar()
    historico.recarregar()
  }

  async function internar(e: FormEvent) {
    e.preventDefault()
    setEnviando(true)
    setErro(undefined)
    try {
      const nova = await api.internar({
        pacienteId: Number(form.pacienteId),
        profissionalId: Number(form.profissionalId),
        quartoId: Number(form.quartoId),
        dataEntrada: comSegundos(form.dataEntrada),
        dataPrevistaAlta: form.dataPrevistaAlta,
        motivo: form.motivo,
      })
      avisar({ titulo: 'Paciente internado', descricao: `Internação #${nova.id} gravada; a vaga do quarto foi ocupada.` })
      setForm({ ...form, pacienteId: '', motivo: '' })
      atualizarTudo()
    } catch (falha) {
      setErro(comoErroApi(falha))
    } finally {
      setEnviando(false)
    }
  }

  async function darAlta(id: number) {
    setDandoAlta(id)
    setErroAlta(undefined)
    try {
      await api.registrarAlta(id, comSegundos(agora()))
      avisar({ titulo: 'Alta registrada', descricao: 'A disponibilidade do quarto foi atualizada.' })
      atualizarTudo()
    } catch (falha) {
      setErroAlta(comoErroApi(falha))
    } finally {
      setDandoAlta(undefined)
    }
  }

  const numeroQuarto = (id: number) => quartos.dados?.find((q) => q.id === id)?.numero ?? `#${id}`

  return (
    <Pagina>
      <CabecalhoPagina
        titulo="Internações e ocupação"
        descricao="Internar, registrar alta e consultar o histórico. Vagas e capacidade são verificadas pela API."
        migalhas={[{ rotulo: 'Operação' }, { rotulo: 'Internações' }]}
      />
      <ErroApi erro={pacientes.erro ?? quartos.erro} />
      <div className={`${s.grade} ${s.duas}`}>
        <Cartao>
          <CabecalhoCartao titulo="Internar paciente" icone={<BedDouble />} descricao="Quarto sem vagas gera QuartoSemVagasException (409)" />
          <CorpoCartao>
            <form onSubmit={internar} className={s.pilha}>
              <Campo rotulo="Paciente" obrigatorio>
                {(p) => (
                  <Selecao {...p} required value={form.pacienteId} onChange={(e) => setForm({ ...form, pacienteId: e.target.value })}>
                    <option value="">Selecione</option>
                    {pacientes.dados?.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.nome}
                      </option>
                    ))}
                  </Selecao>
                )}
              </Campo>
              <Campo rotulo="Profissional responsável" obrigatorio>
                {(p) => (
                  <Selecao {...p} required value={form.profissionalId} onChange={(e) => setForm({ ...form, profissionalId: e.target.value })}>
                    <option value="">Selecione</option>
                    {profissionais.dados?.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.nome}
                      </option>
                    ))}
                  </Selecao>
                )}
              </Campo>
              <Campo rotulo="Quarto" obrigatorio ajuda="Todos os quartos aparecem; os lotados ou bloqueados são recusados pela API.">
                {(p) => (
                  <Selecao {...p} required value={form.quartoId} onChange={(e) => setForm({ ...form, quartoId: e.target.value })}>
                    <option value="">Selecione</option>
                    {quartos.dados?.map((q) => (
                      <option key={q.id} value={q.id}>
                        {q.numero} · {tiposQuarto[q.tipo].rotulo} · {q.vagasDisponiveis} de {q.capacidadeMaxima} vagas
                      </option>
                    ))}
                  </Selecao>
                )}
              </Campo>
              <div className={`${s.grade} ${s.duas}`}>
                <Campo rotulo="Entrada" obrigatorio>
                  {(p) => <Entrada {...p} type="datetime-local" required value={form.dataEntrada} onChange={(e) => setForm({ ...form, dataEntrada: e.target.value })} />}
                </Campo>
                <Campo rotulo="Alta prevista" obrigatorio>
                  {(p) => <Entrada {...p} type="date" required value={form.dataPrevistaAlta} onChange={(e) => setForm({ ...form, dataPrevistaAlta: e.target.value })} />}
                </Campo>
              </div>
              <Campo rotulo="Motivo" obrigatorio>
                {(p) => <Entrada {...p} required value={form.motivo} onChange={(e) => setForm({ ...form, motivo: e.target.value })} />}
              </Campo>
              <ErroApi erro={erro} />
              <div className={s.acoes}>
                <Botao type="submit" variante="primario" carregando={enviando}>
                  Internar paciente
                </Botao>
              </div>
            </form>
          </CorpoCartao>
        </Cartao>

        <Cartao>
          <CabecalhoCartao titulo="Ocupação dos quartos" descricao="GET /quartos" />
          <Tabela>
            <thead>
              <tr>
                <Th>Quarto</Th>
                <Th>Tipo</Th>
                <Th>Ocupação</Th>
                <Th>Situação</Th>
              </tr>
            </thead>
            <tbody>
              {quartos.dados?.map((q) => (
                <tr key={q.id}>
                  <Td className={s.mono}>{q.numero}</Td>
                  <Td>{tiposQuarto[q.tipo].rotulo}</Td>
                  <Td className={s.mono}>
                    {q.ocupacaoAtual}/{q.capacidadeMaxima}
                  </Td>
                  <Td>
                    <Selo tom={situacaoQuarto[q.situacao].tom}>{situacaoQuarto[q.situacao].rotulo}</Selo>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        </Cartao>
      </div>

      <Cartao>
        <CabecalhoCartao titulo="Internações ativas" descricao="A alta libera a vaga do quarto imediatamente" icone={<LogOut />} />
        <ErroApi erro={erroAlta} />
        {ativas.dados && ativas.dados.length === 0 ? (
          <EstadoVazio icone={<BedDouble />} titulo="Nenhuma internação ativa" />
        ) : (
          <Tabela>
            <thead>
              <tr>
                <Th>Paciente</Th>
                <Th>Quarto</Th>
                <Th>Entrada</Th>
                <Th>Alta prevista</Th>
                <Th>Ação</Th>
              </tr>
            </thead>
            <tbody>
              {ativas.dados?.map((i) => (
                <tr key={i.id}>
                  <Td>{i.paciente.nome}</Td>
                  <Td className={s.mono}>{numeroQuarto(i.quartoId)}</Td>
                  <Td>{dataHora(i.dataEntrada)}</Td>
                  <Td>{new Date(`${i.dataPrevistaAlta}T00:00`).toLocaleDateString('pt-BR')}</Td>
                  <Td>
                    <Botao tamanho="sm" variante="secundario" carregando={dandoAlta === i.id} onClick={() => darAlta(i.id)}>
                      Registrar alta
                    </Botao>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        )}
      </Cartao>

      <Cartao>
        <CabecalhoCartao
          titulo="Histórico de internações"
          descricao="Entrada, saída e quarto utilizado"
          icone={<History />}
          acoes={
            <Selecao aria-label="Filtrar por paciente" value={pacienteHistorico} onChange={(e) => setPacienteHistorico(e.target.value)}>
              <option value="">Todos os pacientes</option>
              {pacientes.dados?.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.nome}
                </option>
              ))}
            </Selecao>
          }
        />
        <ErroApi erro={historico.erro} />
        <Tabela>
          <thead>
            <tr>
              <Th>Paciente</Th>
              <Th>Quarto</Th>
              <Th>Entrada</Th>
              <Th>Saída</Th>
              <Th>Situação</Th>
            </tr>
          </thead>
          <tbody>
            {historico.dados?.map((h) => (
              <tr key={h.internacaoId}>
                <Td>{h.pacienteNome}</Td>
                <Td className={s.mono}>{h.quartoNumero}</Td>
                <Td>{dataHora(h.entrada)}</Td>
                <Td>{h.saida ? dataHora(h.saida) : 'Internado'}</Td>
                <Td>
                  <Selo tom={situacao(h.status).tom}>{situacao(h.status).rotulo}</Selo>
                </Td>
              </tr>
            ))}
          </tbody>
        </Tabela>
      </Cartao>
    </Pagina>
  )
}
