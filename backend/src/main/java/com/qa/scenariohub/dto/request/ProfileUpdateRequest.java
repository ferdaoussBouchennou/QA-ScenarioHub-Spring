package com.qa.scenariohub.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ProfileUpdateRequest {

    @NotBlank(message = "Le nom est obligatoire")
    @Size(max = 255)
    private String name;

    @NotBlank(message = "L'adresse e-mail est obligatoire")
    @Email(message = "Format de l'e-mail invalide")
    private String email;
}
