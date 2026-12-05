package br.pucminas.vitalis.consultas.repository;

import br.pucminas.vitalis.comum.repository.Armazem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ConsultaRegistroRepository extends JpaRepository<ConsultaRegistro, Long>, Armazem<ConsultaRegistro> {

    @Override
    default ConsultaRegistro salvar(ConsultaRegistro registro) {
        return save(registro);
    }

    @Override
    default List<ConsultaRegistro> todos() {
        return findAll();
    }
}
