package com.qa.scenariohub.controller;

import com.qa.scenariohub.dto.request.TestCampaignRequest;
import com.qa.scenariohub.dto.response.ApiResponse;
import com.qa.scenariohub.entity.CampaignTestCaseAssignment;
import com.qa.scenariohub.entity.TestCampaign;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.security.UserPrincipal;
import com.qa.scenariohub.service.TestCampaignService;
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
import java.util.List;

@RestController
@RequestMapping("/api/test-campaigns")
@RequiredArgsConstructor
public class TestCampaignController {

    private final TestCampaignService testCampaignService;
    private final UserService userService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<TestCampaign>>> getAccessibleCampaigns(@AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        List<TestCampaign> campaigns = testCampaignService.findAccessibleCampaigns(user);
        return ResponseEntity.ok(new ApiResponse<>(true, "Campagnes récupérées !", campaigns));
    }

    @GetMapping("/project/{projectId}")
    public ResponseEntity<ApiResponse<List<TestCampaign>>> getCampaignsByProject(@PathVariable Long projectId) {
        List<TestCampaign> campaigns = testCampaignService.findByProjectId(projectId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Campagnes du projet récupérées !", campaigns));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<TestCampaign>> getCampaignById(@PathVariable Long id) {
        TestCampaign campaign = testCampaignService.findById(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Campagne trouvée !", campaign));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<TestCampaign>> createCampaign(
            @Valid @RequestBody TestCampaignRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        User creator = userService.findById(principal.getId());
        TestCampaign campaign = testCampaignService.createCampaign(request, creator);
        return ResponseEntity.ok(new ApiResponse<>(true, "Campagne de test créée avec succès !", campaign));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<TestCampaign>> updateCampaign(
            @PathVariable Long id,
            @Valid @RequestBody TestCampaignRequest request) {
        TestCampaign campaign = testCampaignService.updateCampaign(id, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Campagne mise à jour avec succès !", campaign));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<Void>> deleteCampaign(@PathVariable Long id) {
        testCampaignService.deleteCampaign(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Campagne supprimée !"));
    }

    @PostMapping("/{id}/start")
    public ResponseEntity<ApiResponse<TestCampaign>> startCampaign(@PathVariable Long id) {
        TestCampaign campaign = testCampaignService.startCampaign(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Campagne démarrée avec succès !", campaign));
    }

    @PostMapping("/{id}/complete")
    public ResponseEntity<ApiResponse<TestCampaign>> completeCampaign(@PathVariable Long id) {
        TestCampaign campaign = testCampaignService.completeCampaign(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Campagne complétée avec succès !", campaign));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<TestCampaign>> cancelCampaign(@PathVariable Long id) {
        TestCampaign campaign = testCampaignService.cancelCampaign(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Campagne annulée !", campaign));
    }

    @PostMapping("/{id}/assign")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<CampaignTestCaseAssignment>> assignTestCase(
            @PathVariable Long id,
            @RequestParam Long testCaseId,
            @RequestParam Long testerId,
            @AuthenticationPrincipal UserPrincipal principal) {
        User assigner = userService.findById(principal.getId());
        CampaignTestCaseAssignment assignment = testCampaignService.assignTestCaseToTester(id, testCaseId, testerId, assigner);
        return ResponseEntity.ok(new ApiResponse<>(true, "Cas de test assigné avec succès !", assignment));
    }

    @DeleteMapping("/{id}/assign")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<Void>> removeAssignment(
            @PathVariable Long id,
            @RequestParam Long testCaseId,
            @RequestParam Long testerId) {
        testCampaignService.removeTestCaseAssignment(id, testCaseId, testerId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Assignation retirée avec succès !"));
    }

    @GetMapping("/{id}/assignments")
    public ResponseEntity<ApiResponse<List<CampaignTestCaseAssignment>>> getAssignments(@PathVariable Long id) {
        List<CampaignTestCaseAssignment> assignments = testCampaignService.getAssignments(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Assignations de la campagne récupérées !", assignments));
    }

    @GetMapping("/{id}/export")
    public ResponseEntity<byte[]> exportCampaign(@PathVariable Long id,
                                                 @RequestParam(defaultValue = "csv") String format) {
        TestCampaign campaign = testCampaignService.findById(id);
        String baseName = "campaign_" + campaign.getName().replace(" ", "_") + "_"
                + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd_HH-mm-ss"));
        if ("pdf".equalsIgnoreCase(format)) {
            byte[] pdfBytes = testCampaignService.exportCampaignPdf(campaign);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + baseName + ".pdf\"")
                    .contentType(MediaType.APPLICATION_PDF)
                    .body(pdfBytes);
        } else {
            byte[] csv = testCampaignService.exportCampaignCsv(campaign);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + baseName + ".csv\"")
                    .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                    .body(csv);
        }
    }
}
