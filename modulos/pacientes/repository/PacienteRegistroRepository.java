package br.pucminas.vitalis.pacientes.repository;

import br.pucminas.vitalis.comum.repository.Armazem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PacienteRegistroRepository extends JpaRepository<PacienteRegistro, Long>, Armazem<PacienteRegistro> {

    @Override
    default PacienteRegistro salvar(PacienteRegistro registro) {
        return save(registro);
    }

    @Override
    default List<PacienteRegistro> todos() {
        return findAll();
    }
}
