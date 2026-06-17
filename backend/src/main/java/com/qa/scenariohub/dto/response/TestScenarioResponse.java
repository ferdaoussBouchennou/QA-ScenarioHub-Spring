package com.qa.scenariohub.dto.response;

import com.qa.scenariohub.entity.TestScenario;
import com.qa.scenariohub.enums.ValidationStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TestScenarioResponse {
    private Long id;
    private String title;
    private String description;
    private Long projectId;
    private String projectName;
    private Long moduleId;
    private String moduleName;
    private Long createdBy;
    private String creatorName;
    private String creatorEmail;
    private ValidationStatus validationStatus;
    private Long validatedBy;
    private String validatorName;
    private String validatorEmail;
    private LocalDateTime validatedAt;
    private String rejectionReason;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private Integer testCasesCount;

    public static TestScenarioResponse from(TestScenario scenario, String projectName) {
        return TestScenarioResponse.builder()
                .id(scenario.getId())
                .title(scenario.getTitle())
                .description(scenario.getDescription())
                .projectId(scenario.getProjectId())
                .projectName(projectName)
                .moduleId(scenario.getModuleId())
                .moduleName(scenario.getModule() != null ? scenario.getModule().getName() : null)
                .createdBy(scenario.getCreatedBy())
                .creatorName(scenario.getCreator() != null ? scenario.getCreator().getName() : null)
                .creatorEmail(scenario.getCreator() != null ? scenario.getCreator().getEmail() : null)
                .validationStatus(scenario.getValidationStatus())
                .validatedBy(scenario.getValidatedBy())
                .validatorName(scenario.getValidator() != null ? scenario.getValidator().getName() : null)
                .validatorEmail(scenario.getValidator() != null ? scenario.getValidator().getEmail() : null)
                .validatedAt(scenario.getValidatedAt())
                .rejectionReason(scenario.getRejectionReason())
                .createdAt(scenario.getCreatedAt())
                .updatedAt(scenario.getUpdatedAt())
                .testCasesCount(scenario.getTestCases() != null ? scenario.getTestCases().size() : 0)
                .build();
    }
}