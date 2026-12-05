package br.pucminas.vitalis.historico.service;

import br.pucminas.vitalis.comum.model.Atendimento;
import br.pucminas.vitalis.comum.service.AgendaService;
import br.pucminas.vitalis.comum.service.Filtros;
import br.pucminas.vitalis.historico.dto.AtendimentoResumo;
import br.pucminas.vitalis.pacientes.service.PacienteAtendimentoService;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.function.Function;
import java.util.function.Predicate;

@Service
public class HistoricoService {

    public static final Comparator<Atendimento<?, ?>> MAIS_RECENTES_PRIMEIRO =
            Comparator.<Atendimento<?, ?>, java.time.LocalDateTime>comparing(Atendimento::getInicio).reversed()
                    .thenComparing(Atendimento::getModalidadeAtendimento)
                    .thenComparing(Atendimento::getId);

    private final AgendaService agenda;
    private final PacienteAtendimentoService pacientes;

    public HistoricoService(AgendaService agenda, PacienteAtendimentoService pacientes) {
        this.agenda = agenda;
        this.pacientes = pacientes;
    }

    public List<Atendimento<?, ?>> todos() {
        return agenda.listarAtendimentos();
    }

    public <R> List<R> consultar(Predicate<? super Atendimento<?, ?>> criterio,
                                 Comparator<? super Atendimento<?, ?>> ordem,
                                 Function<? super Atendimento<?, ?>, ? extends R> projecao) {
        return Filtros.aplicar(todos(), criterio, ordem, projecao);
    }

    public List<AtendimentoResumo> listar(Long pacienteId, Long profissionalId, String situacao, String modalidade,
                                          LocalDate de, LocalDate ate) {
        Predicate<Atendimento<?, ?>> criterio = Filtros.<Atendimento<?, ?>, Long>igual(a -> a.getPaciente().getId(), pacienteId)
                .and(Filtros.<Atendimento<?, ?>, Long>igual(a -> a.getProfissional().getId(), profissionalId))
                .and(Filtros.<Atendimento<?, ?>, String>igual(Atendimento::getSituacaoAtendimento, normalizar(situacao)))
                .and(Filtros.<Atendimento<?, ?>, String>igual(Atendimento::getModalidadeAtendimento, normalizar(modalidade)))
                .and(periodo(de, ate));
        return consultar(criterio, MAIS_RECENTES_PRIMEIRO, AtendimentoResumo::new);
    }

    public List<AtendimentoResumo> historicoDoPaciente(Long pacienteId, LocalDate de, LocalDate ate) {
        pacientes.buscarPorId(pacienteId);
        return listar(pacienteId, null, null, null, de, ate);
    }

    public static Predicate<Atendimento<?, ?>> periodo(LocalDate de, LocalDate ate) {
        if (de == null && ate == null) {
            return Filtros.todos();
        }
        return Filtros.entre(a -> a.getInicio().toLocalDate(), de, ate);
    }

    private static String normalizar(String valor) {
        return valor == null || valor.trim().isEmpty() ? null : valor.trim().toUpperCase(java.util.Locale.ROOT);
    }
}
