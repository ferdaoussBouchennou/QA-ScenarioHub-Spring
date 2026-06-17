package com.qa.scenariohub.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class DeleteAccountRequest {

    @NotBlank(message = "Le mot de passe est obligatoire pour confirmer la suppression")
    private String password;
}
