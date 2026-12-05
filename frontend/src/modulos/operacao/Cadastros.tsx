import { useState, type FormEvent, type ReactNode } from 'react'
import { DoorOpen, Stethoscope, UserPlus } from 'lucide-react'
import { Botao, CabecalhoCartao, CabecalhoPagina, Campo, Cartao, CorpoCartao, Entrada, Pagina, Selecao, useAviso } from '@/ds'
import { api } from '@/api/vitalis'
import { comoErroApi, type ErroApi as Erro } from '@/api/http'
import { ErroApi } from '@/componentes/ErroApi'
import { diasSemana, especialidades, tiposQuarto } from '@/lib/rotulos'
import type { Especialidade, TipoProfissional, TipoQuarto } from '@/tipos/dominio'
import s from './Operacao.module.css'

function useEnvio() {
  const [erro, setErro] = useState<Erro>()
  const [enviando, setEnviando] = useState(false)
  async function executar(acao: () => Promise<void>) {
    setEnviando(true)
    setErro(undefined)
    try {
      await acao()
    } catch (falha) {
      setErro(comoErroApi(falha))
    } finally {
      setEnviando(false)
    }
  }
  return { erro, enviando, executar }
}

function Formulario({ titulo, icone, aoEnviar, envio, botao, children }: { titulo: string; icone: ReactNode; aoEnviar: () => Promise<void>; envio: ReturnType<typeof useEnvio>; botao: string; children: ReactNode }) {
  return (
    <Cartao>
      <CabecalhoCartao titulo={titulo} icone={icone} />
      <CorpoCartao>
        <form
          className={s.pilha}
          onSubmit={(e: FormEvent) => {
            e.preventDefault()
            envio.executar(aoEnviar)
          }}
        >
          {children}
          <ErroApi erro={envio.erro} />
          <div className={s.acoes}>
            <Botao type="submit" carregando={envio.enviando}>
              {botao}
            </Botao>
          </div>
        </form>
      </CorpoCartao>
    </Cartao>
  )
}

export function Cadastros() {
  const avisar = useAviso()
  const envioPaciente = useEnvio()
  const envioProfissional = useEnvio()
  const envioQuarto = useEnvio()

  const [paciente, setPaciente] = useState({ nome: '', cpf: '', dataNascimento: '', telefone: '', email: '', logradouro: '', numero: '', bairro: '', cidade: 'Belo Horizonte', uf: 'MG', cep: '' })
  const [profissional, setProfissional] = useState({ tipo: 'CLINICO_GERAL' as TipoProfissional, nome: '', registroProfissional: '', telefone: '', email: '', especialidade: 'CARDIOLOGIA' as Especialidade, areaCirurgica: '', agendaPadrao: true })
  const [quarto, setQuarto] = useState({ numero: '', andar: '1', capacidadeMaxima: '2', tipo: 'ENFERMARIA' as TipoQuarto })

  async function salvarPaciente() {
    const { logradouro, numero, bairro, cidade, uf, cep, ...dados } = paciente
    const criado = await api.cadastrarPaciente({ ...dados, endereco: { logradouro, numero, bairro, cidade, uf, cep } })
    avisar({ titulo: 'Paciente cadastrado', descricao: `${criado.nome} (#${criado.id}) gravado no banco.` })
    setPaciente({ ...paciente, nome: '', cpf: '', email: '' })
  }

  async function salvarProfissional() {
    const { agendaPadrao, especialidade, areaCirurgica, ...dados } = profissional
    const criado = await api.cadastrarProfissional({
      ...dados,
      ...(dados.tipo === 'ESPECIALISTA' ? { especialidade } : {}),
      ...(dados.tipo === 'CIRURGIAO' ? { areaCirurgica } : {}),
    })
    if (agendaPadrao) {
      for (const dia of diasSemana) {
        await api.adicionarDisponibilidade(criado.id, { diaSemana: dia.valor, horaInicio: '08:00', horaFim: '18:00' })
      }
    }
    avisar({ titulo: 'Profissional cadastrado', descricao: `${criado.nome} (#${criado.id}) gravado no banco.` })
    setProfissional({ ...profissional, nome: '', registroProfissional: '', email: '' })
  }

  async function salvarQuarto() {
    const criado = await api.cadastrarQuarto({ numero: quarto.numero, andar: Number(quarto.andar), capacidadeMaxima: Number(quarto.capacidadeMaxima), tipo: quarto.tipo })
    avisar({ titulo: 'Quarto cadastrado', descricao: `Quarto ${criado.numero} com ${criado.capacidadeMaxima} vagas.` })
    setQuarto({ ...quarto, numero: '' })
  }

  const campoPaciente = (rotulo: string, chave: keyof typeof paciente, tipo = 'text') => (
    <Campo rotulo={rotulo} obrigatorio>
      {(p) => <Entrada {...p} type={tipo} required value={paciente[chave]} onChange={(e) => setPaciente({ ...paciente, [chave]: e.target.value })} />}
    </Campo>
  )

  return (
    <Pagina>
      <CabecalhoPagina
        titulo="Cadastros"
        descricao="Cadastros mínimos gravados pela API para alimentar os fluxos de agendamento e internação."
        migalhas={[{ rotulo: 'Operação' }, { rotulo: 'Cadastros' }]}
      />
      <div className={`${s.grade} ${s.duas}`}>
        <Formulario titulo="Paciente" icone={<UserPlus />} aoEnviar={salvarPaciente} envio={envioPaciente} botao="Cadastrar paciente">
          {campoPaciente('Nome', 'nome')}
          <div className={`${s.grade} ${s.duas}`}>
            {campoPaciente('CPF', 'cpf')}
            {campoPaciente('Nascimento', 'dataNascimento', 'date')}
            {campoPaciente('Telefone', 'telefone')}
            {campoPaciente('E-mail', 'email', 'email')}
            {campoPaciente('Logradouro', 'logradouro')}
            {campoPaciente('Número', 'numero')}
            {campoPaciente('Bairro', 'bairro')}
            {campoPaciente('Cidade', 'cidade')}
            {campoPaciente('UF', 'uf')}
            {campoPaciente('CEP', 'cep')}
          </div>
        </Formulario>

        <div className={s.pilha}>
          <Formulario titulo="Profissional da saúde" icone={<Stethoscope />} aoEnviar={salvarProfissional} envio={envioProfissional} botao="Cadastrar profissional">
            <Campo rotulo="Categoria" obrigatorio>
              {(p) => (
                <Selecao {...p} value={profissional.tipo} onChange={(e) => setProfissional({ ...profissional, tipo: e.target.value as TipoProfissional })}>
                  <option value="CLINICO_GERAL">Clínico geral</option>
                  <option value="ESPECIALISTA">Especialista</option>
                  <option value="CIRURGIAO">Cirurgião</option>
                </Selecao>
              )}
            </Campo>
            {profissional.tipo === 'ESPECIALISTA' && (
              <Campo rotulo="Especialidade" obrigatorio>
                {(p) => (
                  <Selecao {...p} value={profissional.especialidade} onChange={(e) => setProfissional({ ...profissional, especialidade: e.target.value as Especialidade })}>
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
            {profissional.tipo === 'CIRURGIAO' && (
              <Campo rotulo="Área cirúrgica" obrigatorio>
                {(p) => <Entrada {...p} required value={profissional.areaCirurgica} onChange={(e) => setProfissional({ ...profissional, areaCirurgica: e.target.value })} />}
              </Campo>
            )}
            <div className={`${s.grade} ${s.duas}`}>
              <Campo rotulo="Nome" obrigatorio>
                {(p) => <Entrada {...p} required value={profissional.nome} onChange={(e) => setProfissional({ ...profissional, nome: e.target.value })} />}
              </Campo>
              <Campo rotulo="Registro profissional" obrigatorio>
                {(p) => <Entrada {...p} mono required value={profissional.registroProfissional} onChange={(e) => setProfissional({ ...profissional, registroProfissional: e.target.value })} />}
              </Campo>
              <Campo rotulo="Telefone" obrigatorio>
                {(p) => <Entrada {...p} required value={profissional.telefone} onChange={(e) => setProfissional({ ...profissional, telefone: e.target.value })} />}
              </Campo>
              <Campo rotulo="E-mail" obrigatorio>
                {(p) => <Entrada {...p} type="email" required value={profissional.email} onChange={(e) => setProfissional({ ...profissional, email: e.target.value })} />}
              </Campo>
            </div>
            <label className={s.secundario}>
              <input type="checkbox" checked={profissional.agendaPadrao} onChange={(e) => setProfissional({ ...profissional, agendaPadrao: e.target.checked })} /> Disponível todos os dias, das 08:00 às 18:00
            </label>
          </Formulario>

          <Formulario titulo="Quarto" icone={<DoorOpen />} aoEnviar={salvarQuarto} envio={envioQuarto} botao="Cadastrar quarto">
            <div className={`${s.grade} ${s.duas}`}>
              <Campo rotulo="Número" obrigatorio>
                {(p) => <Entrada {...p} mono required value={quarto.numero} onChange={(e) => setQuarto({ ...quarto, numero: e.target.value })} />}
              </Campo>
              <Campo rotulo="Tipo" obrigatorio>
                {(p) => (
                  <Selecao {...p} value={quarto.tipo} onChange={(e) => setQuarto({ ...quarto, tipo: e.target.value as TipoQuarto })}>
                    {Object.entries(tiposQuarto).map(([valor, { rotulo }]) => (
                      <option key={valor} value={valor}>
                        {rotulo}
                      </option>
                    ))}
                  </Selecao>
                )}
              </Campo>
              <Campo rotulo="Andar" obrigatorio>
                {(p) => <Entrada {...p} type="number" required value={quarto.andar} onChange={(e) => setQuarto({ ...quarto, andar: e.target.value })} />}
              </Campo>
              <Campo rotulo="Capacidade máxima" obrigatorio>
                {(p) => <Entrada {...p} type="number" min={1} required value={quarto.capacidadeMaxima} onChange={(e) => setQuarto({ ...quarto, capacidadeMaxima: e.target.value })} />}
              </Campo>
            </div>
          </Formulario>
        </div>
      </div>
    </Pagina>
  )
}
