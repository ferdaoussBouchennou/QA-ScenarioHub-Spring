package com.qa.scenariohub.dto.response;

import com.qa.scenariohub.entity.TestExecution;
import com.qa.scenariohub.enums.ExecutionStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TestExecutionResponse {
    private Long id;
    private Long testCaseId;
    private String testCaseTitle;
    private Long campaignId;
    private String campaignName;
    private Long executedBy;
    private Long testerId; // alias for executedBy
    private LocalDateTime executedAt;
    private LocalDateTime executionDate; // alias for executedAt
    private ExecutionStatus status;
    private String notes;
    private Integer executionTime;
    private String environmentInfo;
    private LocalDateTime createdAt;
    private List<TestStepExecutionResponse> stepExecutions;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TestStepExecutionResponse {
        private Integer stepNumber;
        private ExecutionStatus status;
        private String actualResult;
        private String notes;
        private Integer executionTime;
        private String issues;
        private String attachments;
    }

    public static TestExecutionResponse from(TestExecution execution, String testCaseTitle, String campaignName) {
        List<TestStepExecutionResponse> stepResponses = execution.getStepExecutions() != null
                ? execution.getStepExecutions().stream()
                .map(step -> TestStepExecutionResponse.builder()
                        .stepNumber(step.getStepNumber())
                        .status(step.getStatus())
                        .actualResult(step.getActualResult())
                        .notes(step.getNotes())
                        .executionTime(step.getExecutionTime())
                        .issues(step.getIssues())
                        .attachments(step.getAttachments())
                        .build())
                .collect(Collectors.toList())
                : List.of();

        return TestExecutionResponse.builder()
                .id(execution.getId())
                .testCaseId(execution.getTestCaseId())
                .testCaseTitle(testCaseTitle)
                .campaignId(execution.getCampaignId())
                .campaignName(campaignName)
                .executedBy(execution.getExecutedBy())
                .testerId(execution.getExecutedBy())
                .executedAt(execution.getExecutedAt())
                .executionDate(execution.getExecutedAt())
                .status(execution.getStatus())
                .notes(execution.getNotes())
                .executionTime(execution.getExecutionTime())
                .environmentInfo(execution.getEnvironmentInfo())
                .createdAt(execution.getCreatedAt())
                .stepExecutions(stepResponses)
                .build();
    }
}