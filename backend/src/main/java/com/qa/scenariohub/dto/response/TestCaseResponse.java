package com.qa.scenariohub.dto.response;

import com.qa.scenariohub.entity.TestCase;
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
public class TestCaseResponse {
    private Long id;
    private String title;
    private String description;
    private Long testScenarioId;
    private Long moduleId;
    private String moduleName;
    private Long createdBy;
    private String creatorName;
    private String creatorEmail;
    private String preconditions;
    private String expectedResult;
    private LocalDateTime createdAt;
    private List<TestStepResponse> steps;
    private Integer stepsCount;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TestStepResponse {
        private Long id;
        private Long testCaseId;
        private Integer stepNumber;
        private String action;
        private String expectedResult;
    }

    public static TestCaseResponse from(TestCase testCase) {
        List<TestStepResponse> steps = testCase.getSteps() != null
                ? testCase.getSteps().stream()
                .map(step -> TestStepResponse.builder()
                        .id(step.getId())
                        .testCaseId(step.getTestCaseId())
                        .stepNumber(step.getStepNumber())
                        .action(step.getAction())
                        .expectedResult(step.getExpectedResult())
                        .build())
                .collect(Collectors.toList())
                : List.of();

        return TestCaseResponse.builder()
                .id(testCase.getId())
                .title(testCase.getTitle())
                .description(testCase.getDescription())
                .testScenarioId(testCase.getTestScenarioId())
                .moduleId(testCase.getModuleId())
                .moduleName(testCase.getModule() != null ? testCase.getModule().getName() : null)
                .createdBy(testCase.getCreatedBy())
                .creatorName(testCase.getCreator() != null ? testCase.getCreator().getName() : null)
                .creatorEmail(testCase.getCreator() != null ? testCase.getCreator().getEmail() : null)
                .preconditions(testCase.getPreconditions())
                .expectedResult(testCase.getExpectedResult())
                .createdAt(testCase.getCreatedAt())
                .steps(steps)
                .stepsCount(testCase.getSteps() != null ? testCase.getSteps().size() : 0)
                .build();
    }
}