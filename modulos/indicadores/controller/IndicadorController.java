package br.pucminas.vitalis.indicadores.controller;

import br.pucminas.vitalis.indicadores.dto.AtendimentosProfissionalResponse;
import br.pucminas.vitalis.indicadores.dto.ConsultasRealizadasResponse;
import br.pucminas.vitalis.indicadores.dto.OcupacaoQuartosResponse;
import br.pucminas.vitalis.indicadores.dto.PainelIndicadoresResponse;
import br.pucminas.vitalis.indicadores.service.IndicadorService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/indicadores")
public class IndicadorController {

    private final IndicadorService service;

    public IndicadorController(IndicadorService service) {
        this.service = service;
    }

    @GetMapping
    public PainelIndicadoresResponse painel(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fim) {
        return service.painel(inicio, fim);
    }

    @GetMapping("/consultas-realizadas")
    public ConsultasRealizadasResponse consultasRealizadas(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fim) {
        return service.consultasRealizadas(inicio, fim);
    }

    @GetMapping("/atendimentos-por-modalidade")
    public Map<String, Long> atendimentosPorModalidade(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fim) {
        return service.atendimentosPorModalidade(inicio, fim);
    }

    @GetMapping("/ocupacao-quartos")
    public OcupacaoQuartosResponse ocupacaoQuartos() {
        return service.ocupacaoQuartos();
    }

    @GetMapping("/atendimentos-por-profissional")
    public List<AtendimentosProfissionalResponse> atendimentosPorProfissional(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fim) {
        return service.atendimentosPorProfissional(inicio, fim);
    }
}
