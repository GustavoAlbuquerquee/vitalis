package br.pucminas.vitalis.comum.service;

import org.springframework.http.HttpStatus;

import java.util.Collections;

public class QuartoOcupadoException extends RegraDeNegocioException {

    private final String numeroQuarto;

    public QuartoOcupadoException(String numeroQuarto) {
        super("QUARTO_OCUPADO", HttpStatus.CONFLICT,
                "O quarto " + numeroQuarto + " possui internação ativa e não pode ser alterado nem desativado",
                Collections.singletonList("Registre a alta, a transferência ou o cancelamento das internações "
                        + "ativas do quarto antes de alterá-lo"));
        this.numeroQuarto = numeroQuarto;
    }

    public String getNumeroQuarto() {
        return numeroQuarto;
    }
}
