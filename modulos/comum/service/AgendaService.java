package br.pucminas.vitalis.comum.service;

import br.pucminas.vitalis.comum.model.Atendimento;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class AgendaService {

    private static final List<Restricao> RESTRICOES = Arrays.asList(
            new Restricao(atendimento -> atendimento.getProfissional().getId(),
                    novo -> "O profissional já possui atendimento marcado neste horário",
                    "Escolha outro horário ou outro profissional livre neste período"),
            new Restricao(atendimento -> atendimento.getPaciente().getId(),
                    novo -> "O paciente já possui outro atendimento marcado neste horário",
                    "Escolha um horário em que o paciente não tenha outra consulta ou cirurgia marcada"),
            new Restricao(Atendimento::getLocalReservado,
                    novo -> "A sala cirúrgica " + novo.getLocalReservado()
                            + " já está reservada para outro procedimento neste período",
                    "Escolha outra sala cirúrgica ou outro horário para o procedimento"));

    private final List<FonteAgenda> fontes;

    public AgendaService(List<FonteAgenda> fontes) { this.fontes = new ArrayList<>(fontes); }

    public List<Atendimento<?, ?>> listarAtendimentos() {
        return fontes.stream()
                .flatMap(fonte -> fonte.listarAtendimentos().stream())
                .collect(Collectors.toList());
    }

    public void validarAusenciaDeConflito(Atendimento<?, ?> novo) {
        validarAusenciaDeConflito(novo, null);
    }

    public void validarAusenciaDeConflito(Atendimento<?, ?> novo, Atendimento<?, ?> atendimentoSubstituido) {
        List<Atendimento<?, ?>> ocupados = listarAtendimentos().stream()
                .filter(existente -> existente != novo && existente != atendimentoSubstituido)
                .filter(Atendimento::ocupaAgenda)
                .collect(Collectors.toList());
        for (Restricao restricao : RESTRICOES) {
            boolean conflito = ocupados.stream()
                    .anyMatch(existente -> novo.conflitaCom(existente, restricao.recurso));
            if (conflito) {
                throw new AtendimentoIndisponivelException(restricao.mensagem.apply(novo), restricao.detalhe);
            }
        }
    }

    public boolean estaLivre(Function<Atendimento<?, ?>, ?> recurso, Object valor,
                             LocalDateTime inicio, LocalDateTime fim) {
        return listarAtendimentos().stream()
                .filter(Atendimento::ocupaAgenda)
                .filter(existente -> valor != null && valor.equals(recurso.apply(existente)))
                .noneMatch(existente -> existente.sobrepoe(inicio, fim));
    }

    public boolean profissionalLivre(Long profissionalId, LocalDateTime inicio, LocalDateTime fim) {
        return estaLivre(atendimento -> atendimento.getProfissional().getId(), profissionalId, inicio, fim);
    }

    private static final class Restricao {
        private final Function<Atendimento<?, ?>, ?> recurso;
        private final Function<Atendimento<?, ?>, String> mensagem;
        private final String detalhe;

        private Restricao(Function<Atendimento<?, ?>, ?> recurso, Function<Atendimento<?, ?>, String> mensagem,
                          String detalhe) {
            this.recurso = recurso;
            this.mensagem = mensagem;
            this.detalhe = detalhe;
        }
    }
}
