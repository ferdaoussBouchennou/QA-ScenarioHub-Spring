package com.qa.scenariohub.service;

import com.qa.scenariohub.dto.request.TestExecutionRequest;
import com.qa.scenariohub.dto.request.TestStepExecutionRequest;
import com.qa.scenariohub.dto.response.TesterExecutionResultResponse;
import com.qa.scenariohub.entity.TestExecution;
import com.qa.scenariohub.entity.TestStepExecution;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.enums.ExecutionStatus;
import com.qa.scenariohub.enums.Role;
import com.qa.scenariohub.exception.AccessDeniedException;
import com.qa.scenariohub.exception.ResourceNotFoundException;
import com.qa.scenariohub.repository.TestExecutionRepository;
import com.qa.scenariohub.repository.TestStepExecutionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class TestExecutionService {

    private final TestExecutionRepository testExecutionRepository;
    private final TestStepExecutionRepository testStepExecutionRepository;

    @Transactional(readOnly = true)
    public TestExecution findById(Long id) {
        return testExecutionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Exécution de test", "id", id));
    }

    @Transactional(readOnly = true)
    public List<TestExecution> findByCampaignId(Long campaignId) {
        return testExecutionRepository.findByCampaignId(campaignId);
    }

    @Transactional(readOnly = true)
    public List<TestExecution> findByExecutedBy(Long userId) {
        return testExecutionRepository.findByExecutedBy(userId);
    }

    @Transactional(readOnly = true)
    public List<TestExecution> findByTestCaseId(Long testCaseId) {
        return testExecutionRepository.findByTestCaseId(testCaseId);
    }

    @Transactional(readOnly = true)
    public List<TestExecution> findByProjectId(Long projectId) {
        return testExecutionRepository.findByProjectId(projectId);
    }

    @Transactional(readOnly = true)
    public List<TesterExecutionResultResponse> findResultsForTester(Long userId) {
        return testExecutionRepository.findByExecutedBy(userId).stream()
                .sorted(Comparator.comparing(TestExecution::getExecutedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(execution -> TesterExecutionResultResponse.from(execution, false))
                .toList();
    }

    @Transactional(readOnly = true)
    public TesterExecutionResultResponse findResultByIdForTester(Long executionId, Long userId) {
        TestExecution execution = findAccessibleExecution(executionId, userId, Role.TESTEUR_JUNIOR);
        return TesterExecutionResultResponse.from(execution, true);
    }

    @Transactional(readOnly = true)
    public TestExecution findAccessibleExecution(Long executionId, Long userId, Role role) {
        TestExecution execution = findById(executionId);
        if (role == Role.TESTEUR_JUNIOR && !userId.equals(execution.getExecutedBy())) {
            throw new AccessDeniedException("Vous ne pouvez consulter que vos propres résultats.");
        }
        return execution;
    }

    public TestExecution createExecution(TestExecutionRequest request, User executor) {
        TestExecution execution = TestExecution.builder()
                .testCaseId(request.getTestCaseId())
                .campaignId(request.getCampaignId())
                .executedBy(executor.getId())
                .executedAt(LocalDateTime.now())
                .notes(request.getNotes())
                .executionTime(request.getExecutionTime())
                .environmentInfo(request.getEnvironmentInfo())
                .status(request.getStatus() != null ? request.getStatus() : ExecutionStatus.SKIPPED)
                .build();

        TestExecution savedExecution = testExecutionRepository.save(execution);

        if (request.getStepExecutions() != null && !request.getStepExecutions().isEmpty()) {
            List<TestStepExecution> stepExecutions = new ArrayList<>();
            for (TestStepExecutionRequest stepReq : request.getStepExecutions()) {
                TestStepExecution stepExec = TestStepExecution.builder()
                        .testExecutionId(savedExecution.getId())
                        .stepNumber(stepReq.getStepNumber())
                        .status(stepReq.getStatus())
                        .actualResult(stepReq.getActualResult())
                        .notes(stepReq.getNotes())
                        .executionTime(stepReq.getExecutionTime())
                        .issues(stepReq.getIssues())
                        .attachments(stepReq.getAttachments())
                        .build();
                stepExecutions.add(stepExec);
            }
            testStepExecutionRepository.saveAll(stepExecutions);
            savedExecution.setStepExecutions(stepExecutions);

            // Re-calculer le statut global s'il n'est pas explicitement forcé
            if (request.getStatus() == null) {
                savedExecution.setStatus(savedExecution.calculateOverallStatus());
                testExecutionRepository.save(savedExecution);
            }
        }

        return savedExecution;
    }

    public TestExecution updateExecution(Long id, TestExecutionRequest request) {
        TestExecution execution = findById(id);
        execution.setNotes(request.getNotes());
        execution.setExecutionTime(request.getExecutionTime());
        execution.setEnvironmentInfo(request.getEnvironmentInfo());

        if (request.getStatus() != null) {
            execution.setStatus(request.getStatus());
        }

        if (request.getStepExecutions() != null) {
            testStepExecutionRepository.deleteByTestExecutionId(execution.getId());

            List<TestStepExecution> stepExecutions = new ArrayList<>();
            for (TestStepExecutionRequest stepReq : request.getStepExecutions()) {
                TestStepExecution stepExec = TestStepExecution.builder()
                        .testExecutionId(execution.getId())
                        .stepNumber(stepReq.getStepNumber())
                        .status(stepReq.getStatus())
                        .actualResult(stepReq.getActualResult())
                        .notes(stepReq.getNotes())
                        .executionTime(stepReq.getExecutionTime())
                        .issues(stepReq.getIssues())
                        .attachments(stepReq.getAttachments())
                        .build();
                stepExecutions.add(stepExec);
            }
            testStepExecutionRepository.saveAll(stepExecutions);
            execution.setStepExecutions(stepExecutions);

            if (request.getStatus() == null) {
                execution.setStatus(execution.calculateOverallStatus());
            }
        }

        return testExecutionRepository.save(execution);
    }

    public void deleteExecution(Long id) {
        TestExecution execution = findById(id);
        testExecutionRepository.delete(execution);
    }

    @Transactional(readOnly = true)
    public List<TestExecution> findForExport(Long campaignId, Long projectId, Long executedBy) {
        if (campaignId != null) {
            return findByCampaignId(campaignId);
        }
        if (projectId != null) {
            return findByProjectId(projectId);
        }
        if (executedBy != null) {
            return findByExecutedBy(executedBy);
        }
        return testExecutionRepository.findAll();
    }

    @Transactional(readOnly = true)
    public byte[] exportCsv(List<TestExecution> executions) {
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
        StringBuilder sb = new StringBuilder();
        sb.append("ID,Cas de test,Campagne,Statut,Date d'exécution,Temps (s),Notes\n");
        for (TestExecution e : executions) {
            sb.append(e.getId()).append(',');
            sb.append(csvEscape(String.valueOf(e.getTestCaseId()))).append(',');
            sb.append(csvEscape(e.getCampaignId() != null ? String.valueOf(e.getCampaignId()) : "N/A")).append(',');
            sb.append(csvEscape(e.getStatus() != null ? e.getStatus().name().toLowerCase() : "")).append(',');
            sb.append(csvEscape(e.getExecutedAt() != null ? e.getExecutedAt().format(fmt) : "")).append(',');
            sb.append(e.getExecutionTime() != null ? e.getExecutionTime() : "").append(',');
            sb.append(csvEscape(e.getNotes() != null ? e.getNotes() : "")).append('\n');
        }
        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    private static String csvEscape(String value) {
        if (value == null) return "";
        if (value.contains(",") || value.contains("\"") || value.contains("\n")) {
            return "\"" + value.replace("\"", "\"\"") + "\"";
        }
        return value;
    }
}
