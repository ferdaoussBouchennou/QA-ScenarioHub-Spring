package com.qa.scenariohub.dto.request;

import com.qa.scenariohub.enums.ValidationStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class TestScenarioRequest {

    @NotBlank(message = "Le titre du scénario est obligatoire")
    @Size(min = 2, max = 200, message = "Le titre doit contenir entre 2 et 200 caractères")
    private String title;

    private String description;

    @NotNull(message = "L'ID du projet est obligatoire")
    private Long projectId;

    private Long moduleId;

    private ValidationStatus validationStatus;

    private String rejectionReason;
}
