package br.pucminas.vitalis.quartos.model;

import br.pucminas.vitalis.comum.service.TipoQuartoIncompativelException;

public enum TipoQuarto {
    ENFERMARIA(2, 6),
    APARTAMENTO(1, 2),
    UTI(1, 1),
    ISOLAMENTO(1, 1);

    private final int capacidadeMinima;
    private final int capacidadeMaxima;

    TipoQuarto(int capacidadeMinima, int capacidadeMaxima) {
        this.capacidadeMinima = capacidadeMinima;
        this.capacidadeMaxima = capacidadeMaxima;
    }

    public int getCapacidadeMinima() {
        return capacidadeMinima;
    }

    public int getCapacidadeMaxima() {
        return capacidadeMaxima;
    }

    public boolean admiteCapacidade(int capacidade) {
        return capacidade >= capacidadeMinima && capacidade <= capacidadeMaxima;
    }

    public void validarCapacidade(int capacidade) {
        if (!admiteCapacidade(capacidade)) {
            throw new TipoQuartoIncompativelException(name(), capacidade, capacidadeMinima, capacidadeMaxima);
        }
    }
}
