package br.pucminas.vitalis;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.time.DayOfWeek;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class Sprint3ApiTest {

    @Autowired
    private MockMvc mvc;
    @Autowired
    private ObjectMapper mapper;

    private final String data = LocalDate.now().plusYears(1).with(TemporalAdjusters.next(DayOfWeek.TUESDAY)).toString();

    private ResultActions postar(String rota, Object corpo) throws Exception {
        return mvc.perform(post(rota).contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(corpo)));
    }

    private long criar(String rota, Object corpo) throws Exception {
        String resposta = postar(rota, corpo).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return mapper.readTree(resposta).get("id").asLong();
    }

    private long paciente(String nome, String cpf) throws Exception {
        ObjectNode endereco = mapper.createObjectNode().put("logradouro", "Rua A").put("numero", "1")
                .put("bairro", "Centro").put("cidade", "Belo Horizonte").put("uf", "MG").put("cep", "30140000");
        ObjectNode corpo = mapper.createObjectNode().put("nome", nome).put("cpf", cpf)
                .put("dataNascimento", "1990-01-01").put("telefone", "31999999999")
                .put("email", cpf + "@teste.com");
        corpo.set("endereco", endereco);
        return criar("/pacientes", corpo);
    }

    private long profissional(String tipo, String registro, String especialidade, String area) throws Exception {
        ObjectNode corpo = mapper.createObjectNode().put("tipo", tipo).put("nome", "Profissional " + registro)
                .put("registroProfissional", registro).put("telefone", "31999999999")
                .put("email", registro.replaceAll("\\W", "") + "@teste.com");
        if (especialidade != null) {
            corpo.put("especialidade", especialidade);
        }
        if (area != null) {
            corpo.put("areaCirurgica", area);
        }
        long id = criar("/profissionais", corpo);
        for (String dia : new String[]{"SEGUNDA", "TERCA", "QUARTA", "QUINTA", "SEXTA", "SABADO", "DOMINGO"}) {
            postar("/profissionais/" + id + "/disponibilidades", mapper.createObjectNode().put("diaSemana", dia)
                    .put("horaInicio", "08:00").put("horaFim", "18:00")).andExpect(status().isCreated());
        }
        return id;
    }

    private ObjectNode consulta(String modalidade, long pacienteId, long profissionalId, String horario) {
        return mapper.createObjectNode().put("modalidade", modalidade).put("pacienteId", pacienteId)
                .put("profissionalId", profissionalId).put("data", data).put("horario", horario)
                .put("duracaoMinutos", 30).put("motivo", "Avaliação");
    }

    @Test
    void conflitosDeAgendaRetornam409ComAtendimentoIndisponivel() throws Exception {
        long ana = paciente("Ana API", "52998224725");
        long bruno = paciente("Bruno API", "11144477735");
        long clinica = profissional("CLINICO_GERAL", "API-CG-1", null, null);
        long outraClinica = profissional("CLINICO_GERAL", "API-CG-2", null, null);
        criar("/consultas", consulta("ROTINA", ana, clinica, "09:00"));

        postar("/consultas", consulta("ROTINA", bruno, clinica, "09:00"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("ATENDIMENTO_INDISPONIVEL"))
                .andExpect(jsonPath("$.mensagem", containsString("profissional")))
                .andExpect(jsonPath("$.detalhes[0]")
                        .value("Escolha outro horário ou outro profissional livre neste período"));
        postar("/consultas", consulta("ROTINA", ana, outraClinica, "09:15"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.mensagem", containsString("paciente")))
                .andExpect(jsonPath("$.detalhes[0]")
                        .value("Escolha um horário em que o paciente não tenha outra consulta ou cirurgia marcada"));
    }

    @Test
    void incompatibilidadeRetorna422ComProfissionalIncompativel() throws Exception {
        long clara = paciente("Clara API", "39053344705");
        long pediatra = profissional("ESPECIALISTA", "API-ESP-1", "PEDIATRIA", null);
        long clinica = profissional("CLINICO_GERAL", "API-CG-3", null, null);

        postar("/consultas", consulta("ESPECIALIZADA", clara, pediatra, "10:00").put("especialidade", "CARDIOLOGIA"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.codigo").value("PROFISSIONAL_INCOMPATIVEL"));
        postar("/procedimentos-cirurgicos", mapper.createObjectNode().put("pacienteId", clara)
                .put("cirurgiaoId", clinica).put("descricao", "Biópsia").put("tipoCirurgia", "Eletiva")
                .put("salaCirurgica", "SC-09").put("dataHoraPrevista", data + "T10:00:00"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.codigo").value("PROFISSIONAL_INCOMPATIVEL"));
    }

    @Test
    void salaCirurgicaOcupadaRetorna409() throws Exception {
        long davi = paciente("Davi API", "15350946056");
        long eva = paciente("Eva API", "86288366757");
        long primeiro = profissional("CIRURGIAO", "API-CIR-1", null, "Geral");
        long segundo = profissional("CIRURGIAO", "API-CIR-2", null, "Geral");
        ObjectNode procedimento = mapper.createObjectNode().put("pacienteId", davi).put("cirurgiaoId", primeiro)
                .put("descricao", "Hérnia").put("tipoCirurgia", "Eletiva").put("salaCirurgica", "SC-API")
                .put("duracaoMinutos", 120).put("dataHoraPrevista", data + "T13:00:00");
        criar("/procedimentos-cirurgicos", procedimento);

        postar("/procedimentos-cirurgicos", procedimento.put("pacienteId", eva).put("cirurgiaoId", segundo)
                .put("dataHoraPrevista", data + "T14:30:00"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("ATENDIMENTO_INDISPONIVEL"))
                .andExpect(jsonPath("$.mensagem", containsString("SC-API")))
                .andExpect(jsonPath("$.detalhes[0]")
                        .value("Escolha outra sala cirúrgica ou outro horário para o procedimento"));
    }

    @Test
    void quartoSemVagasRetorna409EAltaLiberaVaga() throws Exception {
        long fabio = paciente("Fábio API", "71428793860");
        long gina = paciente("Gina API", "46171026086");
        long clinica = profissional("CLINICO_GERAL", "API-CG-4", null, null);
        long quarto = criar("/quartos", mapper.createObjectNode().put("numero", "API-1").put("andar", 1)
                .put("capacidadeMaxima", 1).put("tipo", "APARTAMENTO"));
        ObjectNode internacao = mapper.createObjectNode().put("pacienteId", fabio).put("profissionalId", clinica)
                .put("quartoId", quarto).put("dataEntrada", "2030-01-01T08:00:00")
                .put("dataPrevistaAlta", "2030-01-05").put("motivo", "Observação");
        long internacaoId = criar("/internacoes", internacao);

        postar("/internacoes", internacao.put("pacienteId", gina))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("QUARTO_SEM_VAGAS"));
        mvc.perform(get("/quartos/disponiveis")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.numero == 'API-1')]").isEmpty());

        mvc.perform(patch("/internacoes/{id}/alta", internacaoId).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"dataEfetivaAlta\":\"2030-01-03T10:00:00\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("ALTA_CONCEDIDA"));
        mvc.perform(get("/quartos/disponiveis")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.numero == 'API-1')]").isNotEmpty());
        criar("/internacoes", internacao);
        mvc.perform(get("/internacoes/historico").param("pacienteId", String.valueOf(fabio)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].quartoNumero").value("API-1"))
                .andExpect(jsonPath("$[0].saida").value("2030-01-03T10:00:00"));
    }

    @Test
    void filtrosEIndicadoresEstaoExpostos() throws Exception {
        long helio = paciente("Hélio API", "93541134780");
        long clinica = profissional("CLINICO_GERAL", "API-CG-5", null, null);
        long consulta = criar("/consultas", consulta("ROTINA", helio, clinica, "11:00"));
        mvc.perform(patch("/consultas/{id}/confirmacao", consulta)).andExpect(status().isOk());
        mvc.perform(patch("/consultas/{id}/inicio", consulta)).andExpect(status().isOk());
        mvc.perform(patch("/consultas/{id}/conclusao", consulta).contentType(MediaType.APPLICATION_JSON)
                .content("{}")).andExpect(status().isOk());

        mvc.perform(get("/atendimentos").param("pacienteId", String.valueOf(helio)).param("situacao", "CONCLUIDA"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/pacientes/{id}/historico", helio)).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].modalidade").value("ROTINA"));
        mvc.perform(get("/consultas").param("profissionalId", String.valueOf(clinica)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/consultas/emergencias")).andExpect(status().isOk());

        String indicadores = mvc.perform(get("/indicadores").param("inicio", data).param("fim", data))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        JsonNode painel = mapper.readTree(indicadores);
        org.junit.jupiter.api.Assertions.assertTrue(painel.at("/consultasRealizadas/quantidade").asLong() >= 1);
        mvc.perform(get("/indicadores/atendimentos-por-modalidade")).andExpect(status().isOk());
        mvc.perform(get("/indicadores/ocupacao-quartos")).andExpect(status().isOk())
                .andExpect(jsonPath("$.total").isNumber());
        mvc.perform(get("/indicadores/atendimentos-por-profissional")).andExpect(status().isOk());
        mvc.perform(get("/indicadores/consultas-realizadas").param("inicio", "2030-02-01").param("fim", "2030-01-01"))
                .andExpect(status().isBadRequest());
    }
}
