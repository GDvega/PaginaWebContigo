package com.sanpablo.contigo;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RetiredSupportEndpointsTest {
    @Autowired
    MockMvc mvc;
    @Autowired
    @Qualifier("requestMappingHandlerMapping")
    RequestMappingHandlerMapping routes;

    @Test
    void exposesDirectSosAndRetiresConversationEndpoints() {
        var paths = routes.getHandlerMethods().keySet().stream()
                .flatMap(mapping -> mapping.getPatternValues().stream())
                .toList();
        assertThat(paths).contains("/api/v1/patients/{patientId}/alerts/sos");
        assertThat(paths).noneMatch(path -> path.contains("support-sessions"));
    }

    @Test
    @WithMockUser
    void returnsNotFoundForRetiredConversationRoutes() throws Exception {
        String base = "/api/v1/patients/pat_001/support-sessions";
        mvc.perform(get(base)).andExpect(status().isNotFound());
        mvc.perform(post(base).contentType("application/json").content("{}"))
                .andExpect(status().isNotFound());
        mvc.perform(post(base + "/retired/accept")).andExpect(status().isNotFound());
        mvc.perform(post(base + "/retired/events").contentType("application/json").content("{}"))
                .andExpect(status().isNotFound());
    }
}
