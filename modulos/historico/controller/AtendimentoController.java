package br.pucminas.vitalis.historico.controller;

import br.pucminas.vitalis.historico.dto.AtendimentoResumo;
import br.pucminas.vitalis.historico.service.HistoricoService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
public class AtendimentoController {

    private final HistoricoService service;

    public AtendimentoController(HistoricoService service) {
        this.service = service;
    }

    @GetMapping("/atendimentos")
    public List<AtendimentoResumo> listar(
            @RequestParam(required = false) Long pacienteId,
            @RequestParam(required = false) Long profissionalId,
            @RequestParam(required = false) String situacao,
            @RequestParam(required = false) String modalidade,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate de,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate ate) {
        return service.listar(pacienteId, profissionalId, situacao, modalidade, de, ate);
    }

    @GetMapping("/pacientes/{id}/historico")
    public List<AtendimentoResumo> historico(
            @PathVariable Long id,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate de,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate ate) {
        return service.historicoDoPaciente(id, de, ate);
    }
}
