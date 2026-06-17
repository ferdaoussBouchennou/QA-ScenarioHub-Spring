package com.qa.scenariohub.dto.response;

import com.qa.scenariohub.entity.Project;
import com.qa.scenariohub.entity.TestCampaign;
import com.qa.scenariohub.entity.TestCase;
import com.qa.scenariohub.entity.TestExecution;
import com.qa.scenariohub.entity.TestScenario;
import com.qa.scenariohub.entity.TestStepExecution;
import com.qa.scenariohub.enums.ExecutionStatus;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

public record TesterExecutionResultResponse(
        Long id,
        Long testCaseId,
        String testCaseTitle,
        Long scenarioId,
        String scenarioTitle,
        Long projectId,
        String projectName,
        Long campaignId,
        String campaignName,
        Long executedBy,
        LocalDateTime executedAt,
        ExecutionStatus status,
        String notes,
        Integer executionTime,
        String environmentInfo,
        Boolean favorite,
        int totalSteps,
        long passedSteps,
        long failedSteps,
        long blockedSteps,
        long skippedSteps,
        List<TesterExecutionStepResponse> stepExecutions
) {
    public static TesterExecutionResultResponse from(TestExecution execution, boolean includeSteps) {
        TestCase testCase = execution.getTestCase();
        TestScenario scenario = testCase != null ? testCase.getScenario() : null;
        Project project = scenario != null ? scenario.getProject() : null;
        TestCampaign campaign = execution.getCampaign();

        List<TestStepExecution> sortedSteps = execution.getStepExecutions() == null
                ? List.of()
                : execution.getStepExecutions().stream()
                .sorted(Comparator.comparing(TestStepExecution::getStepNumber, Comparator.nullsLast(Integer::compareTo)))
                .toList();

        return new TesterExecutionResultResponse(
                execution.getId(),
                execution.getTestCaseId(),
                testCase != null ? testCase.getTitle() : null,
                scenario != null ? scenario.getId() : null,
                scenario != null ? scenario.getTitle() : null,
                scenario != null ? scenario.getProjectId() : null,
                project != null ? project.getName() : null,
                execution.getCampaignId(),
                campaign != null ? campaign.getName() : null,
                execution.getExecutedBy(),
                execution.getExecutedAt(),
                execution.getStatus(),
                execution.getNotes(),
                execution.getExecutionTime(),
                execution.getEnvironmentInfo(),
                execution.getIsFavorite(),
                sortedSteps.size(),
                sortedSteps.stream().filter(step -> step.getStatus() == ExecutionStatus.PASSED).count(),
                sortedSteps.stream().filter(step -> step.getStatus() == ExecutionStatus.FAILED).count(),
                sortedSteps.stream().filter(step -> step.getStatus() == ExecutionStatus.BLOCKED).count(),
                sortedSteps.stream().filter(step -> step.getStatus() == ExecutionStatus.SKIPPED).count(),
                includeSteps
                        ? sortedSteps.stream().map(TesterExecutionStepResponse::from).toList()
                        : List.of()
        );
    }

    public record TesterExecutionStepResponse(
            Integer stepNumber,
            ExecutionStatus status,
            String actualResult,
            String notes,
            Integer executionTime,
            String issues,
            String attachments
    ) {
        public static TesterExecutionStepResponse from(TestStepExecution stepExecution) {
            return new TesterExecutionStepResponse(
                    stepExecution.getStepNumber(),
                    stepExecution.getStatus(),
                    stepExecution.getActualResult(),
                    stepExecution.getNotes(),
                    stepExecution.getExecutionTime(),
                    stepExecution.getIssues(),
                    stepExecution.getAttachments()
            );
        }
    }
}
