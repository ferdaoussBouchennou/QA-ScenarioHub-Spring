package com.qa.scenariohub.controller;

import com.qa.scenariohub.dto.request.TestCampaignRequest;
import com.qa.scenariohub.dto.response.ApiResponse;
import com.qa.scenariohub.dto.response.TestCampaignResponse;
import com.qa.scenariohub.entity.CampaignTestCaseAssignment;
import com.qa.scenariohub.entity.TestCampaign;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.repository.TestCampaignRepository;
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
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/test-campaigns")
@RequiredArgsConstructor
public class TestCampaignController {

    private final TestCampaignService testCampaignService;
    private final UserService userService;
    private final TestCampaignRepository testCampaignRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<TestCampaignResponse>>> getAccessibleCampaigns(@AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        List<TestCampaign> campaigns = testCampaignService.findAccessibleCampaigns(user);
        List<TestCampaignResponse> responses = campaigns.stream()
                .map(c -> TestCampaignResponse.from(
                        c,
                        c.getProject() != null ? c.getProject().getName() : "Projet #" + c.getProjectId(),
                        c.getCreator() != null ? c.getCreator().getName() : "Utilisateur #" + c.getCreatedBy()
                ))
                .collect(Collectors.toList());
        return ResponseEntity.ok(new ApiResponse<>(true, "Campagnes récupérées !", responses));
    }

    @GetMapping("/project/{projectId}")
    public ResponseEntity<ApiResponse<List<TestCampaignResponse>>> getCampaignsByProject(@PathVariable Long projectId) {
        List<TestCampaign> campaigns = testCampaignService.findByProjectId(projectId);
        List<TestCampaignResponse> responses = campaigns.stream()
                .map(c -> TestCampaignResponse.from(
                        c,
                        c.getProject() != null ? c.getProject().getName() : "Projet #" + c.getProjectId(),
                        c.getCreator() != null ? c.getCreator().getName() : "Utilisateur #" + c.getCreatedBy()
                ))
                .collect(Collectors.toList());
        return ResponseEntity.ok(new ApiResponse<>(true, "Campagnes du projet récupérées !", responses));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<TestCampaignResponse>> getCampaignById(@PathVariable Long id) {
        TestCampaign campaign = testCampaignRepository.findByIdWithRelations(id)
                .orElseGet(() -> testCampaignService.findById(id));
        return ResponseEntity.ok(new ApiResponse<>(true, "Campagne trouvée !", TestCampaignResponse.from(
                campaign,
                campaign.getProject() != null ? campaign.getProject().getName() : "Projet #" + campaign.getProjectId(),
                campaign.getCreator() != null ? campaign.getCreator().getName() : "Utilisateur #" + campaign.getCreatedBy()
        )));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<TestCampaignResponse>> createCampaign(
            @Valid @RequestBody TestCampaignRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        User creator = userService.findById(principal.getId());
        TestCampaign campaign = testCampaignService.createCampaign(request, creator);
        TestCampaign freshCampaign = testCampaignRepository.findByIdWithRelations(campaign.getId()).orElse(campaign);
        return ResponseEntity.ok(new ApiResponse<>(true, "Campagne de test créée avec succès !", TestCampaignResponse.from(
                freshCampaign,
                freshCampaign.getProject() != null ? freshCampaign.getProject().getName() : "Projet #" + freshCampaign.getProjectId(),
                freshCampaign.getCreator() != null ? freshCampaign.getCreator().getName() : "Utilisateur #" + freshCampaign.getCreatedBy()
        )));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<TestCampaignResponse>> updateCampaign(
            @PathVariable Long id,
            @Valid @RequestBody TestCampaignRequest request) {
        TestCampaign campaign = testCampaignService.updateCampaign(id, request);
        TestCampaign freshCampaign = testCampaignRepository.findByIdWithRelations(campaign.getId()).orElse(campaign);
        return ResponseEntity.ok(new ApiResponse<>(true, "Campagne mise à jour !", TestCampaignResponse.from(
                freshCampaign,
                freshCampaign.getProject() != null ? freshCampaign.getProject().getName() : "Projet #" + freshCampaign.getProjectId(),
                freshCampaign.getCreator() != null ? freshCampaign.getCreator().getName() : "Utilisateur #" + freshCampaign.getCreatedBy()
        )));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<Void>> deleteCampaign(@PathVariable Long id) {
        testCampaignService.deleteCampaign(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Campagne supprimée !"));
    }

    @PostMapping("/{id}/start")
    public ResponseEntity<ApiResponse<TestCampaignResponse>> startCampaign(@PathVariable Long id) {
        TestCampaign campaign = testCampaignService.startCampaign(id);
        TestCampaign freshCampaign = testCampaignRepository.findByIdWithRelations(campaign.getId()).orElse(campaign);
        return ResponseEntity.ok(new ApiResponse<>(true, "Campagne démarrée avec succès !", TestCampaignResponse.from(
                freshCampaign,
                freshCampaign.getProject() != null ? freshCampaign.getProject().getName() : "Projet #" + freshCampaign.getProjectId(),
                freshCampaign.getCreator() != null ? freshCampaign.getCreator().getName() : "Utilisateur #" + freshCampaign.getCreatedBy()
        )));
    }

    @PostMapping("/{id}/complete")
    public ResponseEntity<ApiResponse<TestCampaignResponse>> completeCampaign(@PathVariable Long id) {
        TestCampaign campaign = testCampaignService.completeCampaign(id);
        TestCampaign freshCampaign = testCampaignRepository.findByIdWithRelations(campaign.getId()).orElse(campaign);
        return ResponseEntity.ok(new ApiResponse<>(true, "Campagne complétée avec succès !", TestCampaignResponse.from(
                freshCampaign,
                freshCampaign.getProject() != null ? freshCampaign.getProject().getName() : "Projet #" + freshCampaign.getProjectId(),
                freshCampaign.getCreator() != null ? freshCampaign.getCreator().getName() : "Utilisateur #" + freshCampaign.getCreatedBy()
        )));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<TestCampaignResponse>> cancelCampaign(@PathVariable Long id) {
        TestCampaign campaign = testCampaignService.cancelCampaign(id);
        TestCampaign freshCampaign = testCampaignRepository.findByIdWithRelations(campaign.getId()).orElse(campaign);
        return ResponseEntity.ok(new ApiResponse<>(true, "Campagne annulée !", TestCampaignResponse.from(
                freshCampaign,
                freshCampaign.getProject() != null ? freshCampaign.getProject().getName() : "Projet #" + freshCampaign.getProjectId(),
                freshCampaign.getCreator() != null ? freshCampaign.getCreator().getName() : "Utilisateur #" + freshCampaign.getCreatedBy()
        )));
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
