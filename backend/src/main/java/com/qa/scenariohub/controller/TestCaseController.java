package com.qa.scenariohub.controller;

import com.qa.scenariohub.dto.request.TestCaseRequest;
import com.qa.scenariohub.dto.response.ApiResponse;
import com.qa.scenariohub.dto.response.TestCaseResponse;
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
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/test-cases")
@RequiredArgsConstructor
public class TestCaseController {

    private final TestCaseService testCaseService;
    private final UserService userService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<TestCaseResponse>>> listTestCases(
            @RequestParam(required = false) Long projectId,
            @RequestParam(required = false) Long scenarioId) {
        List<TestCase> testCases = testCaseService.findAll(projectId, scenarioId);
        List<TestCaseResponse> responses = testCases.stream().map(TestCaseResponse::from).collect(Collectors.toList());
        return ResponseEntity.ok(new ApiResponse<>(true, "Cas de test récupérés !", responses));
    }

    @GetMapping("/scenario/{scenarioId}")
    public ResponseEntity<ApiResponse<List<TestCaseResponse>>> getTestCasesByScenario(@PathVariable Long scenarioId) {
        List<TestCase> testCases = testCaseService.findByScenarioId(scenarioId);
        List<TestCaseResponse> responses = testCases.stream().map(TestCaseResponse::from).collect(Collectors.toList());
        return ResponseEntity.ok(new ApiResponse<>(true, "Cas de test récupérés !", responses));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<TestCaseResponse>> getTestCaseById(@PathVariable Long id) {
        TestCase testCase = testCaseService.findById(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Cas de test trouvé !", TestCaseResponse.from(testCase)));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @PostMapping("/{id}/duplicate")
    public ResponseEntity<ApiResponse<TestCaseResponse>> duplicateTestCase(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        User creator = userService.findById(principal.getId());
        TestCase copy = testCaseService.duplicateTestCase(id, creator);
        return ResponseEntity.ok(new ApiResponse<>(true, "Cas de test dupliqué avec succès !", TestCaseResponse.from(copy)));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @PostMapping
    public ResponseEntity<ApiResponse<TestCaseResponse>> createTestCase(
            @Valid @RequestBody TestCaseRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        User creator = userService.findById(principal.getId());
        TestCase testCase = testCaseService.createTestCase(request, creator);
        return ResponseEntity.ok(new ApiResponse<>(true, "Cas de test créé avec succès !", TestCaseResponse.from(testCase)));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<TestCaseResponse>> updateTestCase(
            @PathVariable Long id,
            @Valid @RequestBody TestCaseRequest request) {
        TestCase testCase = testCaseService.updateTestCase(id, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Cas de test mis à jour !", TestCaseResponse.from(testCase)));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteTestCase(@PathVariable Long id) {
        testCaseService.deleteTestCase(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Cas de test supprimé !"));
    }
}
