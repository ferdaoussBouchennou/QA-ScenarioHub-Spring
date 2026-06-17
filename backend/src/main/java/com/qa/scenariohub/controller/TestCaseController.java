package com.qa.scenariohub.controller;

import com.qa.scenariohub.dto.request.TestCaseRequest;
import com.qa.scenariohub.dto.response.ApiResponse;
import com.qa.scenariohub.entity.TestCase;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.security.UserPrincipal;
import com.qa.scenariohub.service.TestCaseService;
import com.qa.scenariohub.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/test-cases")
@RequiredArgsConstructor
public class TestCaseController {

    private final TestCaseService testCaseService;
    private final UserService userService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<TestCase>>> listTestCases(
            @RequestParam(required = false) Long projectId,
            @RequestParam(required = false) Long scenarioId) {
        List<TestCase> testCases = testCaseService.findAll(projectId, scenarioId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Cas de test récupérés !", testCases));
    }

    @GetMapping("/scenario/{scenarioId}")
    public ResponseEntity<ApiResponse<List<TestCase>>> getTestCasesByScenario(@PathVariable Long scenarioId) {
        List<TestCase> testCases = testCaseService.findByScenarioId(scenarioId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Cas de test récupérés !", testCases));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<TestCase>> getTestCaseById(@PathVariable Long id) {
        TestCase testCase = testCaseService.findById(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Cas de test trouvé !", testCase));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @PostMapping("/{id}/duplicate")
    public ResponseEntity<ApiResponse<TestCase>> duplicateTestCase(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        User creator = userService.findById(principal.getId());
        TestCase copy = testCaseService.duplicateTestCase(id, creator);
        return ResponseEntity.ok(new ApiResponse<>(true, "Cas de test dupliqué avec succès !", copy));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @PostMapping
    public ResponseEntity<ApiResponse<TestCase>> createTestCase(
            @Valid @RequestBody TestCaseRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        User creator = userService.findById(principal.getId());
        TestCase testCase = testCaseService.createTestCase(request, creator);
        return ResponseEntity.ok(new ApiResponse<>(true, "Cas de test créé avec succès !", testCase));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<TestCase>> updateTestCase(
            @PathVariable Long id,
            @Valid @RequestBody TestCaseRequest request) {
        TestCase testCase = testCaseService.updateTestCase(id, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Cas de test mis à jour !", testCase));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteTestCase(@PathVariable Long id) {
        testCaseService.deleteTestCase(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Cas de test supprimé !"));
    }
}
