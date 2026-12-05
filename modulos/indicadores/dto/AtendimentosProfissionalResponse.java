package br.pucminas.vitalis.indicadores.dto;

public class AtendimentosProfissionalResponse {

    private final Long profissionalId;
    private final String profissionalNome;
    private final long quantidade;

    public AtendimentosProfissionalResponse(Long profissionalId, String profissionalNome, long quantidade) {
        this.profissionalId = profissionalId;
        this.profissionalNome = profissionalNome;
        this.quantidade = quantidade;
    }

    public Long getProfissionalId() { return profissionalId; }
    public String getProfissionalNome() { return profissionalNome; }
    public long getQuantidade() { return quantidade; }
}
