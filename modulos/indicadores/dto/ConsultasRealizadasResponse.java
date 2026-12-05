package br.pucminas.vitalis.indicadores.dto;

import java.time.LocalDate;

public class ConsultasRealizadasResponse {

    private final LocalDate inicio;
    private final LocalDate fim;
    private final long quantidade;

    public ConsultasRealizadasResponse(LocalDate inicio, LocalDate fim, long quantidade) {
        this.inicio = inicio;
        this.fim = fim;
        this.quantidade = quantidade;
    }

    public LocalDate getInicio() { return inicio; }
    public LocalDate getFim() { return fim; }
    public long getQuantidade() { return quantidade; }
}
