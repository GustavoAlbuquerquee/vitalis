import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { CalendarClock } from 'lucide-react'
import { Alerta, Botao, CabecalhoPagina, Campo, Cartao, Entrada, Pagina, Secao, Selecao, useAviso } from '@/ds'
import { especialidadeDoProfissional } from '@/dominio/profissionais'
import { CargaDaPagina, ErroApi } from '@/componentes/ErroApi'
import { api } from '@/api/vitalis'
import { comoErroApi } from '@/api/http'
import { useAcao, useCarregar } from '@/api/useCarregar'
import { minutos } from '@/lib/datas'
import { formatarTelefone, mascaraTelefone } from '@/lib/formato'
import { diasSemana, especialidades } from '@/lib/rotulos'
import type { DiaSemana, Especialidade, EspecialidadeClinica, ProfissionalSaude, TipoProfissional } from '@/tipos/dominio'
import type { DadosProfissional } from '@/tipos/api'
import { NaoEncontrada } from '@/app/NaoEncontrada'
import { cn } from '@/lib/cn'
import s from './FormularioProfissional.module.css'

interface Dados {
  nome: string
  tipo: TipoProfissional
  especialidade: Especialidade | ''
  areaCirurgica: string
  registro: string
  telefone: string
  email: string
  dias: DiaSemana[]
  horaInicio: string
  horaFim: string
}

type Erros = Partial<Record<keyof Dados, string>>

const conselhos: Record<string, { exemplo: string; nome: string }> = {
  CRM: { exemplo: 'CRM-MG 00.000', nome: 'Conselho Regional de Medicina' },
  COREN: { exemplo: 'COREN-MG 000.000', nome: 'Conselho Regional de Enfermagem' },
  CREFITO: { exemplo: 'CREFITO-4 000.000-F', nome: 'Conselho Regional de Fisioterapia e Terapia Ocupacional' },
}

const emailValido = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)

function validar(d: Dados, edicao: boolean): Erros {
  const erros: Erros = {}
  if (!d.nome.trim()) erros.nome = 'Informe o nome do profissional'
  else if (d.nome.trim().length < 3) erros.nome = 'Nome muito curto'
  if (d.tipo === 'ESPECIALISTA' && !d.especialidade) erros.especialidade = 'Escolha a especialidade'
  if (d.tipo === 'CIRURGIAO' && !d.areaCirurgica.trim()) erros.areaCirurgica = 'Informe a área cirúrgica'
  if (!d.registro.trim()) erros.registro = 'Informe o registro profissional'
  const digitos = d.telefone.replace(/\D/g, '')
  if (!digitos) erros.telefone = 'Informe um telefone de contato'
  else if (digitos.length < 10) erros.telefone = 'Telefone incompleto: inclua o DDD'
  if (!d.email.trim()) erros.email = 'Informe um e-mail de contato'
  else if (!emailValido(d.email.trim())) erros.email = 'E-mail em formato inválido'
  if (!edicao && d.dias.length > 0) {
    if (!d.horaInicio) erros.horaInicio = 'Informe o início'
    if (!d.horaFim) erros.horaFim = 'Informe o fim'
    else if (d.horaInicio && minutos(d.horaFim) <= minutos(d.horaInicio)) erros.horaFim = 'O fim precisa ser depois do início'
  }
  return erros
}

export function FormularioProfissional() {
  const { id } = useParams()
  const carga = useCarregar(() => (id ? api.profissional(Number(id)) : Promise.resolve(undefined)), [id])

  if (!id) return <Formulario key="novo" />
  if (carga.erro?.status === 404) return <NaoEncontrada titulo="Profissional não encontrado" voltarPara="/profissionais" voltarRotulo="Voltar aos profissionais" />
  if (!carga.dados) return <CargaDaPagina erro={carga.erro} />
  return <Formulario key={carga.dados.id} existente={carga.dados} />
}

function dadosIniciais(p?: ProfissionalSaude): Dados {
  if (!p) return { nome: '', tipo: 'ESPECIALISTA', especialidade: '', areaCirurgica: '', registro: '', telefone: '', email: '', dias: ['SEGUNDA', 'TERCA', 'QUARTA', 'QUINTA', 'SEXTA'], horaInicio: '08:00', horaFim: '17:00' }
  return {
    nome: p.nome,
    tipo: p.tipo,
    especialidade: especialidadeDoProfissional(p) ?? '',
    areaCirurgica: p.tipo === 'CIRURGIAO' ? p.areaCirurgica : '',
    registro: p.registroProfissional,
    telefone: formatarTelefone(p.telefone),
    email: p.email,
    dias: [],
    horaInicio: '',
    horaFim: '',
  }
}

function Formulario({ existente }: { existente?: ProfissionalSaude }) {
  const navegar = useNavigate()
  const avisar = useAviso()
  const envio = useAcao()
  const form = useRef<HTMLFormElement>(null)
  const [dados, setDados] = useState<Dados>(() => dadosIniciais(existente))
  const [erros, setErros] = useState<Erros>({})
  const edicao = existente !== undefined

  const conselho = dados.tipo === 'CIRURGIAO' ? 'CRM' : dados.especialidade ? especialidades[dados.especialidade].conselho : undefined
  const infoConselho = conselho ? conselhos[conselho] : undefined

  const mudar = <K extends keyof Dados>(campo: K, valor: Dados[K]) => {
    setDados((d) => ({ ...d, [campo]: valor }))
    if (erros[campo]) setErros((e) => ({ ...e, [campo]: undefined }))
  }

  const alternarDia = (dia: DiaSemana) => mudar('dias', dados.dias.includes(dia) ? dados.dias.filter((d) => d !== dia) : [...dados.dias, dia])

  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const novos = validar(dados, edicao)
    setErros(novos)
    if (Object.keys(novos).length) {
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    const corpo: DadosProfissional = {
      tipo: dados.tipo,
      nome: dados.nome.trim(),
      registroProfissional: dados.registro.trim(),
      telefone: dados.telefone.replace(/\D/g, ''),
      email: dados.email.trim(),
      ativo: existente ? existente.ativo : true,
      especialidade: dados.tipo === 'ESPECIALISTA' ? (dados.especialidade as EspecialidadeClinica) : undefined,
      areaCirurgica: dados.tipo === 'CIRURGIAO' ? dados.areaCirurgica.trim() : undefined,
    }
    envio.executar(async () => {
      if (existente) {
        const salvo = await api.atualizarProfissional(existente.id, corpo)
        avisar({ titulo: 'Cadastro atualizado', descricao: `${salvo.nome}, gravado pela API.` })
        navegar(`/profissionais/${salvo.id}`)
        return
      }
      const criado = await api.cadastrarProfissional(corpo)
      const ordenados = diasSemana.filter((d) => dados.dias.includes(d.valor))
      try {
        for (const d of ordenados) await api.adicionarDisponibilidade(criado.id, { diaSemana: d.valor, horaInicio: dados.horaInicio, horaFim: dados.horaFim })
        avisar({
          titulo: 'Profissional cadastrado',
          descricao: ordenados.length ? `${criado.nome}, com atendimento das ${dados.horaInicio} às ${dados.horaFim} em ${ordenados.length} ${ordenados.length === 1 ? 'dia' : 'dias'} da semana.` : `${criado.nome}, ainda sem janelas de disponibilidade.`,
        })
      } catch (falha) {
        avisar({ tom: 'danger', titulo: 'Profissional cadastrado, mas a disponibilidade falhou', descricao: comoErroApi(falha).mensagem })
      }
      navegar(`/profissionais/${criado.id}`)
    })
  }

  return (
    <Pagina estreita>
      <CabecalhoPagina
        migalhas={
          existente
            ? [{ rotulo: 'Profissionais', para: '/profissionais' }, { rotulo: existente.nome, para: `/profissionais/${existente.id}` }, { rotulo: 'Editar' }]
            : [{ rotulo: 'Profissionais', para: '/profissionais' }, { rotulo: 'Novo profissional' }]
        }
        titulo={edicao ? 'Editar cadastro' : 'Novo profissional'}
        descricao={existente ? existente.nome : 'Cadastro de profissional da saúde: identificação, contato e horário de atendimento.'}
      />

      <form ref={form} onSubmit={enviar} noValidate>
        <Cartao className={s.cartao}>
          <Secao titulo="Identificação" descricao="Como o profissional aparece na agenda e nos atendimentos.">
            <Campo rotulo="Nome" obrigatorio erro={erros.nome} ajuda="Inclua o tratamento usado na agenda: Dr., Dra., Enf., Ft.">
              {(p) => <Entrada {...p} value={dados.nome} onChange={(e) => mudar('nome', e.target.value)} autoComplete="name" placeholder="Dra. Maria Souza" />}
            </Campo>
            <Campo rotulo="Categoria profissional" obrigatorio colunas={3} ajuda={edicao ? 'A categoria não muda depois do cadastro.' : undefined}>
              {(p) => (
                <Selecao {...p} value={dados.tipo} disabled={edicao} onChange={(e) => mudar('tipo', e.target.value as TipoProfissional)}>
                  <option value="CLINICO_GERAL">Clínico geral</option>
                  <option value="ESPECIALISTA">Especialista</option>
                  <option value="CIRURGIAO">Cirurgião</option>
                </Selecao>
              )}
            </Campo>
            {dados.tipo === 'ESPECIALISTA' && (
              <Campo rotulo="Especialidade" obrigatorio erro={erros.especialidade} colunas={3}>
                {(p) => (
                  <Selecao {...p} value={dados.especialidade} onChange={(e) => mudar('especialidade', e.target.value as Especialidade)}>
                    <option value="" disabled>
                      Escolha…
                    </option>
                    {(Object.keys(especialidades) as Especialidade[])
                      .filter((e) => e !== 'CLINICA_GERAL')
                      .map((e) => (
                        <option key={e} value={e}>
                          {especialidades[e].rotulo}
                        </option>
                      ))}
                  </Selecao>
                )}
              </Campo>
            )}
            {dados.tipo === 'CIRURGIAO' && (
              <Campo rotulo="Área cirúrgica" obrigatorio erro={erros.areaCirurgica} colunas={3}>
                {(p) => <Entrada {...p} value={dados.areaCirurgica} onChange={(e) => mudar('areaCirurgica', e.target.value)} placeholder="Cirurgia geral" />}
              </Campo>
            )}
            <Campo
              rotulo="Registro profissional"
              obrigatorio
              erro={erros.registro}
              ajuda={conselho && infoConselho ? `Número no ${conselho} (${infoConselho.nome}). Único no sistema.` : 'Número no conselho de classe (CRM, COREN, CREFITO). Único no sistema.'}
              colunas={3}
            >
              {(p) => <Entrada {...p} mono value={dados.registro} onChange={(e) => mudar('registro', e.target.value)} placeholder={infoConselho?.exemplo ?? 'CRM-MG 00.000'} />}
            </Campo>
          </Secao>

          <Secao titulo="Contato" descricao="Usado pela recepção para avisos de agenda.">
            <Campo rotulo="Telefone" obrigatorio erro={erros.telefone} colunas={2}>
              {(p) => (
                <Entrada
                  {...p}
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  className="tabular"
                  value={dados.telefone}
                  onChange={(e) => mudar('telefone', mascaraTelefone(e.target.value))}
                  placeholder="(31) 3132-0000"
                />
              )}
            </Campo>
            <Campo rotulo="E-mail" obrigatorio erro={erros.email} colunas={4}>
              {(p) => <Entrada {...p} type="email" autoComplete="email" value={dados.email} onChange={(e) => mudar('email', e.target.value)} placeholder="nome.sobrenome@vitalis.med.br" />}
            </Campo>
          </Secao>

          {edicao ? (
            <Secao titulo="Disponibilidade">
              <div className={s.disponibilidade}>
                <CalendarClock className={s.disponibilidadeIcone} aria-hidden />
                <p>
                  As janelas de atendimento ficam na página do profissional:{' '}
                  <Link to={`/profissionais/${existente.id}`} className={s.link}>
                    ver disponibilidade semanal
                  </Link>
                  .
                </p>
              </div>
            </Secao>
          ) : (
            <Secao titulo="Disponibilidade inicial" descricao="Uma janela por dia marcado, gravada logo após o cadastro. Outras janelas podem ser adicionadas depois, na página do profissional.">
              <div className={s.campoCheio}>
                <span className={s.rotuloDias} id="dias-atendimento">
                  Dias de atendimento
                </span>
                <div className={s.dias} role="group" aria-labelledby="dias-atendimento">
                  {diasSemana.map((d) => {
                    const ativo = dados.dias.includes(d.valor)
                    return (
                      <button key={d.valor} type="button" aria-pressed={ativo} className={cn(s.dia, ativo && s.diaAtivo)} onClick={() => alternarDia(d.valor)}>
                        {d.curto}
                      </button>
                    )
                  })}
                </div>
              </div>
              <Campo rotulo="Início" obrigatorio={dados.dias.length > 0} erro={erros.horaInicio} colunas={3}>
                {(p) => <Entrada {...p} type="time" mono value={dados.horaInicio} disabled={!dados.dias.length} onChange={(e) => mudar('horaInicio', e.target.value)} />}
              </Campo>
              <Campo rotulo="Fim" obrigatorio={dados.dias.length > 0} erro={erros.horaFim} colunas={3}>
                {(p) => <Entrada {...p} type="time" mono value={dados.horaFim} disabled={!dados.dias.length} onChange={(e) => mudar('horaFim', e.target.value)} />}
              </Campo>
              {!dados.dias.length && (
                <Alerta tom="warn" titulo="Sem dias marcados" className={s.campoCheio}>
                  O profissional será cadastrado sem disponibilidade e não aparecerá entre os livres no agendamento até receber uma janela.
                </Alerta>
              )}
            </Secao>
          )}
        </Cartao>

        <ErroApi erro={envio.erro} className={s.erroEnvio} />

        <div className={s.acoes}>
          <Botao variante="fantasma" onClick={() => navegar(-1)}>
            Cancelar
          </Botao>
          <Botao variante="primario" type="submit" carregando={envio.enviando}>
            {edicao ? 'Salvar alterações' : 'Cadastrar profissional'}
          </Botao>
        </div>
      </form>
    </Pagina>
  )
}
