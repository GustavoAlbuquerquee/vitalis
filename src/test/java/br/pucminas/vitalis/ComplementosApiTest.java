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

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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

    private ObjectNode quarto(String numero, int capacidade, String tipo) {
        return mapper.createObjectNode().put("numero", numero).put("andar", 2)
                .put("capacidadeMaxima", capacidade).put("tipo", tipo);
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
}
