package br.pucminas.vitalis.indicadores.dto;

import br.pucminas.vitalis.quartos.model.SituacaoQuarto;

import java.util.Map;

public class OcupacaoQuartosResponse {

    private final long total;
    private final long disponiveis;
    private final long ocupados;
    private final long bloqueados;
    private final long leitosLivres;
    private final long leitosOcupados;
    private final Map<SituacaoQuarto, Long> porSituacao;

    public OcupacaoQuartosResponse(long total, long disponiveis, long ocupados, long bloqueados,
                                   long leitosLivres, long leitosOcupados, Map<SituacaoQuarto, Long> porSituacao) {
        this.total = total;
        this.disponiveis = disponiveis;
        this.ocupados = ocupados;
        this.bloqueados = bloqueados;
        this.leitosLivres = leitosLivres;
        this.leitosOcupados = leitosOcupados;
        this.porSituacao = porSituacao;
    }

    public long getTotal() { return total; }
    public long getDisponiveis() { return disponiveis; }
    public long getOcupados() { return ocupados; }
    public long getBloqueados() { return bloqueados; }
    public long getLeitosLivres() { return leitosLivres; }
    public long getLeitosOcupados() { return leitosOcupados; }
    public Map<SituacaoQuarto, Long> getPorSituacao() { return porSituacao; }
}
