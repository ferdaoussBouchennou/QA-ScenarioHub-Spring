package com.qa.scenariohub.controller;

import com.qa.scenariohub.dto.request.TestStepRequest;
import com.qa.scenariohub.dto.response.ApiResponse;
import com.qa.scenariohub.entity.TestCase;
import com.qa.scenariohub.entity.TestStep;
import com.qa.scenariohub.repository.TestCaseRepository;
import com.qa.scenariohub.repository.TestStepRepository;
import com.qa.scenariohub.service.TestCaseService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/test-steps")
@RequiredArgsConstructor
public class TestStepController {

    private final TestStepRepository testStepRepository;
    private final TestCaseRepository testCaseRepository;
    private final TestCaseService testCaseService;

    @GetMapping("/test-case/{testCaseId}")
    public ResponseEntity<ApiResponse<List<TestStep>>> getStepsByTestCase(@PathVariable Long testCaseId) {
        List<TestStep> steps = testStepRepository.findByTestCaseIdOrderByStepNumberAsc(testCaseId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Étapes récupérées avec succès !", steps));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<TestStep>> getStepById(@PathVariable Long id) {
        TestStep step = testStepRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Étape non trouvée"));
        return ResponseEntity.ok(new ApiResponse<>(true, "Étape trouvée !", step));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<TestStep>> createStep(@Valid @RequestBody TestStepRequest request) {
        // Verify test case exists
        TestCase testCase = testCaseRepository.findById(request.getTestCaseId())
                .orElseThrow(() -> new RuntimeException("Cas de test non trouvé"));

        // Check if step number already exists
        if (testStepRepository.findByTestCaseIdOrderByStepNumberAsc(request.getTestCaseId())
                .stream()
                .anyMatch(s -> s.getStepNumber().equals(request.getStepNumber()))) {
            throw new RuntimeException("Ce numéro d'étape existe déjà");
        }

        TestStep step = TestStep.builder()
                .testCaseId(request.getTestCaseId())
                .stepNumber(request.getStepNumber())
                .action(request.getAction())
                .expectedResult(request.getExpectedResult())
                .build();

        TestStep saved = testStepRepository.save(step);
        return ResponseEntity.ok(new ApiResponse<>(true, "Étape créée avec succès !", saved));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<TestStep>> updateStep(
            @PathVariable Long id,
            @Valid @RequestBody TestStepRequest request) {
        TestStep step = testStepRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Étape non trouvée"));

        // Check if step number already exists (excluding current step)
        if (testStepRepository.findByTestCaseIdOrderByStepNumberAsc(step.getTestCaseId())
                .stream()
                .anyMatch(s -> !s.getId().equals(id) && s.getStepNumber().equals(request.getStepNumber()))) {
            throw new RuntimeException("Ce numéro d'étape existe déjà");
        }

        step.setStepNumber(request.getStepNumber());
        step.setAction(request.getAction());
        step.setExpectedResult(request.getExpectedResult());

        TestStep updated = testStepRepository.save(step);
        return ResponseEntity.ok(new ApiResponse<>(true, "Étape mise à jour avec succès !", updated));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<Void>> deleteStep(@PathVariable Long id) {
        TestStep step = testStepRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Étape non trouvée"));
        testStepRepository.delete(step);
        return ResponseEntity.ok(new ApiResponse<>(true, "Étape supprimée avec succès !"));
    }

    @PostMapping("/reorder")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> reorderSteps(@RequestBody Map<String, Object> request) {
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> stepsData = (List<Map<String, Object>>) request.get("steps");

        for (Map<String, Object> stepData : stepsData) {
            Long stepId = Long.valueOf(stepData.get("id").toString());
            Integer stepNumber = Integer.valueOf(stepData.get("step_number").toString());

            TestStep step = testStepRepository.findById(stepId)
                    .orElseThrow(() -> new RuntimeException("Étape non trouvée"));
            step.setStepNumber(stepNumber);
            testStepRepository.save(step);
        }

        return ResponseEntity.ok(new ApiResponse<>(true, "Étapes réorganisées avec succès !", Map.of("success", true)));
    }

    @GetMapping("/test-case/{testCaseId}/next-number")
    public ResponseEntity<ApiResponse<Map<String, Integer>>> getNextStepNumber(@PathVariable Long testCaseId) {
        List<TestStep> steps = testStepRepository.findByTestCaseIdOrderByStepNumberAsc(testCaseId);
        int nextNumber = steps.isEmpty() ? 1 : steps.stream().mapToInt(TestStep::getStepNumber).max().orElse(0) + 1;
        return ResponseEntity.ok(new ApiResponse<>(true, "Numéro d'étape suivant", Map.of("nextStepNumber", nextNumber)));
    }
}
