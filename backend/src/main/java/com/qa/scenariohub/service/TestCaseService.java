package com.qa.scenariohub.service;

import com.qa.scenariohub.dto.request.TestCaseRequest;
import com.qa.scenariohub.dto.request.TestStepRequest;
import com.qa.scenariohub.entity.TestCase;
import com.qa.scenariohub.entity.TestStep;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.exception.ResourceNotFoundException;
import com.qa.scenariohub.repository.TestCaseRepository;
import com.qa.scenariohub.repository.TestStepRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class TestCaseService {

    private final TestCaseRepository testCaseRepository;
    private final TestStepRepository testStepRepository;

    @Transactional(readOnly = true)
    public TestCase findById(Long id) {
        return testCaseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Cas de test", "id", id));
    }

    @Transactional(readOnly = true)
    public List<TestCase> findByScenarioId(Long scenarioId) {
        return testCaseRepository.findByTestScenarioId(scenarioId);
    }

    @Transactional(readOnly = true)
    public List<TestCase> findByProjectId(Long projectId) {
        return testCaseRepository.findByProjectId(projectId);
    }

    @Transactional(readOnly = true)
    public List<TestCase> findAll(Long projectId, Long scenarioId) {
        if (scenarioId != null) {
            return testCaseRepository.findByTestScenarioId(scenarioId);
        }
        if (projectId != null) {
            return testCaseRepository.findByProjectId(projectId);
        }
        return testCaseRepository.findAll();
    }

    public TestCase createTestCase(TestCaseRequest request, User creator) {
        TestCase testCase = TestCase.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .testScenarioId(request.getTestScenarioId())
                .createdBy(creator.getId())
                .preconditions(request.getPreconditions())
                .expectedResult(request.getExpectedResult())
                .moduleId(request.getModuleId())
                .build();

        TestCase savedTestCase = testCaseRepository.save(testCase);

        if (request.getSteps() != null && !request.getSteps().isEmpty()) {
            List<TestStep> steps = new ArrayList<>();
            for (TestStepRequest stepReq : request.getSteps()) {
                TestStep step = TestStep.builder()
                        .testCaseId(savedTestCase.getId())
                        .stepNumber(stepReq.getStepNumber())
                        .action(stepReq.getAction())
                        .expectedResult(stepReq.getExpectedResult())
                        .build();
                steps.add(step);
            }
            testStepRepository.saveAll(steps);
            savedTestCase.setSteps(steps);
        }

        return savedTestCase;
    }

    public TestCase updateTestCase(Long id, TestCaseRequest request) {
        TestCase testCase = findById(id);
        testCase.setTitle(request.getTitle());
        testCase.setDescription(request.getDescription());
        testCase.setPreconditions(request.getPreconditions());
        testCase.setExpectedResult(request.getExpectedResult());
        testCase.setModuleId(request.getModuleId());

        TestCase savedTestCase = testCaseRepository.save(testCase);

        if (request.getSteps() != null) {
            // Supprimer les anciennes étapes
            testStepRepository.deleteByTestCaseId(savedTestCase.getId());

            // Créer les nouvelles étapes
            List<TestStep> steps = new ArrayList<>();
            for (TestStepRequest stepReq : request.getSteps()) {
                TestStep step = TestStep.builder()
                        .testCaseId(savedTestCase.getId())
                        .stepNumber(stepReq.getStepNumber())
                        .action(stepReq.getAction())
                        .expectedResult(stepReq.getExpectedResult())
                        .build();
                steps.add(step);
            }
            testStepRepository.saveAll(steps);
            savedTestCase.setSteps(steps);
        }

        return savedTestCase;
    }

    public void deleteTestCase(Long id) {
        TestCase testCase = findById(id);
        testCaseRepository.delete(testCase);
    }

    public TestCase duplicateTestCase(Long id, User creator) {
        TestCase source = findById(id);
        TestCase copy = TestCase.builder()
                .title(source.getTitle() + " (copie)")
                .description(source.getDescription())
                .testScenarioId(source.getTestScenarioId())
                .createdBy(creator.getId())
                .preconditions(source.getPreconditions())
                .expectedResult(source.getExpectedResult())
                .moduleId(source.getModuleId())
                .build();
        TestCase saved = testCaseRepository.save(copy);
        List<TestStep> steps = testStepRepository.findByTestCaseIdOrderByStepNumberAsc(id);
        if (!steps.isEmpty()) {
            List<TestStep> newSteps = new ArrayList<>();
            for (TestStep step : steps) {
                newSteps.add(TestStep.builder()
                        .testCaseId(saved.getId())
                        .stepNumber(step.getStepNumber())
                        .action(step.getAction())
                        .expectedResult(step.getExpectedResult())
                        .build());
            }
            testStepRepository.saveAll(newSteps);
            saved.setSteps(newSteps);
        }
        return saved;
    }
}
