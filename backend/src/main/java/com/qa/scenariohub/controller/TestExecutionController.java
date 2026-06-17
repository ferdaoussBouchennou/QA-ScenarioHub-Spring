package com.qa.scenariohub.controller;

import com.qa.scenariohub.dto.request.BugRequest;
import com.qa.scenariohub.dto.request.TestExecutionRequest;
import com.qa.scenariohub.dto.response.ApiResponse;
import com.qa.scenariohub.dto.response.TestExecutionResponse;
import com.qa.scenariohub.entity.Bug;
import com.qa.scenariohub.entity.TestExecution;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.enums.ExecutionStatus;
import com.qa.scenariohub.enums.Role;
import com.qa.scenariohub.repository.TestExecutionRepository;
import com.qa.scenariohub.security.UserPrincipal;
import com.qa.scenariohub.service.BugService;
import com.qa.scenariohub.service.TestExecutionService;
import com.qa.scenariohub.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/test-executions")
@RequiredArgsConstructor
public class TestExecutionController {

    private final TestExecutionService testExecutionService;
    private final UserService userService;
    private final BugService bugService;
    private final TestExecutionRepository testExecutionRepository;

    private TestExecutionResponse toResponse(TestExecution execution) {
        String testCaseTitle = execution.getTestCase() != null ? execution.getTestCase().getTitle() : "N/A";
        String campaignName = execution.getCampaign() != null ? execution.getCampaign().getName() : "N/A";
        return TestExecutionResponse.from(execution, testCaseTitle, campaignName);
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<TestExecutionResponse>>> listExecutions(
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        List<TestExecution> executions;
        if (user.getRole() == Role.TESTEUR_JUNIOR) {
            executions = testExecutionService.findByExecutedBy(user.getId());
        } else {
            executions = testExecutionRepository.findAllWithRelations();
        }
        List<TestExecutionResponse> responses = executions.stream().map(this::toResponse).toList();
        return ResponseEntity.ok(new ApiResponse<>(true, "Exécutions récupérées !", responses));
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> exportExecutions(
            @RequestParam(required = false) Long campaignId,
            @RequestParam(required = false) Long projectId,
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        Long executedByFilter = null;
        if (user.getRole() == Role.TESTEUR_JUNIOR) {
            executedByFilter = user.getId();
        }
        List<TestExecution> executions = testExecutionService.findForExport(campaignId, projectId, executedByFilter);
        byte[] csv = testExecutionService.exportCsv(executions);
        String filename = "executions_" + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd_HH-mm-ss")) + ".csv";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(csv);
    }

    @GetMapping("/campaign/{campaignId}")
    public ResponseEntity<ApiResponse<List<TestExecutionResponse>>> getExecutionsByCampaign(
            @PathVariable Long campaignId,
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        List<TestExecution> executions = testExecutionService.findByCampaignId(campaignId);
        if (user.getRole() == Role.TESTEUR_JUNIOR) {
            executions = executions.stream()
                    .filter(execution -> user.getId().equals(execution.getExecutedBy()))
                    .toList();
        }
        List<TestExecutionResponse> responses = executions.stream().map(this::toResponse).toList();
        return ResponseEntity.ok(new ApiResponse<>(true, "Exécutions de la campagne récupérées !", responses));
    }

    @GetMapping("/test-case/{testCaseId}")
    public ResponseEntity<ApiResponse<List<TestExecutionResponse>>> getExecutionsByTestCase(
            @PathVariable Long testCaseId,
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        List<TestExecution> executions = testExecutionService.findByTestCaseId(testCaseId);
        if (user.getRole() == Role.TESTEUR_JUNIOR) {
            executions = executions.stream()
                    .filter(execution -> user.getId().equals(execution.getExecutedBy()))
                    .toList();
        }
        List<TestExecutionResponse> responses = executions.stream().map(this::toResponse).toList();
        return ResponseEntity.ok(new ApiResponse<>(true, "Exécutions du cas de test récupérées !", responses));
    }

    @GetMapping("/project/{projectId}")
    public ResponseEntity<ApiResponse<List<TestExecutionResponse>>> getExecutionsByProject(
            @PathVariable Long projectId,
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        List<TestExecution> executions = testExecutionService.findByProjectId(projectId);
        if (user.getRole() == Role.TESTEUR_JUNIOR) {
            executions = executions.stream()
                    .filter(execution -> user.getId().equals(execution.getExecutedBy()))
                    .toList();
        }
        List<TestExecutionResponse> responses = executions.stream().map(this::toResponse).toList();
        return ResponseEntity.ok(new ApiResponse<>(true, "Exécutions du projet récupérées !", responses));
    }

    @GetMapping("/statistics")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getStatistics(
            @RequestParam(required = false) Long campaignId,
            @RequestParam(required = false) Long projectId,
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        Map<String, Object> stats = new HashMap<>();
        
        List<TestExecution> executions;
        if (campaignId != null) {
            executions = testExecutionService.findByCampaignId(campaignId);
        } else if (projectId != null) {
            executions = testExecutionService.findByProjectId(projectId);
        } else if (user.getRole() == Role.TESTEUR_JUNIOR) {
            executions = testExecutionService.findByExecutedBy(user.getId());
        } else {
            executions = testExecutionRepository.findAllWithRelations();
        }
        if (user.getRole() == Role.TESTEUR_JUNIOR) {
            executions = executions.stream()
                    .filter(execution -> user.getId().equals(execution.getExecutedBy()))
                    .toList();
        }

        long total = executions.size();
        long passed = executions.stream().filter(e -> e.getStatus() == ExecutionStatus.PASSED).count();
        long failed = executions.stream().filter(e -> e.getStatus() == ExecutionStatus.FAILED).count();
        long blocked = executions.stream().filter(e -> e.getStatus() == ExecutionStatus.BLOCKED).count();
        long skipped = executions.stream().filter(e -> e.getStatus() == ExecutionStatus.SKIPPED).count();
        
        stats.put("total", total);
        stats.put("passed", passed);
        stats.put("failed", failed);
        stats.put("blocked", blocked);
        stats.put("skipped", skipped);
        stats.put("successRate", total > 0 ? Math.round((passed * 100.0) / total * 100.0) / 100.0 : 0);
        
        return ResponseEntity.ok(new ApiResponse<>(true, "Statistiques récupérées !", stats));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<TestExecutionResponse>> getExecutionById(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        TestExecution execution = testExecutionService.findAccessibleExecution(id, user.getId(), user.getRole());
        return ResponseEntity.ok(new ApiResponse<>(true, "Exécution trouvée !", toResponse(execution)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<TestExecutionResponse>> createExecution(
            @Valid @RequestBody TestExecutionRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        User executor = userService.findById(principal.getId());
        TestExecution execution = testExecutionService.createExecution(request, executor);
        TestExecution fresh = testExecutionRepository.findByIdWithRelations(execution.getId()).orElse(execution);
        return ResponseEntity.ok(new ApiResponse<>(true, "Exécution de test enregistrée avec succès !", toResponse(fresh)));
    }

    @PostMapping("/{id}/re-execute")
    public ResponseEntity<ApiResponse<TestExecutionResponse>> reExecute(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        User executor = userService.findById(principal.getId());
        TestExecution original = testExecutionService.findAccessibleExecution(id, executor.getId(), executor.getRole());
        
        TestExecutionRequest request = new TestExecutionRequest();
        request.setTestCaseId(original.getTestCaseId());
        request.setCampaignId(original.getCampaignId());
        request.setStatus(ExecutionStatus.SKIPPED);
        request.setStepExecutions(null);
        
        TestExecution newExecution = testExecutionService.createExecution(request, executor);
        TestExecution fresh = testExecutionRepository.findByIdWithRelations(newExecution.getId()).orElse(newExecution);
        return ResponseEntity.ok(new ApiResponse<>(true, "Nouvelle exécution créée !", toResponse(fresh)));
    }

    @PostMapping("/{id}/toggle-favorite")
    public ResponseEntity<ApiResponse<TestExecutionResponse>> toggleFavorite(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        TestExecution execution = testExecutionService.findAccessibleExecution(id, user.getId(), user.getRole());
        execution.setIsFavorite(execution.getIsFavorite() == null || !execution.getIsFavorite());
        TestExecution updated = testExecutionRepository.save(execution);
        TestExecution fresh = testExecutionRepository.findByIdWithRelations(updated.getId()).orElse(updated);
        return ResponseEntity.ok(new ApiResponse<>(true, "Favori mis à jour !", toResponse(fresh)));
    }

    @PostMapping("/{id}/create-bug")
    public ResponseEntity<ApiResponse<Bug>> createBugFromExecution(
            @PathVariable Long id,
            @Valid @RequestBody BugRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        User reporter = userService.findById(principal.getId());
        TestExecution execution = testExecutionService.findAccessibleExecution(id, reporter.getId(), reporter.getRole());
        
        request.setTestCaseId(execution.getTestCaseId());
        request.setExecutionId(execution.getId());
        request.setCampaignId(execution.getCampaignId());
        
        Bug bug = bugService.createBug(request, reporter);
        return ResponseEntity.ok(new ApiResponse<>(true, "Bug créé avec succès !", bug));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @PostMapping("/bulk-delete")
    public ResponseEntity<ApiResponse<Map<String, Object>>> bulkDelete(@RequestBody Map<String, List<Long>> request) {
        List<Long> ids = request.get("ids");
        if (ids == null || ids.isEmpty()) {
            throw new RuntimeException("Aucun ID fourni");
        }
        
        for (Long id : ids) {
            testExecutionService.deleteExecution(id);
        }
        
        Map<String, Object> result = new HashMap<>();
        result.put("count", ids.size());
        result.put("message", ids.size() + " exécution(s) supprimée(s)");
        
        return ResponseEntity.ok(new ApiResponse<>(true, "Suppression groupée terminée", result));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @PostMapping("/bulk-update-status")
    public ResponseEntity<ApiResponse<Map<String, Object>>> bulkUpdateStatus(
            @RequestBody Map<String, Object> request) {
        @SuppressWarnings("unchecked")
        List<Long> ids = (List<Long>) request.get("ids");
        String status = (String) request.get("status");
        
        if (ids == null || ids.isEmpty()) {
            throw new RuntimeException("Aucun ID fourni");
        }
        
        ExecutionStatus newStatus = ExecutionStatus.valueOf(status.toUpperCase());
        int count = 0;
        
        for (Long id : ids) {
            TestExecution execution = testExecutionService.findById(id);
            execution.setStatus(newStatus);
            testExecutionRepository.save(execution);
            count++;
        }
        
        Map<String, Object> result = new HashMap<>();
        result.put("count", count);
        result.put("message", count + " exécution(s) mise(s) à jour");
        
        return ResponseEntity.ok(new ApiResponse<>(true, "Mise à jour groupée terminée", result));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<TestExecutionResponse>> updateExecution(
            @PathVariable Long id,
            @Valid @RequestBody TestExecutionRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        testExecutionService.findAccessibleExecution(id, user.getId(), user.getRole());
        TestExecution execution = testExecutionService.updateExecution(id, request);
        TestExecution fresh = testExecutionRepository.findByIdWithRelations(execution.getId()).orElse(execution);
        return ResponseEntity.ok(new ApiResponse<>(true, "Exécution de test mise à jour !", toResponse(fresh)));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteExecution(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        testExecutionService.findAccessibleExecution(id, user.getId(), user.getRole());
        testExecutionService.deleteExecution(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Exécution supprimée avec succès !"));
    }
}
