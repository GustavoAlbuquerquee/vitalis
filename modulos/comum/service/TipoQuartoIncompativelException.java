package br.pucminas.vitalis.comum.service;

import org.springframework.http.HttpStatus;

public class TipoQuartoIncompativelException extends RegraDeNegocioException {

    private final String tipo;
    private final int capacidadeInformada;
    private final int capacidadeMinima;
    private final int capacidadeMaxima;

    public TipoQuartoIncompativelException(String tipo, int capacidadeInformada,
                                           int capacidadeMinima, int capacidadeMaxima) {
        super("TIPO_QUARTO_INCOMPATIVEL", HttpStatus.UNPROCESSABLE_ENTITY,
                "O quarto do tipo " + tipo + " admite " + faixa(capacidadeMinima, capacidadeMaxima)
                        + ", mas a capacidade informada foi " + capacidadeInformada);
        this.tipo = tipo;
        this.capacidadeInformada = capacidadeInformada;
        this.capacidadeMinima = capacidadeMinima;
        this.capacidadeMaxima = capacidadeMaxima;
    }

    private static String faixa(int minima, int maxima) {
        if (minima == maxima) {
            return minima == 1 ? "1 leito" : minima + " leitos";
        }
        return "de " + minima + " a " + maxima + " leitos";
    }

    public String getTipo() {
        return tipo;
    }

    public int getCapacidadeInformada() {
        return capacidadeInformada;
    }

    public int getCapacidadeMinima() {
        return capacidadeMinima;
    }

    public int getCapacidadeMaxima() {
        return capacidadeMaxima;
    }
}
