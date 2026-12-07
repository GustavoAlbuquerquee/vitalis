import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import {
  BarChart3,
  BedDouble,
  CalendarDays,
  Filter,
  DoorOpen,
  LayoutGrid,
  Menu,
  Moon,
  Palette,
  Scissors,
  Search,
  Stethoscope,
  Sun,
  Users,
  X,
} from 'lucide-react'
import { Avatar, BotaoIcone } from '@/ds'
import { cn } from '@/lib/cn'
import { hoje } from '@/lib/datas'
import { formatarDataLonga, diaDaSemana } from '@/lib/formato'
import { api } from '@/api/vitalis'
import { EVENTO_DADOS_ALTERADOS } from '@/api/http'
import { consultaEmAberto } from '@/dominio/regras'
import { Logo } from './Logo'
import s from './Layout.module.css'
import { useTema } from './tema'

interface ItemMenu {
  para: string
  rotulo: string
  icone: ReactNode
  contagem?: number
  fim?: boolean
}

interface Contadores {
  consultasHoje?: number
  internacoesAtivas?: number
}

function useContadores(): Contadores {
  const local = useLocation()
  const [contadores, setContadores] = useState<Contadores>({})
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    const atualizar = () => setVersao((v) => v + 1)
    window.addEventListener(EVENTO_DADOS_ALTERADOS, atualizar)
    return () => window.removeEventListener(EVENTO_DADOS_ALTERADOS, atualizar)
  }, [])

  useEffect(() => {
    let ativo = true
    Promise.all([api.consultas({ data: hoje() }), api.internacoes({ status: 'ATIVA' })])
      .then(([consultas, internacoes]) => {
        if (ativo) setContadores({ consultasHoje: consultas.filter((c) => consultaEmAberto(c.status)).length, internacoesAtivas: internacoes.length })
      })
      .catch(() => ativo && setContadores({}))
    return () => {
      ativo = false
    }
  }, [local.pathname, versao])

  return contadores
}

function grupos({ consultasHoje, internacoesAtivas }: Contadores): { titulo?: string; itens: ItemMenu[] }[] {
  return [
    { itens: [{ para: '/', rotulo: 'Painel', icone: <LayoutGrid />, fim: true }] },
    {
      titulo: 'Atendimento',
      itens: [
        { para: '/consultas', rotulo: 'Agenda', icone: <CalendarDays />, contagem: consultasHoje },
        { para: '/internacoes', rotulo: 'Internações', icone: <BedDouble />, contagem: internacoesAtivas },
        { para: '/procedimentos', rotulo: 'Cirurgias', icone: <Scissors /> },
      ],
    },
    {
      titulo: 'Gestão',
      itens: [
        { para: '/atendimentos', rotulo: 'Atendimentos', icone: <Filter /> },
        { para: '/indicadores', rotulo: 'Indicadores', icone: <BarChart3 /> },
      ],
    },
    {
      titulo: 'Cadastros',
      itens: [
        { para: '/pacientes', rotulo: 'Pacientes', icone: <Users /> },
        { para: '/profissionais', rotulo: 'Profissionais', icone: <Stethoscope /> },
        { para: '/quartos', rotulo: 'Quartos', icone: <DoorOpen /> },
      ],
    },
  ]
}

function Navegacao({ aoNavegar, contadores }: { aoNavegar?: () => void; contadores: Contadores }) {
  return (
    <nav aria-label="Principal" className={s.nav}>
      {grupos(contadores).map((g, i) => (
        <div key={i}>
          {g.titulo && <p className={s.grupoTitulo}>{g.titulo}</p>}
          <ul className={s.itens}>
            {g.itens.map((item) => (
              <li key={item.para}>
                <ItemNavegacao item={item} aoNavegar={aoNavegar} />
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className={s.rodapeNav}>
        <ItemNavegacao item={{ para: '/design-system', rotulo: 'Design system', icone: <Palette /> }} aoNavegar={aoNavegar} />
      </div>
    </nav>
  )
}

function ItemNavegacao({ item, aoNavegar }: { item: ItemMenu; aoNavegar?: () => void }) {
  return (
    <NavLink
      to={item.para}
      end={item.fim}
      onClick={aoNavegar}
      className={({ isActive }) => cn(s.item, isActive && s.ativo)}
    >
      <span className={s.itemIcone}>{item.icone}</span>
      {item.rotulo}
      {!!item.contagem && <span className={s.contagem}>{item.contagem}</span>}
    </NavLink>
  )
}

function Usuario() {
  return (
    <div className={s.usuario}>
      <Avatar nome="Recepção Central" tamanho="sm" />
      <div className={s.usuarioTexto}>
        <p className={s.usuarioNome}>Recepção Central</p>
        <p className={s.usuarioLocal}>Térreo · Bloco A</p>
      </div>
    </div>
  )
}

function BuscaGlobal() {
  const navegar = useNavigate()
  const [valor, setValor] = useState('')
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault()
        navegar(`/pacientes?busca=${encodeURIComponent(valor)}`)
        setValor('')
      }}
      className={s.busca}
    >
      <Search className={s.buscaIcone} aria-hidden />
      <input
        value={valor}
        onChange={(e) => setValor(e.target.value)}
        placeholder="Buscar paciente por nome ou CPF"
        aria-label="Buscar paciente"
        className={s.buscaCampo}
      />
    </form>
  )
}

export function Layout() {
  const [menuAberto, setMenuAberto] = useState(false)
  const { tema, alternar } = useTema()
  const local = useLocation()
  const contadores = useContadores()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [local.pathname])

  return (
    <div className={s.app}>
      <a
        href="#conteudo"
        className={s.pular}
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('conteudo')?.focus()
        }}
      >
        Pular para o conteúdo
      </a>

      <aside className={s.lateral}>
        <div className={s.marcaLateral}>
          <Logo />
        </div>
        <Navegacao contadores={contadores} />
        <Usuario />
      </aside>

      {menuAberto && (
        <div className={s.gaveta}>
          <div className={s.gavetaFundo} onClick={() => setMenuAberto(false)} aria-hidden />
          <aside className={s.gavetaPainel}>
            <div className={s.gavetaTopo}>
              <Logo />
              <BotaoIcone rotulo="Fechar menu" onClick={() => setMenuAberto(false)}>
                <X />
              </BotaoIcone>
            </div>
            <Navegacao aoNavegar={() => setMenuAberto(false)} contadores={contadores} />
            <Usuario />
          </aside>
        </div>
      )}

      <div className={s.coluna}>
        <header className={s.topo}>
          <BotaoIcone rotulo="Abrir menu" onClick={() => setMenuAberto(true)} className={s.abrirMenu}>
            <Menu />
          </BotaoIcone>
          <Logo className={s.logoTopo} />
          <BuscaGlobal />
          <div className={s.direita}>
            <div className={s.data}>
              <p className={s.dataDia}>{diaDaSemana(hoje())}</p>
              <p className={s.dataCompleta}>{formatarDataLonga(hoje())}</p>
            </div>
            <BotaoIcone rotulo={tema === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'} onClick={alternar}>
              {tema === 'dark' ? <Sun /> : <Moon />}
            </BotaoIcone>
          </div>
        </header>
        <main id="conteudo" tabIndex={-1} className={s.conteudo}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
