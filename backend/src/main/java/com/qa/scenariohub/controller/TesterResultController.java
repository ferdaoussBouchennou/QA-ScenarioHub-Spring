package com.qa.scenariohub.controller;

import com.qa.scenariohub.dto.response.ApiResponse;
import com.qa.scenariohub.dto.response.TesterExecutionResultResponse;
import com.qa.scenariohub.security.UserPrincipal;
import com.qa.scenariohub.service.TestExecutionService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/testeur/results")
@PreAuthorize("hasRole('TESTEUR_JUNIOR')")
@RequiredArgsConstructor
public class TesterResultController {

    private final TestExecutionService testExecutionService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<TesterExecutionResultResponse>>> list(
            @AuthenticationPrincipal UserPrincipal principal) {
        List<TesterExecutionResultResponse> results = testExecutionService.findResultsForTester(principal.getId());
        return ResponseEntity.ok(new ApiResponse<>(true, "Résultats du testeur récupérés !", results));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<TesterExecutionResultResponse>> get(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        TesterExecutionResultResponse result = testExecutionService.findResultByIdForTester(id, principal.getId());
        return ResponseEntity.ok(new ApiResponse<>(true, "Résultat récupéré !", result));
    }
}
