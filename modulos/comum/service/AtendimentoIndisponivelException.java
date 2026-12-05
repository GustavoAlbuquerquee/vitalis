package br.pucminas.vitalis.comum.service;

public class AtendimentoIndisponivelException extends RegraDeNegocioException {

    public AtendimentoIndisponivelException(String mensagem) {
        super("ATENDIMENTO_INDISPONIVEL", mensagem);
    }
}
