package com.qa.scenariohub.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ChatbotRequest {

    @NotBlank(message = "La question ne peut pas être vide.")
    private String question;

    private String context;
}
