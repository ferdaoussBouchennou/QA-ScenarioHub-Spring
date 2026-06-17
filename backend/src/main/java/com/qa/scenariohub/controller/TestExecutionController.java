package com.qa.scenariohub.controller;

import com.qa.scenariohub.dto.request.BugRequest;
import com.qa.scenariohub.dto.request.TestExecutionRequest;
import com.qa.scenariohub.dto.response.ApiResponse;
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

    @GetMapping
    public ResponseEntity<ApiResponse<List<TestExecution>>> listExecutions(
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        List<TestExecution> executions;
        if (user.getRole() == Role.TESTEUR_JUNIOR) {
            executions = testExecutionService.findByExecutedBy(user.getId());
        } else {
            executions = testExecutionRepository.findAll();
        }
        return ResponseEntity.ok(new ApiResponse<>(true, "Exécutions récupérées !", executions));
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
    public ResponseEntity<ApiResponse<List<TestExecution>>> getExecutionsByCampaign(
            @PathVariable Long campaignId,
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        List<TestExecution> executions = testExecutionService.findByCampaignId(campaignId);
        if (user.getRole() == Role.TESTEUR_JUNIOR) {
            executions = executions.stream()
                    .filter(execution -> user.getId().equals(execution.getExecutedBy()))
                    .toList();
        }
        return ResponseEntity.ok(new ApiResponse<>(true, "Exécutions de la campagne récupérées !", executions));
    }

    @GetMapping("/test-case/{testCaseId}")
    public ResponseEntity<ApiResponse<List<TestExecution>>> getExecutionsByTestCase(
            @PathVariable Long testCaseId,
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        List<TestExecution> executions = testExecutionService.findByTestCaseId(testCaseId);
        if (user.getRole() == Role.TESTEUR_JUNIOR) {
            executions = executions.stream()
                    .filter(execution -> user.getId().equals(execution.getExecutedBy()))
                    .toList();
        }
        return ResponseEntity.ok(new ApiResponse<>(true, "Exécutions du cas de test récupérées !", executions));
    }

    @GetMapping("/project/{projectId}")
    public ResponseEntity<ApiResponse<List<TestExecution>>> getExecutionsByProject(
            @PathVariable Long projectId,
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        List<TestExecution> executions = testExecutionService.findByProjectId(projectId);
        if (user.getRole() == Role.TESTEUR_JUNIOR) {
            executions = executions.stream()
                    .filter(execution -> user.getId().equals(execution.getExecutedBy()))
                    .toList();
        }
        return ResponseEntity.ok(new ApiResponse<>(true, "Exécutions du projet récupérées !", executions));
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
            executions = testExecutionRepository.findAll();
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
    public ResponseEntity<ApiResponse<TestExecution>> getExecutionById(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        TestExecution execution = testExecutionService.findAccessibleExecution(id, user.getId(), user.getRole());
        return ResponseEntity.ok(new ApiResponse<>(true, "Exécution trouvée !", execution));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<TestExecution>> createExecution(
            @Valid @RequestBody TestExecutionRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        User executor = userService.findById(principal.getId());
        TestExecution execution = testExecutionService.createExecution(request, executor);
        return ResponseEntity.ok(new ApiResponse<>(true, "Exécution de test enregistrée avec succès !", execution));
    }

    @PostMapping("/{id}/re-execute")
    public ResponseEntity<ApiResponse<TestExecution>> reExecute(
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
        return ResponseEntity.ok(new ApiResponse<>(true, "Nouvelle exécution créée !", newExecution));
    }

    @PostMapping("/{id}/toggle-favorite")
    public ResponseEntity<ApiResponse<TestExecution>> toggleFavorite(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        TestExecution execution = testExecutionService.findAccessibleExecution(id, user.getId(), user.getRole());
        execution.setIsFavorite(execution.getIsFavorite() == null || !execution.getIsFavorite());
        TestExecution updated = testExecutionRepository.save(execution);
        return ResponseEntity.ok(new ApiResponse<>(true, "Favori mis à jour !", updated));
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
    public ResponseEntity<ApiResponse<TestExecution>> updateExecution(
            @PathVariable Long id,
            @Valid @RequestBody TestExecutionRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        testExecutionService.findAccessibleExecution(id, user.getId(), user.getRole());
        TestExecution execution = testExecutionService.updateExecution(id, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Exécution de test mise à jour !", execution));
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
