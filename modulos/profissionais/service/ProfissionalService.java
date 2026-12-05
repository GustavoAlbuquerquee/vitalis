package br.pucminas.vitalis.profissionais.service;

import br.pucminas.vitalis.comum.service.ProfissionalIncompativelException;
import br.pucminas.vitalis.profissionais.model.Cirurgiao;
import br.pucminas.vitalis.profissionais.model.ProfissionalSaude;

/** Fronteira de leitura para módulos que referenciam profissionais. */
public interface ProfissionalService {

    ProfissionalSaude buscarPorId(Long id);

    default Cirurgiao buscarCirurgiao(Long id) {
        ProfissionalSaude profissional = buscarPorId(id);
        if (!(profissional instanceof Cirurgiao)) {
            throw new ProfissionalIncompativelException(
                    "O profissional " + profissional.getNome() + " não é cirurgião e não está habilitado "
                            + "a realizar procedimentos cirúrgicos");
        }
        if (!profissional.isAtivo()) {
            throw new ProfissionalIncompativelException(
                    "O cirurgião " + profissional.getNome() + " está inativo e não está habilitado "
                            + "a realizar procedimentos cirúrgicos");
        }
        return (Cirurgiao) profissional;
    }
}
