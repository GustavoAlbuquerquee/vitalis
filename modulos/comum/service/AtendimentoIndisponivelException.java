package br.pucminas.vitalis.comum.service;

import org.springframework.http.HttpStatus;

import java.util.Collections;

public class AtendimentoIndisponivelException extends RegraDeNegocioException {

    public AtendimentoIndisponivelException(String mensagem) {
        super("ATENDIMENTO_INDISPONIVEL", mensagem);
    }

    public AtendimentoIndisponivelException(String mensagem, String detalhe) {
        super("ATENDIMENTO_INDISPONIVEL", HttpStatus.CONFLICT, mensagem, Collections.singletonList(detalhe));
    }
}
