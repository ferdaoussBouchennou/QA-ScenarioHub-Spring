package com.qa.scenariohub.dto.request;

import com.qa.scenariohub.enums.BugPriority;
import com.qa.scenariohub.enums.BugSeverity;
import com.qa.scenariohub.enums.BugStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class BugRequest {

    @NotBlank(message = "Le titre du bug est obligatoire")
    @Size(min = 2, max = 200, message = "Le titre doit contenir entre 2 et 200 caractères")
    private String title;

    private String description;

    @NotNull(message = "La sévérité est obligatoire")
    private BugSeverity severity;

    @NotNull(message = "La priorité est obligatoire")
    private BugPriority priority;

    private BugStatus status;

    private String stepsToReproduce;

    private String expectedBehavior;

    private String actualBehavior;

    private String environmentInfo;

    private String attachments; // JSON string for attachments list

    private Long testCaseId;

    private Long testExecutionId;

    private Long executionId;

    private Long campaignId;

    private Long scenarioId;

    private Long assignedTo;
}
