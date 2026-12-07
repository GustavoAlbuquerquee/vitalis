import { useState } from 'react'
import { Activity, BedDouble, ClipboardCheck, DoorOpen } from 'lucide-react'
import { CabecalhoCartao, CabecalhoPagina, Campo, Cartao, CorpoCartao, Entrada, Metrica, Pagina, Tabela, Td, Th } from '@/ds'
import { api } from '@/api/vitalis'
import { useCarregar } from '@/api/useCarregar'
import { ErroApi } from '@/componentes/ErroApi'
import { modalidades, situacaoQuarto } from '@/lib/rotulos'
import type { ModalidadeAtendimento, SituacaoQuarto } from '@/tipos/dominio'
import s from './Indicadores.module.css'

export function Indicadores() {
  const [periodo, setPeriodo] = useState({ inicio: '', fim: '' })
  const painel = useCarregar(() => api.indicadores({ inicio: periodo.inicio || undefined, fim: periodo.fim || undefined }), [periodo])
  const dados = painel.dados
  const totalModalidades = Object.values(dados?.atendimentosPorModalidade ?? {}).reduce((a, b) => a + b, 0)

  return (
    <Pagina>
      <CabecalhoPagina
        titulo="Indicadores gerenciais"
        descricao="Contagens calculadas pela API em GET /indicadores, com o período opcional."
        migalhas={[{ rotulo: 'Gestão' }, { rotulo: 'Indicadores' }]}
        acoes={
          <div className={s.acoes}>
            <Campo rotulo="Início do período">
              {(p) => <Entrada {...p} type="date" value={periodo.inicio} onChange={(e) => setPeriodo({ ...periodo, inicio: e.target.value })} />}
            </Campo>
            <Campo rotulo="Fim do período">
              {(p) => <Entrada {...p} type="date" value={periodo.fim} onChange={(e) => setPeriodo({ ...periodo, fim: e.target.value })} />}
            </Campo>
          </div>
        }
      />
      <ErroApi erro={painel.erro} />
      <div className={`${s.grade} ${s.quatro}`}>
        <Metrica rotulo="Consultas realizadas" icone={<ClipboardCheck />} valor={dados?.consultasRealizadas.quantidade ?? 0} detalhe={periodo.inicio || periodo.fim ? 'No período selecionado' : 'Em todo o histórico'} />
        <Metrica rotulo="Quartos disponíveis" icone={<DoorOpen />} valor={dados?.ocupacaoQuartos.disponiveis ?? 0} unidade={`/ ${dados?.ocupacaoQuartos.total ?? 0}`} detalhe={`${dados?.ocupacaoQuartos.leitosLivres ?? 0} vagas livres`} />
        <Metrica rotulo="Quartos lotados" icone={<BedDouble />} valor={dados?.ocupacaoQuartos.ocupados ?? 0} detalhe={`${dados?.ocupacaoQuartos.leitosOcupados ?? 0} pacientes internados`} />
        <Metrica rotulo="Quartos bloqueados" icone={<Activity />} valor={dados?.ocupacaoQuartos.bloqueados ?? 0} detalhe="Manutenção ou interdição" />
      </div>
      <div className={`${s.grade} ${s.duas}`}>
        <Cartao>
          <CabecalhoCartao titulo="Atendimentos por modalidade" descricao={`${totalModalidades} atendimentos`} />
          <CorpoCartao className={s.pilha}>
            {Object.entries(dados?.atendimentosPorModalidade ?? {}).map(([modalidade, quantidade]) => (
              <div key={modalidade} className={s.linhaBarra}>
                <span>{modalidades[modalidade as ModalidadeAtendimento] ?? modalidade}</span>
                <div className={s.barra} role="img" aria-label={`${quantidade} de ${totalModalidades}`}>
                  <div className={s.barraValor} style={{ width: `${totalModalidades ? (quantidade / totalModalidades) * 100 : 0}%` }} />
                </div>
                <span className={s.mono}>{quantidade}</span>
              </div>
            ))}
          </CorpoCartao>
        </Cartao>
        <Cartao>
          <CabecalhoCartao titulo="Atendimentos por profissional" descricao="Do maior para o menor" />
          <Tabela>
            <thead>
              <tr>
                <Th>Profissional</Th>
                <Th>Atendimentos</Th>
              </tr>
            </thead>
            <tbody>
              {dados?.atendimentosPorProfissional.map((p) => (
                <tr key={p.profissionalId}>
                  <Td>{p.profissionalNome}</Td>
                  <Td className={s.mono}>{p.quantidade}</Td>
                </tr>
              ))}
            </tbody>
          </Tabela>
        </Cartao>
      </div>
      <Cartao>
        <CabecalhoCartao titulo="Quartos por situação" />
        <Tabela>
          <thead>
            <tr>
              <Th>Situação</Th>
              <Th>Quartos</Th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(dados?.ocupacaoQuartos.porSituacao ?? {}).map(([chave, quantidade]) => (
              <tr key={chave}>
                <Td>{situacaoQuarto[chave as SituacaoQuarto]?.rotulo ?? chave}</Td>
                <Td className={s.mono}>{quantidade}</Td>
              </tr>
            ))}
          </tbody>
        </Tabela>
      </Cartao>
    </Pagina>
  )
}
