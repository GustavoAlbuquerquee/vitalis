package br.pucminas.vitalis;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ComplementosApiTest {

    @Autowired
    private MockMvc mvc;
    @Autowired
    private ObjectMapper mapper;

    private ResultActions postar(String rota, Object corpo) throws Exception {
        return mvc.perform(post(rota).contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(corpo)));
    }

    private ResultActions colocar(String rota, Object corpo) throws Exception {
        return mvc.perform(put(rota).contentType(MediaType.APPLICATION_JSON).content(mapper.writeValueAsString(corpo)));
    }

    private long criar(String rota, Object corpo) throws Exception {
        String resposta = postar(rota, corpo).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return mapper.readTree(resposta).get("id").asLong();
    }

    private long paciente(String nome, String cpf) throws Exception {
        ObjectNode endereco = mapper.createObjectNode().put("logradouro", "Rua C").put("numero", "3")
                .put("bairro", "Centro").put("cidade", "Belo Horizonte").put("uf", "MG").put("cep", "30140000");
        ObjectNode corpo = mapper.createObjectNode().put("nome", nome).put("cpf", cpf)
                .put("dataNascimento", "1985-02-02").put("telefone", "31999999999")
                .put("email", cpf + "@teste.com");
        corpo.set("endereco", endereco);
        return criar("/pacientes", corpo);
    }

    private long profissional(String tipo, String registro, String especialidade) throws Exception {
        ObjectNode corpo = mapper.createObjectNode().put("tipo", tipo).put("nome", "Profissional " + registro)
                .put("registroProfissional", registro).put("telefone", "31999999999")
                .put("email", registro.replaceAll("\\W", "") + "@teste.com");
        if (especialidade != null) {
            corpo.put("especialidade", especialidade);
        }
        return criar("/profissionais", corpo);
    }

    private ObjectNode quarto(String numero, int capacidade, String tipo) {
        return mapper.createObjectNode().put("numero", numero).put("andar", 2)
                .put("capacidadeMaxima", capacidade).put("tipo", tipo);
    }

    private ObjectNode internacao(long pacienteId, long profissionalId, long quartoId) {
        return mapper.createObjectNode().put("pacienteId", pacienteId).put("profissionalId", profissionalId)
                .put("quartoId", quartoId).put("dataEntrada", "2030-01-01T08:00:00")
                .put("dataPrevistaAlta", "2030-01-05").put("motivo", "Observação");
    }

    @Test
    void quartoForaDoLimiteDoTipoRetorna422() throws Exception {
        postar("/quartos", quarto("CMP-UTI-1", 2, "UTI"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.status").value(422))
                .andExpect(jsonPath("$.codigo").value("TIPO_QUARTO_INCOMPATIVEL"))
                .andExpect(jsonPath("$.mensagem", containsString("UTI admite 1 leito")))
                .andExpect(jsonPath("$.caminho").value("/quartos"))
                .andExpect(jsonPath("$.detalhes[0]", containsString("UTI")));
        postar("/quartos", quarto("CMP-ENF-1", 1, "ENFERMARIA"))
                .andExpect(status().isUnprocessableEntity());

        postar("/quartos", quarto("CMP-UTI-1", 1, "UTI"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.tipo").value("UTI"))
                .andExpect(jsonPath("$.capacidadeMaxima").value(1));
    }

    @Test
    void putEDeleteDeQuartoRespeitamTipoEOcupacao() throws Exception {
        long paciente = paciente("Paciente Quarto", "10433218100");
        long clinico = profissional("CLINICO_GERAL", "CMP-CG-1", null);
        long quarto = criar("/quartos", quarto("CMP-201", 2, "ENFERMARIA"));

        colocar("/quartos/" + quarto, quarto("CMP-201", 2, "UTI"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.codigo").value("TIPO_QUARTO_INCOMPATIVEL"));
        colocar("/quartos/" + quarto, quarto("CMP-201", 2, "APARTAMENTO"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tipo").value("APARTAMENTO"))
                .andExpect(jsonPath("$.ativo").value(true));
        colocar("/quartos/999999", quarto("CMP-404", 2, "APARTAMENTO"))
                .andExpect(status().isNotFound());

        long internacao = criar("/internacoes", internacao(paciente, clinico, quarto));
        colocar("/quartos/" + quarto, quarto("CMP-201", 1, "APARTAMENTO"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("QUARTO_OCUPADO"));
        mvc.perform(delete("/quartos/{id}", quarto))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("QUARTO_OCUPADO"))
                .andExpect(jsonPath("$.detalhes[0]").isNotEmpty());

        mvc.perform(patch("/internacoes/{id}/alta", internacao).contentType(MediaType.APPLICATION_JSON)
                .content("{\"dataEfetivaAlta\":\"2030-01-03T10:00:00\"}")).andExpect(status().isOk());
        mvc.perform(delete("/quartos/{id}", quarto)).andExpect(status().isNoContent());

        mvc.perform(get("/quartos")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.numero == 'CMP-201')]").isEmpty());
        mvc.perform(get("/quartos").param("situacao", "DESATIVADO")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.numero == 'CMP-201')]").isNotEmpty());
        mvc.perform(get("/quartos/{id}", quarto)).andExpect(status().isOk())
                .andExpect(jsonPath("$.situacao").value("DESATIVADO"))
                .andExpect(jsonPath("$.ativo").value(false));
        postar("/internacoes", internacao(paciente, clinico, quarto))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("QUARTO_INDISPONIVEL"));
        mvc.perform(delete("/quartos/{id}", 999999)).andExpect(status().isNotFound());
    }

    @Test
    void cancelamentoDeInternacaoLiberaAVaga() throws Exception {
        long paciente = paciente("Paciente Cancelamento", "08386379499");
        long clinico = profissional("CLINICO_GERAL", "CMP-CG-2", null);
        long quarto = criar("/quartos", quarto("CMP-202", 1, "APARTAMENTO"));
        long internacao = criar("/internacoes", internacao(paciente, clinico, quarto));
        mvc.perform(get("/quartos/disponiveis")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.numero == 'CMP-202')]").isEmpty());

        mvc.perform(patch("/internacoes/{id}/cancelamento", internacao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELADA"))
                .andExpect(jsonPath("$.dataEfetivaAlta").value("2030-01-01T08:00:00"));
        mvc.perform(get("/quartos/disponiveis")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.numero == 'CMP-202')]").isNotEmpty());
        mvc.perform(get("/internacoes").param("status", "CANCELADA").param("pacienteId", String.valueOf(paciente)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));

        mvc.perform(patch("/internacoes/{id}/cancelamento", internacao))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("TRANSICAO_INVALIDA"));
        mvc.perform(patch("/internacoes/{id}/cancelamento", 999999)).andExpect(status().isNotFound());
    }

    @Test
    void internacaoAtivaDevolveFimNuloEAAltaPreencheOFim() throws Exception {
        long paciente = paciente("Paciente Fim Aberto", "52601815906");
        long clinico = profissional("CLINICO_GERAL", "CMP-CG-4", null);
        long quarto = criar("/quartos", quarto("CMP-203", 1, "APARTAMENTO"));
        long internacao = criar("/internacoes", internacao(paciente, clinico, quarto));

        mvc.perform(get("/internacoes").param("pacienteId", String.valueOf(paciente)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status").value("ATIVA"))
                .andExpect(jsonPath("$[0].inicio").value("2030-01-01T08:00:00"))
                .andExpect(jsonPath("$[0].fim").value(nullValue()))
                .andExpect(jsonPath("$[0].fimEfetivo").doesNotExist());
        mvc.perform(get("/internacoes/{id}", internacao)).andExpect(status().isOk())
                .andExpect(jsonPath("$.fim").value(nullValue()));

        mvc.perform(patch("/internacoes/{id}/alta", internacao).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"dataEfetivaAlta\":\"2030-01-03T10:00:00\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fim").value("2030-01-03T10:00:00"))
                .andExpect(jsonPath("$.dataEfetivaAlta").value("2030-01-03T10:00:00"));
    }

    @Test
    void pacienteComInternacaoAtivaNaoPodeSerDesativado() throws Exception {
        long paciente = paciente("Paciente Internado", "08301661305");
        long clinico = profissional("CLINICO_GERAL", "CMP-CG-5", null);
        long quarto = criar("/quartos", quarto("CMP-204", 1, "APARTAMENTO"));
        long internacao = criar("/internacoes", internacao(paciente, clinico, quarto));

        mvc.perform(delete("/pacientes/{id}", paciente))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.codigo").value("PACIENTE_COM_INTERNACAO_ATIVA"))
                .andExpect(jsonPath("$.mensagem", containsString("Paciente Internado")))
                .andExpect(jsonPath("$.caminho").value("/pacientes/" + paciente))
                .andExpect(jsonPath("$.detalhes[0]", containsString("alta")));
        mvc.perform(get("/pacientes/{id}", paciente)).andExpect(status().isOk())
                .andExpect(jsonPath("$.ativo").value(true));

        mvc.perform(patch("/internacoes/{id}/alta", internacao).contentType(MediaType.APPLICATION_JSON)
                .content("{\"dataEfetivaAlta\":\"2030-01-03T10:00:00\"}")).andExpect(status().isOk());
        mvc.perform(delete("/pacientes/{id}", paciente)).andExpect(status().isNoContent());
        mvc.perform(get("/pacientes").param("ativo", "false").param("cpf", "08301661305"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.conteudo[0].id").value(paciente))
                .andExpect(jsonPath("$.conteudo[0].ativo").value(false));
        mvc.perform(delete("/pacientes/{id}", 999999)).andExpect(status().isNotFound());
    }

    @Test
    void deleteDeProfissionalDesativaSemApagar() throws Exception {
        long profissional = profissional("ESPECIALISTA", "CMP-ESP-1", "ORTOPEDIA");

        mvc.perform(delete("/profissionais/{id}", profissional)).andExpect(status().isNoContent());

        mvc.perform(get("/profissionais/{id}", profissional)).andExpect(status().isOk())
                .andExpect(jsonPath("$.ativo").value(false))
                .andExpect(jsonPath("$.especialidade").value("ORTOPEDIA"));
        mvc.perform(get("/profissionais").param("especialidade", "ORTOPEDIA")).andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.registroProfissional == 'CMP-ESP-1')].ativo").value(false));
        mvc.perform(delete("/profissionais/{id}", 999999)).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.codigo").value("RECURSO_NAO_ENCONTRADO"));
    }

    @Test
    void putDeProfissionalSemOCampoAtivoMantemADesativacao() throws Exception {
        long profissional = profissional("CLINICO_GERAL", "CMP-CG-6", null);
        ObjectNode edicao = mapper.createObjectNode().put("tipo", "CLINICO_GERAL").put("nome", "Profissional Editado")
                .put("registroProfissional", "CMP-CG-6").put("telefone", "31999999999")
                .put("email", "cmpcg6@teste.com");
        mvc.perform(delete("/profissionais/{id}", profissional)).andExpect(status().isNoContent());

        colocar("/profissionais/" + profissional, edicao)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nome").value("Profissional Editado"))
                .andExpect(jsonPath("$.ativo").value(false));
        colocar("/profissionais/" + profissional, edicao.putNull("ativo"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ativo").value(false));
        colocar("/profissionais/" + profissional, edicao.put("ativo", true))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ativo").value(true));
        colocar("/profissionais/" + profissional, edicao.put("ativo", "talvez"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/profissionais/{id}", profissional)).andExpect(status().isOk())
                .andExpect(jsonPath("$.ativo").value(true));
    }

    @Test
    void encaminhamentoExigePacienteCadastrado() throws Exception {
        long paciente = paciente("Paciente Encaminhado", "02654235114");
        long clinico = profissional("CLINICO_GERAL", "CMP-CG-3", null);
        ObjectNode encaminhamento = mapper.createObjectNode().put("pacienteId", 999999)
                .put("especialidade", "CARDIOLOGIA").put("motivo", "Sopro cardíaco");

        postar("/profissionais/" + clinico + "/encaminhamentos", encaminhamento)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.codigo").value("RECURSO_NAO_ENCONTRADO"))
                .andExpect(jsonPath("$.mensagem", containsString("Paciente")));
        postar("/profissionais/" + clinico + "/encaminhamentos", encaminhamento.put("pacienteId", paciente))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.pacienteId").value(paciente));
        mvc.perform(get("/profissionais/{id}/encaminhamentos", clinico)).andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void profissionaisDisponiveisPorAreaConsideramJanelaEAgenda() throws Exception {
        String data = LocalDate.now().plusYears(1).with(TemporalAdjusters.next(DayOfWeek.WEDNESDAY)).toString();
        long paciente = paciente("Paciente Neurologia", "16155940789");
        long livre = comAgenda(profissional("ESPECIALISTA", "CMP-NEURO-1", "NEUROLOGIA"));
        long ocupado = comAgenda(profissional("ESPECIALISTA", "CMP-NEURO-2", "NEUROLOGIA"));
        profissional("ESPECIALISTA", "CMP-NEURO-3", "NEUROLOGIA");
        criar("/consultas", mapper.createObjectNode().put("modalidade", "ESPECIALIZADA").put("pacienteId", paciente)
                .put("profissionalId", ocupado).put("especialidade", "NEUROLOGIA").put("data", data)
                .put("horario", "09:00").put("duracaoMinutos", 30).put("motivo", "Avaliação"));

        mvc.perform(get("/profissionais/disponiveis").param("especialidade", "NEUROLOGIA")
                        .param("inicio", data + "T09:00:00").param("fim", data + "T09:30:00"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(livre))
                .andExpect(jsonPath("$[0].especialidade").value("NEUROLOGIA"));
        mvc.perform(get("/profissionais/disponiveis").param("especialidade", "NEUROLOGIA")
                        .param("inicio", data + "T10:00:00").param("fim", data + "T10:30:00"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
        mvc.perform(get("/profissionais/disponiveis").param("especialidade", "NEUROLOGIA")
                        .param("inicio", data + "T20:00:00").param("fim", data + "T20:30:00"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        mvc.perform(get("/profissionais/disponiveis").param("especialidade", "NEUROLOGIA")
                        .param("inicio", data + "T10:30:00").param("fim", data + "T10:00:00"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("DADOS_INVALIDOS"));
        mvc.perform(get("/profissionais/disponiveis").param("especialidade", "NEUROLOGIA")
                        .param("inicio", data + "T10:00:00"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/profissionais/disponiveis").param("especialidade", "ASTROLOGIA")
                        .param("inicio", data + "T10:00:00").param("fim", data + "T10:30:00"))
                .andExpect(status().isBadRequest());
    }

    private long comAgenda(long profissionalId) throws Exception {
        for (String dia : new String[]{"SEGUNDA", "TERCA", "QUARTA", "QUINTA", "SEXTA", "SABADO", "DOMINGO"}) {
            postar("/profissionais/" + profissionalId + "/disponibilidades", mapper.createObjectNode()
                    .put("diaSemana", dia).put("horaInicio", "08:00").put("horaFim", "18:00"))
                    .andExpect(status().isCreated());
        }
        return profissionalId;
    }
}
