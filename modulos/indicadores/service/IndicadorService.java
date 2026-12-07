package br.pucminas.vitalis.indicadores.service;

import br.pucminas.vitalis.comum.model.Atendimento;
import br.pucminas.vitalis.comum.model.Campos;
import br.pucminas.vitalis.comum.service.Filtros;
import br.pucminas.vitalis.consultas.model.Consulta;
import br.pucminas.vitalis.consultas.model.StatusConsulta;
import br.pucminas.vitalis.historico.service.HistoricoService;
import br.pucminas.vitalis.indicadores.dto.AtendimentosProfissionalResponse;
import br.pucminas.vitalis.indicadores.dto.ConsultasRealizadasResponse;
import br.pucminas.vitalis.indicadores.dto.OcupacaoQuartosResponse;
import br.pucminas.vitalis.indicadores.dto.PainelIndicadoresResponse;
import br.pucminas.vitalis.quartos.model.Quarto;
import br.pucminas.vitalis.quartos.model.SituacaoQuarto;
import br.pucminas.vitalis.quartos.service.QuartoService;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;

@Service
public class IndicadorService {

    public static final Predicate<Atendimento<?, ?>> CONSULTA = atendimento -> atendimento instanceof Consulta;
    public static final Predicate<Atendimento<?, ?>> REALIZADA = atendimento -> atendimento instanceof Consulta
            && ((Consulta) atendimento).getStatus() == StatusConsulta.CONCLUIDA;
    public static final Predicate<Quarto> BLOQUEADO = quarto -> quarto.getBloqueio() != null;

    private final HistoricoService historico;
    private final QuartoService quartos;

    public IndicadorService(HistoricoService historico, QuartoService quartos) {
        this.historico = historico;
        this.quartos = quartos;
    }

    public long contarAtendimentos(Predicate<? super Atendimento<?, ?>> criterio) {
        return Filtros.contar(historico.todos(), criterio);
    }

    public <K extends Comparable<? super K>> Map<K, Long> agruparAtendimentos(
            Predicate<? super Atendimento<?, ?>> criterio, Function<? super Atendimento<?, ?>, ? extends K> agrupador) {
        return Filtros.contarPor(historico.todos(), criterio, agrupador);
    }

    public <K extends Comparable<? super K>> Map<K, Long> agruparQuartos(
            Predicate<? super Quarto> criterio, Function<? super Quarto, ? extends K> agrupador) {
        return Filtros.contarPor(quartos.todos(), criterio, agrupador);
    }

    public ConsultasRealizadasResponse consultasRealizadas(LocalDate inicio, LocalDate fim) {
        validarPeriodo(inicio, fim);
        long quantidade = contarAtendimentos(REALIZADA.and(HistoricoService.periodo(inicio, fim)));
        return new ConsultasRealizadasResponse(inicio, fim, quantidade);
    }

    public Map<String, Long> atendimentosPorModalidade(LocalDate inicio, LocalDate fim) {
        validarPeriodo(inicio, fim);
        return agruparAtendimentos(HistoricoService.periodo(inicio, fim), Atendimento::getModalidadeAtendimento);
    }

    public OcupacaoQuartosResponse ocupacaoQuartos() {
        List<Quarto> todos = quartos.consultar(QuartoService.ATIVO, QuartoService.POR_NUMERO, Function.identity());
        Map<SituacaoQuarto, Long> porSituacao = agruparQuartos(QuartoService.ATIVO, Quarto::getSituacao);
        Map<Boolean, Long> disponibilidade = todos.stream()
                .collect(Collectors.partitioningBy(Quarto::estaDisponivel, Collectors.counting()));
        long bloqueados = Filtros.contar(todos, BLOQUEADO);
        long leitosOcupados = todos.stream().mapToLong(Quarto::getOcupacaoAtual).sum();
        long leitosLivres = todos.stream().mapToLong(Quarto::getVagasDisponiveis).sum();
        return new OcupacaoQuartosResponse(todos.size(), disponibilidade.get(true),
                disponibilidade.get(false) - bloqueados, bloqueados, leitosLivres, leitosOcupados, porSituacao);
    }

    public List<AtendimentosProfissionalResponse> atendimentosPorProfissional(LocalDate inicio, LocalDate fim) {
        validarPeriodo(inicio, fim);
        Map<Long, String> nomes = historico.todos().stream()
                .collect(Collectors.toMap(a -> a.getProfissional().getId(), a -> a.getProfissional().getNome(),
                        (primeiro, segundo) -> primeiro));
        Map<Long, Long> contagem = agruparAtendimentos(HistoricoService.periodo(inicio, fim),
                a -> a.getProfissional().getId());
        return contagem.entrySet().stream()
                .map(item -> new AtendimentosProfissionalResponse(item.getKey(), nomes.get(item.getKey()), item.getValue()))
                .sorted(Comparator.comparingLong(AtendimentosProfissionalResponse::getQuantidade).reversed()
                        .thenComparing(AtendimentosProfissionalResponse::getProfissionalNome))
                .collect(Collectors.toList());
    }

    public PainelIndicadoresResponse painel(LocalDate inicio, LocalDate fim) {
        return new PainelIndicadoresResponse(consultasRealizadas(inicio, fim), atendimentosPorModalidade(inicio, fim),
                ocupacaoQuartos(), atendimentosPorProfissional(inicio, fim));
    }

    private static void validarPeriodo(LocalDate inicio, LocalDate fim) {
        Campos.exigir(inicio == null || fim == null || !fim.isBefore(inicio),
                "A data final do período não pode anteceder a data inicial");
    }
}
