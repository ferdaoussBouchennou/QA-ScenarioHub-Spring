package com.qa.scenariohub.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ConfirmPasswordRequest {
    @NotBlank(message = "Le mot de passe est obligatoire")
    private String password;
}
