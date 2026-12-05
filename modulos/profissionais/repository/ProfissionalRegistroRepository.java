package br.pucminas.vitalis.profissionais.repository;

import br.pucminas.vitalis.comum.repository.Armazem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProfissionalRegistroRepository extends JpaRepository<ProfissionalRegistro, Long>, Armazem<ProfissionalRegistro> {

    @Override
    default ProfissionalRegistro salvar(ProfissionalRegistro registro) {
        return save(registro);
    }

    @Override
    default List<ProfissionalRegistro> todos() {
        return findAll();
    }
}
