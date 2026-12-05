package br.pucminas.vitalis.comum.service;

public class QuartoSemVagasException extends RegraDeNegocioException {

    private final String numeroQuarto;
    private final int capacidadeMaxima;

    public QuartoSemVagasException(String numeroQuarto, int capacidadeMaxima) {
        super("QUARTO_SEM_VAGAS",
                "O quarto " + numeroQuarto + " não possui vagas: a capacidade máxima de "
                        + capacidadeMaxima + " pacientes já foi atingida");
        this.numeroQuarto = numeroQuarto;
        this.capacidadeMaxima = capacidadeMaxima;
    }

    public String getNumeroQuarto() {
        return numeroQuarto;
    }

    public int getCapacidadeMaxima() {
        return capacidadeMaxima;
    }
}
