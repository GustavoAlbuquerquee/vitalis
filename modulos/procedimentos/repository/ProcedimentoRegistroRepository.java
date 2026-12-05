package br.pucminas.vitalis.procedimentos.repository;

import br.pucminas.vitalis.comum.repository.Armazem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProcedimentoRegistroRepository extends JpaRepository<ProcedimentoRegistro, Long>, Armazem<ProcedimentoRegistro> {

    @Override
    default ProcedimentoRegistro salvar(ProcedimentoRegistro registro) {
        return save(registro);
    }

    @Override
    default List<ProcedimentoRegistro> todos() {
        return findAll();
    }
}
