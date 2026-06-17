package com.qa.scenariohub.dto.request;

import com.qa.scenariohub.enums.ExecutionStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

@Data
public class TestExecutionRequest {

    @NotNull(message = "L'ID du cas de test est obligatoire")
    private Long testCaseId;

    private Long campaignId;

    private ExecutionStatus status;

    private String notes;

    private Integer executionTime;

    private String environmentInfo;

    private List<TestStepExecutionRequest> stepExecutions;
}
