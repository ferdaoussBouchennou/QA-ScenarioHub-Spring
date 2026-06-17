package com.qa.scenariohub.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

import java.util.List;

@Data
public class ScenarioBulkActionRequest {
    @NotBlank
    private String action;

    @NotEmpty
    private List<Long> scenarioIds;

    private String rejectionReason;
}
