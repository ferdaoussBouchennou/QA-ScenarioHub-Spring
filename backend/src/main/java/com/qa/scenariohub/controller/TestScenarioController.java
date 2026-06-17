package com.qa.scenariohub.controller;

import com.qa.scenariohub.dto.request.ScenarioBulkActionRequest;
import com.qa.scenariohub.dto.request.TestScenarioRequest;
import com.qa.scenariohub.dto.response.ApiResponse;
import com.qa.scenariohub.entity.Project;
import com.qa.scenariohub.entity.TestScenario;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.repository.ProjectRepository;
import com.qa.scenariohub.security.UserPrincipal;
import com.qa.scenariohub.service.TestScenarioService;
import com.qa.scenariohub.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/test-scenarios")
@RequiredArgsConstructor
public class TestScenarioController {

    private final TestScenarioService testScenarioService;
    private final UserService userService;
    private final ProjectRepository projectRepository;

    private Map<String, Object> enrichScenario(TestScenario s, Map<Long, String> projectNames) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", s.getId());
        m.put("title", s.getTitle());
        m.put("description", s.getDescription());
        m.put("projectId", s.getProjectId());
        m.put("projectName", projectNames.getOrDefault(s.getProjectId(), "Projet #" + s.getProjectId()));
        m.put("moduleId", s.getModuleId());
        m.put("createdBy", s.getCreatedBy());
        m.put("validationStatus", s.getValidationStatus());
        m.put("validatedBy", s.getValidatedBy());
        m.put("validatedAt", s.getValidatedAt());
        m.put("rejectionReason", s.getRejectionReason());
        m.put("createdAt", s.getCreatedAt());
        return m;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listScenarios() {
        List<TestScenario> scenarios = testScenarioService.findAll();
        Map<Long, String> projectNames = projectRepository.findAll().stream()
            .collect(Collectors.toMap(Project::getId, Project::getName, (a, b) -> a));
        List<Map<String, Object>> enriched = scenarios.stream()
            .map(s -> enrichScenario(s, projectNames))
            .toList();
        return ResponseEntity.ok(new ApiResponse<>(true, "Scénarios récupérés !", enriched));
    }

    @GetMapping("/project/{projectId}")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getScenariosByProject(@PathVariable Long projectId) {
        List<TestScenario> scenarios = testScenarioService.findByProjectId(projectId);
        String projectName = projectRepository.findById(projectId).map(Project::getName).orElse("Projet #" + projectId);
        Map<Long, String> projectNames = Map.of(projectId, projectName);
        List<Map<String, Object>> enriched = scenarios.stream()
            .map(s -> enrichScenario(s, projectNames))
            .toList();
        return ResponseEntity.ok(new ApiResponse<>(true, "Scénarios récupérés !", enriched));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<TestScenario>> getScenarioById(@PathVariable Long id) {
        TestScenario scenario = testScenarioService.findById(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Scénario trouvé !", scenario));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<TestScenario>> createScenario(
            @Valid @RequestBody TestScenarioRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        User creator = userService.findById(principal.getId());
        TestScenario scenario = testScenarioService.createScenario(request, creator);
        return ResponseEntity.ok(new ApiResponse<>(true, "Scénario créé avec succès !", scenario));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<TestScenario>> updateScenario(
            @PathVariable Long id,
            @Valid @RequestBody TestScenarioRequest request) {
        TestScenario scenario = testScenarioService.updateScenario(id, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Scénario mis à jour !", scenario));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteScenario(@PathVariable Long id) {
        testScenarioService.deleteScenario(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Scénario supprimé !"));
    }

    @PostMapping("/{id}/validate")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<TestScenario>> validateScenario(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        User validator = userService.findById(principal.getId());
        TestScenario scenario = testScenarioService.validateScenario(id, validator);
        return ResponseEntity.ok(new ApiResponse<>(true, "Scénario validé avec succès !", scenario));
    }

    @PostMapping("/bulk-action")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> bulkAction(
            @Valid @RequestBody ScenarioBulkActionRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        User actor = userService.findById(principal.getId());
        int count = testScenarioService.bulkAction(
                request.getAction(),
                request.getScenarioIds(),
                actor,
                request.getRejectionReason());
        return ResponseEntity.ok(new ApiResponse<>(true, count + " scénario(s) traité(s).", Map.of("count", count)));
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<TestScenario>> rejectScenario(
            @PathVariable Long id,
            @RequestParam String reason,
            @AuthenticationPrincipal UserPrincipal principal) {
        User validator = userService.findById(principal.getId());
        TestScenario scenario = testScenarioService.rejectScenario(id, validator, reason);
        return ResponseEntity.ok(new ApiResponse<>(true, "Scénario rejeté !", scenario));
    }
}
