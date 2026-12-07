import { Alerta, Campo, Entrada, Selecao } from '@/ds'
import { faixaDeLeitos, tiposQuarto } from '@/lib/rotulos'
import type { TipoQuarto } from '@/tipos/dominio'

const tipos = Object.keys(tiposQuarto) as TipoQuarto[]

export interface DadosFormularioQuarto {
  numero: string
  andar: string
  capacidade: string
  tipo: TipoQuarto
}

export function CamposQuarto({
  dados,
  aoMudar,
  erros,
}: {
  dados: DadosFormularioQuarto
  aoMudar: (campo: 'numero' | 'andar' | 'capacidade' | 'tipo', valor: string) => void
  erros: { numero?: string; andar?: string; capacidade?: string }
}) {
  const faixa = tiposQuarto[dados.tipo]
  const capacidade = Number(dados.capacidade)
  const fora = dados.capacidade !== '' && Number.isInteger(capacidade) && capacidade > 0 && (capacidade < faixa.minimo || capacidade > faixa.maximo)
  return (
    <>
      <Campo rotulo="Número" obrigatorio erro={erros.numero} ajuda="Único no hospital, inclusive entre os desativados.">
        {(p) => <Entrada {...p} mono value={dados.numero} onChange={(e) => aoMudar('numero', e.target.value)} placeholder="Ex.: 207" required />}
      </Campo>
      <Campo rotulo="Andar" obrigatorio erro={erros.andar}>
        {(p) => <Entrada {...p} type="number" inputMode="numeric" mono value={dados.andar} onChange={(e) => aoMudar('andar', e.target.value)} required />}
      </Campo>
      <Campo rotulo="Tipo" obrigatorio ajuda={`${faixa.rotulo}: ${faixaDeLeitos(dados.tipo)}.`}>
        {(p) => (
          <Selecao {...p} value={dados.tipo} onChange={(e) => aoMudar('tipo', e.target.value)}>
            {tipos.map((t) => (
              <option key={t} value={t}>
                {tiposQuarto[t].rotulo} ({faixaDeLeitos(t)})
              </option>
            ))}
          </Selecao>
        )}
      </Campo>
      <Campo rotulo="Capacidade máxima" obrigatorio erro={erros.capacidade} ajuda={`Leitos no quarto (RN5). ${faixa.rotulo} aceita ${faixaDeLeitos(dados.tipo)}.`}>
        {(p) => <Entrada {...p} type="number" inputMode="numeric" min={1} mono value={dados.capacidade} onChange={(e) => aoMudar('capacidade', e.target.value)} required />}
      </Campo>
      {fora && (
        <Alerta tom="warn" titulo="Capacidade fora da regra do tipo">
          {faixa.rotulo} aceita {faixaDeLeitos(dados.tipo)}. A API vai recusar este cadastro com o erro 422 (TIPO_QUARTO_INCOMPATIVEL).
        </Alerta>
      )}
    </>
  )
}

export function validarQuarto(dados: { numero: string; andar: string; capacidade: string }) {
  return {
    numero: !dados.numero.trim() ? 'Informe o número do quarto.' : undefined,
    andar: dados.andar === '' || !Number.isInteger(Number(dados.andar)) ? 'Informe o andar.' : undefined,
    capacidade: !Number.isInteger(Number(dados.capacidade)) || Number(dados.capacidade) <= 0 ? 'A capacidade máxima deve ser maior que zero.' : undefined,
  }
}
