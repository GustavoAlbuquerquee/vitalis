package br.pucminas.vitalis.profissionais.service;

import br.pucminas.vitalis.comum.model.Campos;
import br.pucminas.vitalis.comum.service.AgendaService;
import br.pucminas.vitalis.profissionais.model.Especialidade;
import br.pucminas.vitalis.profissionais.model.ProfissionalSaude;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.function.Function;
import java.util.function.Predicate;

@Service
public class ProfissionalDisponivelService {

    private final ProfissionalCadastroService cadastro;
    private final AgendaService agenda;

    public ProfissionalDisponivelService(ProfissionalCadastroService cadastro, AgendaService agenda) {
        this.cadastro = cadastro;
        this.agenda = agenda;
    }

    public static Predicate<ProfissionalSaude> atendeEm(LocalDateTime inicio, LocalDateTime fim) {
        return profissional -> profissional.estaDisponivelEm(inicio, fim);
    }

    public Predicate<ProfissionalSaude> livreNaAgenda(LocalDateTime inicio, LocalDateTime fim) {
        return profissional -> agenda.profissionalLivre(profissional.getId(), inicio, fim);
    }

    public List<ProfissionalSaude> listar(Especialidade area, LocalDateTime inicio, LocalDateTime fim) {
        Campos.exigir(inicio != null && fim != null && inicio.isBefore(fim),
                "O fim do período deve ser posterior ao início");
        Predicate<ProfissionalSaude> criterio = ProfissionalCadastroService.ATIVO
                .and(ProfissionalCadastroService.naArea(area))
                .and(atendeEm(inicio, fim))
                .and(livreNaAgenda(inicio, fim));
        return cadastro.consultar(criterio, ProfissionalCadastroService.POR_NOME, Function.identity());
    }
}
