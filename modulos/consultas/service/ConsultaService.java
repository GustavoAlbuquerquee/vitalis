package br.pucminas.vitalis.consultas.service;

import br.pucminas.vitalis.comum.model.Campos;
import br.pucminas.vitalis.comum.repository.Armazem;
import br.pucminas.vitalis.comum.service.*;
import br.pucminas.vitalis.consultas.dto.*;
import br.pucminas.vitalis.consultas.model.*;
import br.pucminas.vitalis.consultas.repository.ConsultaRegistro;
import br.pucminas.vitalis.consultas.repository.ConsultaRegistroRepository;
import br.pucminas.vitalis.consultas.repository.ConsultaRepository;
import br.pucminas.vitalis.pacientes.model.Paciente;
import br.pucminas.vitalis.pacientes.service.PacienteAtendimentoService;
import br.pucminas.vitalis.profissionais.model.ProfissionalSaude;
import br.pucminas.vitalis.profissionais.service.ProfissionalService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.time.*;
import java.util.*;
import java.util.function.Consumer;
import java.util.function.Function;
import java.util.function.Predicate;

@Service
public class ConsultaService {
    public static final Comparator<Consulta> POR_HORARIO =
            Comparator.comparing(Consulta::getInicio).thenComparing(Consulta::getId);
    public static final Comparator<Consulta> POR_PRIORIDADE =
            Comparator.comparingInt(Consulta::getPesoPrioridade).reversed()
                    .thenComparing(Consulta::getCriadoEm).thenComparing(Consulta::getId);
    private static final Set<SituacaoConsulta> SITUACOES_EM_ABERTO =
            EnumSet.of(SituacaoConsulta.AGUARDANDO, SituacaoConsulta.EM_ATENDIMENTO);
    public static final Predicate<Consulta> EMERGENCIA_EM_ABERTO =
            Filtros.<Consulta, ModalidadeConsulta>igual(Consulta::getModalidade, ModalidadeConsulta.EMERGENCIA)
                    .and(consulta -> SITUACOES_EM_ABERTO.contains(SituacaoConsulta.de(consulta)));

    private static final Logger LOGGER = LoggerFactory.getLogger(ConsultaService.class);

    private final ConsultaRepository repository;
    private final PacienteAtendimentoService pacientes;
    private final ProfissionalService profissionais;
    private final AgendaService agenda;
    private final Clock clock;
    private final Armazem<ConsultaRegistro> armazem;

    public ConsultaService(ConsultaRepository repository, PacienteAtendimentoService pacientes,
                           ProfissionalService profissionais, AgendaService agenda, Clock clock) {
        this(repository, pacientes, profissionais, agenda, clock, Armazem.<ConsultaRegistro>volatil());
    }

    @Autowired
    public ConsultaService(ConsultaRepository repository, PacienteAtendimentoService pacientes,
                           ProfissionalService profissionais, AgendaService agenda, Clock clock,
                           ConsultaRegistroRepository armazem) {
        this(repository, pacientes, profissionais, agenda, clock, (Armazem<ConsultaRegistro>) armazem);
    }

    private ConsultaService(ConsultaRepository repository, PacienteAtendimentoService pacientes,
                            ProfissionalService profissionais, AgendaService agenda, Clock clock,
                            Armazem<ConsultaRegistro> armazem) {
        this.repository = repository;
        this.pacientes = pacientes;
        this.profissionais = profissionais;
        this.agenda = agenda;
        this.clock = clock;
        this.armazem = armazem;
        armazem.todos().stream()
                .sorted(Comparator.comparing(ConsultaRegistro::getId))
                .forEach(this::restaurar);
    }

    public ConsultaResponse criar(CriarConsultaRequest dados) {
        synchronized (agenda) {
            Campos.exigir(dados.modalidade != null, "Modalidade é obrigatória");
            Paciente paciente = pacientes.buscarPorId(dados.pacienteId);
            ProfissionalSaude profissional = profissionais.buscarPorId(dados.profissionalId);
            LocalDateTime agora = LocalDateTime.now(clock);
            Long id = repository.proximoId();
            Consulta consulta;
            if (dados.modalidade == ModalidadeConsulta.EMERGENCIA) {
                Campos.exigir(dados.data == null && dados.horario == null && dados.duracaoMinutos == null
                        && dados.especialidade == null, "Emergência não recebe agendamento ou especialidade");
                validarEmergenciaUnica(paciente);
                consulta = new AtendimentoEmergencia(id, paciente, profissional, dados.motivo, agora, dados.prioridade);
            } else {
                Campos.exigir(dados.prioridade == null, "Prioridade é exclusiva de emergência");
                Campos.exigir(dados.data != null && dados.horario != null && dados.duracaoMinutos != null,
                        "Data, horário e duração são obrigatórios para agendamento");
                LocalDateTime inicio = LocalDateTime.of(dados.data, dados.horario);
                Campos.exigir(!inicio.isBefore(agora), "Não é permitido agendar no passado");
                if (dados.modalidade == ModalidadeConsulta.ESPECIALIZADA) {
                    consulta = new ConsultaEspecializada(id, paciente, profissional, inicio,
                            dados.duracaoMinutos, dados.motivo, agora, agenda, dados.especialidade);
                } else {
                    Campos.exigir(dados.especialidade == null, "Rotina não recebe especialidade");
                    consulta = new ConsultaRotina(id, paciente, profissional, inicio,
                            dados.duracaoMinutos, dados.motivo, agora, agenda);
                }
            }
            consulta.validarCondicoes();
            repository.adicionar(consulta);
            persistir(consulta);
            return new ConsultaResponse(consulta);
        }
    }

    public ConsultaResponse buscar(Long id) {
        synchronized (agenda) { return new ConsultaResponse(entidade(id)); }
    }

    public <R> List<R> consultar(Predicate<? super Consulta> criterio, Comparator<? super Consulta> ordem,
                                 Function<? super Consulta, ? extends R> projecao) {
        synchronized (agenda) {
            return Filtros.aplicar(repository.listar(), criterio, ordem, projecao);
        }
    }

    public List<ConsultaResponse> listar(Long profissionalId, Long pacienteId, LocalDate data,
                                         SituacaoConsulta status, ModalidadeConsulta modalidade) {
        Campos.exigir(status != SituacaoConsulta.AGUARDANDO || modalidade == ModalidadeConsulta.EMERGENCIA,
                "O filtro AGUARDANDO exige modalidade EMERGENCIA");
        Predicate<Consulta> criterio = Filtros.<Consulta, Long>igual(c -> c.getProfissional().getId(), profissionalId)
                .and(Filtros.<Consulta, Long>igual(c -> c.getPaciente().getId(), pacienteId))
                .and(Filtros.<Consulta, LocalDate>igual(c -> c.getInicio().toLocalDate(), data))
                .and(Filtros.<Consulta, SituacaoConsulta>igual(SituacaoConsulta::de, status))
                .and(Filtros.<Consulta, ModalidadeConsulta>igual(Consulta::getModalidade, modalidade));
        Comparator<Consulta> ordem = modalidade == ModalidadeConsulta.EMERGENCIA ? POR_PRIORIDADE : POR_HORARIO;
        return consultar(criterio, ordem, ConsultaResponse::new);
    }

    public List<ConsultaResponse> filaDeEmergencia(SituacaoConsulta status) {
        return listar(null, null, null, status, ModalidadeConsulta.EMERGENCIA);
    }

    public ConsultaResponse confirmar(Long id) { return alterar(id, Consulta::confirmar); }
    public ConsultaResponse iniciar(Long id) {
        return alterar(id, c -> c.iniciar(LocalDateTime.now(clock)));
    }
    public ConsultaResponse concluir(Long id, String observacoes) {
        return alterar(id, c -> c.concluir(observacoes, LocalDateTime.now(clock)));
    }
    public ConsultaResponse registrarFalta(Long id) { return alterar(id, Consulta::registrarNaoComparecimento); }
    public ConsultaResponse registrarObservacoes(Long id, String observacoes) {
        return alterar(id, c -> c.registrarObservacoes(observacoes));
    }
    public void cancelar(Long id) { alterar(id, Consulta::cancelar); }

    private ConsultaResponse alterar(Long id, Consumer<Consulta> acao) {
        synchronized (agenda) {
            Consulta consulta = entidade(id);
            acao.accept(consulta);
            persistir(consulta);
            return new ConsultaResponse(consulta);
        }
    }

    private void validarEmergenciaUnica(Paciente paciente) {
        Predicate<Consulta> doPaciente = Filtros.<Consulta, Long>igual(c -> c.getPaciente().getId(), paciente.getId());
        if (Filtros.contar(repository.listar(), EMERGENCIA_EM_ABERTO.and(doPaciente)) > 0) {
            throw new AtendimentoIndisponivelException(
                    "O paciente já possui uma emergência aguardando ou em atendimento",
                    "Conclua ou cancele a emergência aberta do paciente antes de registrar outra");
        }
    }

    private Consulta entidade(Long id) {
        return repository.buscarPorId(id).orElseThrow(() -> new RecursoNaoEncontradoException("Consulta", id));
    }

    private void persistir(Consulta consulta) {
        armazem.salvar(ConsultaRegistro.de(consulta));
    }

    private void restaurar(ConsultaRegistro registro) {
        repository.reservarIdentificador(registro.getId());
        try {
            Paciente paciente = pacientes.buscarPorId(registro.getPacienteId());
            ProfissionalSaude profissional = profissionais.buscarPorId(registro.getProfissionalId());
            Consulta consulta;
            if (registro.getModalidade() == ModalidadeConsulta.EMERGENCIA) {
                AtendimentoEmergencia emergencia = new AtendimentoEmergencia(registro.getId(), paciente, profissional,
                        registro.getMotivo(), registro.getCriadoEm(), registro.getPrioridade());
                if (registro.getIniciadoEm() != null) {
                    emergencia.iniciar(registro.getIniciadoEm());
                }
                if (registro.getStatus() == StatusConsulta.CONCLUIDA) {
                    emergencia.concluir(registro.getObservacoes(), registro.getConcluidoEm());
                } else if (registro.getStatus() == StatusConsulta.CANCELADA) {
                    emergencia.cancelar();
                }
                consulta = emergencia;
            } else {
                consulta = registro.getModalidade() == ModalidadeConsulta.ESPECIALIZADA
                        ? new ConsultaEspecializada(registro.getId(), paciente, profissional, registro.getInicio(),
                                registro.getDuracaoMinutos(), registro.getMotivo(), registro.getCriadoEm(), agenda,
                                registro.getEspecialidade())
                        : new ConsultaRotina(registro.getId(), paciente, profissional, registro.getInicio(),
                                registro.getDuracaoMinutos(), registro.getMotivo(), registro.getCriadoEm(), agenda);
                reproduzirSituacao(consulta, registro.getStatus(), registro.getObservacoes());
            }
            repository.adicionar(consulta);
        } catch (HospitalException | IllegalArgumentException | IllegalStateException exception) {
            LOGGER.warn("Consulta {} não pôde ser restaurada: {}", registro.getId(), exception.getMessage());
        }
    }

    private static void reproduzirSituacao(Consulta consulta, StatusConsulta destino, String observacoes) {
        switch (destino) {
            case CONFIRMADA:
                consulta.confirmar();
                break;
            case EM_ATENDIMENTO:
                consulta.confirmar();
                consulta.iniciar();
                break;
            case CONCLUIDA:
                consulta.confirmar();
                consulta.iniciar();
                consulta.concluir(observacoes);
                break;
            case CANCELADA:
                consulta.cancelar();
                break;
            case NAO_COMPARECEU:
                consulta.registrarNaoComparecimento();
                break;
            default:
                break;
        }
    }
}
