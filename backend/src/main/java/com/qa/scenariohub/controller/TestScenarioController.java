package com.qa.scenariohub.controller;

import com.qa.scenariohub.dto.request.ScenarioBulkActionRequest;
import com.qa.scenariohub.dto.request.TestScenarioRequest;
import com.qa.scenariohub.dto.response.ApiResponse;
import com.qa.scenariohub.dto.response.TestScenarioResponse;
import com.qa.scenariohub.entity.TestScenario;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.security.UserPrincipal;
import com.qa.scenariohub.service.TestScenarioService;
import com.qa.scenariohub.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/test-scenarios")
@RequiredArgsConstructor
public class TestScenarioController {

    private final TestScenarioService testScenarioService;
    private final UserService userService;

    private TestScenarioResponse toResponse(TestScenario scenario) {
        String projectName = scenario.getProject() != null ? scenario.getProject().getName() : "Projet #" + scenario.getProjectId();
        return TestScenarioResponse.from(scenario, projectName);
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<TestScenarioResponse>>> listScenarios() {
        List<TestScenario> scenarios = testScenarioService.findAll();
        List<TestScenarioResponse> responses = scenarios.stream()
            .map(this::toResponse)
            .toList();
        return ResponseEntity.ok(new ApiResponse<>(true, "Scénarios récupérés !", responses));
    }

    @GetMapping("/project/{projectId}")
    public ResponseEntity<ApiResponse<List<TestScenarioResponse>>> getScenariosByProject(@PathVariable Long projectId) {
        List<TestScenario> scenarios = testScenarioService.findByProjectId(projectId);
        List<TestScenarioResponse> responses = scenarios.stream()
            .map(this::toResponse)
            .toList();
        return ResponseEntity.ok(new ApiResponse<>(true, "Scénarios récupérés !", responses));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<TestScenarioResponse>> getScenarioById(@PathVariable Long id) {
        TestScenario scenario = testScenarioService.findById(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Scénario trouvé !", toResponse(scenario)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<TestScenarioResponse>> createScenario(
            @Valid @RequestBody TestScenarioRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        User creator = userService.findById(principal.getId());
        TestScenario scenario = testScenarioService.createScenario(request, creator);
        TestScenario freshScenario = testScenarioService.findById(scenario.getId()); // load relations
        return ResponseEntity.ok(new ApiResponse<>(true, "Scénario créé avec succès !", toResponse(freshScenario)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<TestScenarioResponse>> updateScenario(
            @PathVariable Long id,
            @Valid @RequestBody TestScenarioRequest request) {
        TestScenario scenario = testScenarioService.updateScenario(id, request);
        TestScenario freshScenario = testScenarioService.findById(scenario.getId()); // load relations
        return ResponseEntity.ok(new ApiResponse<>(true, "Scénario mis à jour !", toResponse(freshScenario)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteScenario(@PathVariable Long id) {
        testScenarioService.deleteScenario(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Scénario supprimé !"));
    }

    @PostMapping("/{id}/validate")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<TestScenarioResponse>> validateScenario(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        User validator = userService.findById(principal.getId());
        TestScenario scenario = testScenarioService.validateScenario(id, validator);
        TestScenario freshScenario = testScenarioService.findById(scenario.getId());
        return ResponseEntity.ok(new ApiResponse<>(true, "Scénario validé avec succès !", toResponse(freshScenario)));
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
    public ResponseEntity<ApiResponse<TestScenarioResponse>> rejectScenario(
            @PathVariable Long id,
            @RequestParam String reason,
            @AuthenticationPrincipal UserPrincipal principal) {
        User validator = userService.findById(principal.getId());
        TestScenario scenario = testScenarioService.rejectScenario(id, validator, reason);
        TestScenario freshScenario = testScenarioService.findById(scenario.getId());
        return ResponseEntity.ok(new ApiResponse<>(true, "Scénario rejeté !", toResponse(freshScenario)));
    }
}
