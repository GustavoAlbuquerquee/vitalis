package br.pucminas.vitalis.indicadores.dto;

import java.util.List;
import java.util.Map;

public class PainelIndicadoresResponse {

    private final ConsultasRealizadasResponse consultasRealizadas;
    private final Map<String, Long> atendimentosPorModalidade;
    private final OcupacaoQuartosResponse ocupacaoQuartos;
    private final List<AtendimentosProfissionalResponse> atendimentosPorProfissional;

    public PainelIndicadoresResponse(ConsultasRealizadasResponse consultasRealizadas,
                                     Map<String, Long> atendimentosPorModalidade,
                                     OcupacaoQuartosResponse ocupacaoQuartos,
                                     List<AtendimentosProfissionalResponse> atendimentosPorProfissional) {
        this.consultasRealizadas = consultasRealizadas;
        this.atendimentosPorModalidade = atendimentosPorModalidade;
        this.ocupacaoQuartos = ocupacaoQuartos;
        this.atendimentosPorProfissional = atendimentosPorProfissional;
    }

    public ConsultasRealizadasResponse getConsultasRealizadas() { return consultasRealizadas; }
    public Map<String, Long> getAtendimentosPorModalidade() { return atendimentosPorModalidade; }
    public OcupacaoQuartosResponse getOcupacaoQuartos() { return ocupacaoQuartos; }
    public List<AtendimentosProfissionalResponse> getAtendimentosPorProfissional() { return atendimentosPorProfissional; }
}
