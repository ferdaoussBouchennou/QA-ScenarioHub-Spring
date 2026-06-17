package com.qa.scenariohub.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class TestStepRequest {

    private Long id;

    private Long testCaseId;

    @NotNull(message = "Le numéro d'étape est obligatoire")
    private Integer stepNumber;

    @NotBlank(message = "L'action est obligatoire")
    private String action;

    private String expectedResult;
}
