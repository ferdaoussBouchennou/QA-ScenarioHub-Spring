package com.qa.scenariohub.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class TesterAssignmentRequest {

    @NotNull(message = "L'identifiant du testeur est obligatoire")
    private Long testerId;

    @NotNull(message = "L'identifiant du projet est obligatoire")
    private Long projectId;
}
