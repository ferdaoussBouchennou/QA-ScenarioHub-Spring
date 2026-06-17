package com.qa.scenariohub.dto.request;

import com.qa.scenariohub.enums.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AdminUserRequest {

    @NotBlank(message = "Le nom est obligatoire")
    @Size(max = 255)
    private String name;

    @NotBlank(message = "L'adresse e-mail est obligatoire")
    @Email(message = "Format de l'e-mail invalide")
    private String email;

    @NotNull(message = "Le rôle est obligatoire")
    private Role role;

    @Size(min = 8, message = "Le mot de passe doit contenir au moins 8 caractères")
    private String password;

    private String passwordConfirmation;

    private Boolean isActive = true;
}
