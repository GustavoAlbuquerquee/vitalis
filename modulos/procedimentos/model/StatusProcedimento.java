package br.pucminas.vitalis.procedimentos.model;

import br.pucminas.vitalis.comum.model.EstadoTransicionavel;

public enum StatusProcedimento implements EstadoTransicionavel<StatusProcedimento> {
    AGENDADO,
    EM_ANDAMENTO,
    CONCLUIDO,
    CANCELADO;

    @Override
    public boolean permite(StatusProcedimento destino) {
        switch (this) {
            case AGENDADO:
                return destino == EM_ANDAMENTO || destino == CANCELADO;
            case EM_ANDAMENTO:
                return destino == CONCLUIDO || destino == CANCELADO;
            default:
                return false;
        }
    }
}
