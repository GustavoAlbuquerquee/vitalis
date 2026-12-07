import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { Consulta, Internacao, ProfissionalSaude, SituacaoQuarto, StatusConsulta, StatusInternacao, StatusProcedimento } from '@/tipos/dominio'
import { Avatar, Selo } from '@/ds'
import { especialidades, situacaoQuarto, statusConsulta, statusInternacao, statusProcedimento } from '@/lib/rotulos'
import { especialidadeDoProfissional } from '@/dominio/profissionais'
import { cn } from '@/lib/cn'
import s from './dominio.module.css'

export const SeloConsulta = ({ status }: { status: StatusConsulta }) => <Selo tom={statusConsulta[status].tom}>{statusConsulta[status].rotulo}</Selo>
export const SeloInternacao = ({ status }: { status: StatusInternacao }) => <Selo tom={statusInternacao[status].tom}>{statusInternacao[status].rotulo}</Selo>
export const SeloQuarto = ({ situacao }: { situacao: SituacaoQuarto }) => <Selo tom={situacaoQuarto[situacao].tom}>{situacaoQuarto[situacao].rotulo}</Selo>
export const SeloProcedimento = ({ status }: { status: StatusProcedimento }) => <Selo tom={statusProcedimento[status].tom}>{statusProcedimento[status].rotulo}</Selo>

interface PessoaProps {
  nome: string
  detalhe?: ReactNode
  para?: string
  tamanho?: 'sm' | 'md' | 'lg'
  className?: string
}

export function Pessoa({ nome, detalhe, para, tamanho = 'md', className }: PessoaProps) {
  return (
    <div className={cn(s.pessoa, className)}>
      <Avatar nome={nome} tamanho={tamanho} />
      <div className={s.pessoaTexto}>
        {para ? (
          <Link to={para} className={s.pessoaNome}>
            {nome}
          </Link>
        ) : (
          <p className={s.pessoaNome}>{nome}</p>
        )}
        {detalhe && <div className={s.pessoaDetalhe}>{detalhe}</div>}
      </div>
    </div>
  )
}

export function nomeEspecialidade(p: ProfissionalSaude) {
  if (p.tipo === 'CIRURGIAO') return `Cirurgia · ${p.areaCirurgica}`
  const especialidade = especialidadeDoProfissional(p)
  return especialidade ? especialidades[especialidade].rotulo : 'Profissional da saúde'
}

export function Horario({ c, className }: { c: Pick<Consulta, 'horario' | 'duracaoMinutos'>; className?: string }) {
  if (c.duracaoMinutos === null) return <span className={cn(s.horario, className)}>{c.horario}</span>
  const [h, m] = c.horario.split(':').map(Number)
  const fim = h * 60 + m + c.duracaoMinutos
  return (
    <span className={cn(s.horario, className)}>
      {c.horario}
      <span className={s.horarioFim}>
        {' '}
        – {String(Math.floor(fim / 60) % 24).padStart(2, '0')}:{String(fim % 60).padStart(2, '0')}
      </span>
    </span>
  )
}

export const diasInternado = (i: Pick<Internacao, 'dataEntrada' | 'dataEfetivaAlta'>, ate = new Date()) => {
  const entrada = new Date(i.dataEntrada)
  const fim = i.dataEfetivaAlta ? new Date(i.dataEfetivaAlta) : ate
  return Math.max(0, Math.floor((fim.getTime() - entrada.getTime()) / 86_400_000))
}
