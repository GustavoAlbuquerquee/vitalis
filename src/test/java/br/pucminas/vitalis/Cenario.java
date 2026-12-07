package br.pucminas.vitalis;

import br.pucminas.vitalis.comum.service.AgendaService;
import br.pucminas.vitalis.consultas.dto.ConsultaResponse;
import br.pucminas.vitalis.consultas.dto.CriarConsultaRequest;
import br.pucminas.vitalis.consultas.model.ModalidadeConsulta;
import br.pucminas.vitalis.consultas.model.PrioridadeEmergencia;
import br.pucminas.vitalis.consultas.repository.ConsultaRepositoryMemoria;
import br.pucminas.vitalis.consultas.service.ConsultaService;
import br.pucminas.vitalis.historico.service.HistoricoService;
import br.pucminas.vitalis.indicadores.service.IndicadorService;
import br.pucminas.vitalis.internacoes.dto.InternacaoRequest;
import br.pucminas.vitalis.internacoes.model.Internacao;
import br.pucminas.vitalis.internacoes.service.InternacaoService;
import br.pucminas.vitalis.pacientes.model.Paciente;
import br.pucminas.vitalis.pacientes.service.PacienteAtendimentoService;
import br.pucminas.vitalis.procedimentos.dto.ProcedimentoCirurgicoRequest;
import br.pucminas.vitalis.procedimentos.model.ProcedimentoCirurgico;
import br.pucminas.vitalis.procedimentos.repository.ProcedimentoRepositoryMemoria;
import br.pucminas.vitalis.procedimentos.service.ProcedimentoCirurgicoService;
import br.pucminas.vitalis.profissionais.dto.DisponibilidadeRequest;
import br.pucminas.vitalis.profissionais.dto.ProfissionalRequest;
import br.pucminas.vitalis.profissionais.model.DiaSemana;
import br.pucminas.vitalis.profissionais.model.Especialidade;
import br.pucminas.vitalis.profissionais.model.TipoProfissional;
import br.pucminas.vitalis.profissionais.service.ProfissionalCadastroService;
import br.pucminas.vitalis.quartos.dto.QuartoRequest;
import br.pucminas.vitalis.quartos.model.Quarto;
import br.pucminas.vitalis.quartos.model.TipoQuarto;
import br.pucminas.vitalis.quartos.service.QuartoService;
import br.pucminas.vitalis.comum.service.RecursoNaoEncontradoException;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.Arrays;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

public final class Cenario {

    public static final LocalDate SEGUNDA = LocalDate.of(2030, 1, 7);

    private final Map<Long, Paciente> cadastroPacientes = new ConcurrentHashMap<>();
    private final AtomicInteger registros = new AtomicInteger();

    public final Clock relogio = Clock.fixed(Instant.parse("2030-01-01T13:00:00Z"), ZoneId.of("America/Sao_Paulo"));
    public final PacienteAtendimentoService pacientes = id -> {
        Paciente paciente = cadastroPacientes.get(id);
        if (paciente == null) {
            throw new RecursoNaoEncontradoException("Paciente", id);
        }
        return paciente;
    };
    public final ProfissionalCadastroService profissionais = new ProfissionalCadastroService(pacientes);
    public final QuartoService quartos = new QuartoService();
    public final InternacaoService internacoes = new InternacaoService(quartos, pacientes, profissionais);
    public final ConsultaRepositoryMemoria repositorioConsultas = new ConsultaRepositoryMemoria();
    public final ProcedimentoRepositoryMemoria repositorioProcedimentos = new ProcedimentoRepositoryMemoria();
    public final AgendaService agenda = new AgendaService(
            Arrays.asList(repositorioConsultas, repositorioProcedimentos, internacoes));
    public final ConsultaService consultas = new ConsultaService(repositorioConsultas, pacientes, profissionais,
            agenda, relogio);
    public final ProcedimentoCirurgicoService procedimentos = new ProcedimentoCirurgicoService(
            repositorioProcedimentos, profissionais, pacientes, agenda);
    public final HistoricoService historico = new HistoricoService(agenda, pacientes);
    public final IndicadorService indicadores = new IndicadorService(historico, quartos);

    public Long paciente(String nome) {
        long id = cadastroPacientes.size() + 1L;
        cadastroPacientes.put(id, new Paciente(id, nome, "31999999999", "paciente" + id + "@vitalis.med.br",
                String.format("%011d", id)));
        return id;
    }

    public Paciente pacienteCadastrado(Long id) {
        return cadastroPacientes.get(id);
    }

    public Long clinico(String nome) {
        return profissional(TipoProfissional.CLINICO_GERAL, nome, null, null, true);
    }

    public Long especialista(String nome, Especialidade especialidade) {
        return profissional(TipoProfissional.ESPECIALISTA, nome, especialidade, null, true);
    }

    public Long cirurgiao(String nome, boolean ativo) {
        return profissional(TipoProfissional.CIRURGIAO, nome, null, "Cirurgia geral", ativo);
    }

    private Long profissional(TipoProfissional tipo, String nome, Especialidade especialidade,
                              String areaCirurgica, boolean ativo) {
        ProfissionalRequest request = new ProfissionalRequest();
        request.setTipo(tipo);
        request.setNome(nome);
        request.setRegistroProfissional("CRM-MG " + registros.incrementAndGet());
        request.setTelefone("31999999999");
        request.setEmail("profissional" + registros.get() + "@vitalis.med.br");
        request.setEspecialidade(especialidade);
        request.setAreaCirurgica(areaCirurgica);
        request.setAtivo(ativo);
        Long id = profissionais.cadastrar(request).getId();
        for (DiaSemana dia : DiaSemana.values()) {
            DisponibilidadeRequest janela = new DisponibilidadeRequest();
            janela.setDiaSemana(dia);
            janela.setHoraInicio(LocalTime.of(8, 0));
            janela.setHoraFim(LocalTime.of(18, 0));
            profissionais.adicionarDisponibilidade(id, janela);
        }
        return id;
    }

    public ConsultaResponse rotina(Long pacienteId, Long profissionalId, LocalDateTime inicio) {
        return consultas.criar(pedido(ModalidadeConsulta.ROTINA, pacienteId, profissionalId, inicio, null));
    }

    public ConsultaResponse especializada(Long pacienteId, Long profissionalId, LocalDateTime inicio,
                                          Especialidade especialidade) {
        return consultas.criar(pedido(ModalidadeConsulta.ESPECIALIZADA, pacienteId, profissionalId, inicio,
                especialidade));
    }

    public ConsultaResponse emergencia(Long pacienteId, Long profissionalId, PrioridadeEmergencia prioridade) {
        CriarConsultaRequest request = new CriarConsultaRequest();
        request.modalidade = ModalidadeConsulta.EMERGENCIA;
        request.pacienteId = pacienteId;
        request.profissionalId = profissionalId;
        request.motivo = "Atendimento imediato";
        request.prioridade = prioridade;
        return consultas.criar(request);
    }

    private CriarConsultaRequest pedido(ModalidadeConsulta modalidade, Long pacienteId, Long profissionalId,
                                        LocalDateTime inicio, Especialidade especialidade) {
        CriarConsultaRequest request = new CriarConsultaRequest();
        request.modalidade = modalidade;
        request.pacienteId = pacienteId;
        request.profissionalId = profissionalId;
        request.data = inicio.toLocalDate();
        request.horario = inicio.toLocalTime();
        request.duracaoMinutos = 30;
        request.especialidade = especialidade;
        request.motivo = "Avaliação";
        return request;
    }

    public ProcedimentoCirurgico procedimento(Long pacienteId, Long cirurgiaoId, String sala, LocalDateTime inicio) {
        ProcedimentoCirurgicoRequest request = new ProcedimentoCirurgicoRequest();
        request.setPacienteId(pacienteId);
        request.setCirurgiaoId(cirurgiaoId);
        request.setDescricao("Procedimento de teste");
        request.setTipoCirurgia("Eletiva");
        request.setSalaCirurgica(sala);
        request.setDuracaoMinutos(60);
        request.setDataHoraPrevista(inicio);
        return procedimentos.cadastrar(request);
    }

    public Quarto quarto(String numero, int capacidade) {
        QuartoRequest request = new QuartoRequest();
        request.setNumero(numero);
        request.setAndar(1);
        request.setCapacidadeMaxima(capacidade);
        request.setTipo(capacidade == 1 ? TipoQuarto.APARTAMENTO : TipoQuarto.ENFERMARIA);
        return quartos.cadastrar(request);
    }

    public Internacao internar(Long pacienteId, Long profissionalId, Long quartoId, LocalDateTime entrada) {
        InternacaoRequest request = new InternacaoRequest();
        request.setPacienteId(pacienteId);
        request.setProfissionalId(profissionalId);
        request.setQuartoId(quartoId);
        request.setDataEntrada(entrada);
        request.setDataPrevistaAlta(entrada.toLocalDate().plusDays(3));
        request.setMotivo("Observação clínica");
        return internacoes.internar(request);
    }

    public static LocalDateTime as(int hora, int minuto) {
        return LocalDateTime.of(SEGUNDA, LocalTime.of(hora, minuto));
    }
}
