package br.pucminas.vitalis.comum.service;

import org.springframework.http.HttpStatus;

public class ProfissionalIncompativelException extends RegraDeNegocioException {

    public ProfissionalIncompativelException(String mensagem) {
        super("PROFISSIONAL_INCOMPATIVEL", HttpStatus.UNPROCESSABLE_ENTITY, mensagem);
    }
}
