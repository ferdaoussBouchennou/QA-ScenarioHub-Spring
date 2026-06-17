package com.qa.scenariohub.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ForgotPasswordRequest {

    @NotBlank(message = "L'adresse e-mail est obligatoire")
    @Email(message = "Format de l'e-mail invalide")
    private String email;
}
