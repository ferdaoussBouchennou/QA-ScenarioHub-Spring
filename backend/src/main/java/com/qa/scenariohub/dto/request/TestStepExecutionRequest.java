package com.qa.scenariohub.dto.request;

import com.qa.scenariohub.enums.ExecutionStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class TestStepExecutionRequest {

    private Long testStepId;

    @NotNull(message = "Le numéro d'étape est obligatoire")
    private Integer stepNumber;

    @NotNull(message = "Le statut de l'étape est obligatoire")
    private ExecutionStatus status;

    private String actualResult;

    private String notes;

    private Integer executionTime;

    private String issues;

    private String attachments;
}
