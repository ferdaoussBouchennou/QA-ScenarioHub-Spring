package com.qa.scenariohub.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

@Data
public class TestCaseRequest {

    @NotBlank(message = "Le titre du cas de test est obligatoire")
    @Size(min = 2, max = 200, message = "Le titre doit contenir entre 2 et 200 caractères")
    private String title;

    private String description;

    @NotNull(message = "L'ID du scénario de test est obligatoire")
    private Long testScenarioId;

    private String preconditions;

    private String expectedResult;

    private Long moduleId;

    private List<TestStepRequest> steps;
}
