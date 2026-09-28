package com.qa.scenariohub.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ChatbotRequest {

    @NotBlank(message = "La question ne peut pas être vide.")
    private String question;

    private String context;

    /**
     * ID de projet optionnel pour enrichir le contexte du chatbot avec les
     * détails du projet (scénarios, cas de test, modules, bugs, campagnes).
     */
    private Long projectId;
}
