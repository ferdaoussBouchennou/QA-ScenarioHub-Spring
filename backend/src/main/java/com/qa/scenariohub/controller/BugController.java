package com.qa.scenariohub.controller;

import com.qa.scenariohub.dto.request.BugRequest;
import com.qa.scenariohub.dto.response.ApiResponse;
import com.qa.scenariohub.entity.Bug;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.enums.BugSeverity;
import com.qa.scenariohub.enums.BugStatus;
import com.qa.scenariohub.repository.BugRepository;
import com.qa.scenariohub.security.UserPrincipal;
import com.qa.scenariohub.service.BugService;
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

@RestController
@RequestMapping("/api/bugs")
@RequiredArgsConstructor
public class BugController {

    private final BugService bugService;
    private final UserService userService;
    private final BugRepository bugRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<Bug>>> getAllBugs() {
        List<Bug> bugs = bugService.findAll();
        return ResponseEntity.ok(new ApiResponse<>(true, "Bugs récupérés !", bugs));
    }

    @GetMapping("/active")
    public ResponseEntity<ApiResponse<List<Bug>>> getActiveBugs() {
        List<Bug> bugs = bugService.findActive();
        return ResponseEntity.ok(new ApiResponse<>(true, "Bugs actifs récupérés !", bugs));
    }

    @GetMapping("/project/{projectId}")
    public ResponseEntity<ApiResponse<List<Bug>>> getBugsByProject(@PathVariable Long projectId) {
        List<Bug> bugs = bugService.findByProjectId(projectId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Bugs du projet récupérés !", bugs));
    }

    @GetMapping("/campaign/{campaignId}")
    public ResponseEntity<ApiResponse<List<Bug>>> getBugsByCampaign(@PathVariable Long campaignId) {
        List<Bug> bugs = bugService.findByCampaignId(campaignId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Bugs de la campagne récupérés !", bugs));
    }

    @GetMapping("/assigned/{userId}")
    public ResponseEntity<ApiResponse<List<Bug>>> getBugsByAssignedTo(@PathVariable Long userId) {
        List<Bug> bugs = bugService.findByAssignedTo(userId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Bugs assignés récupérés !", bugs));
    }

    @GetMapping("/reported/{userId}")
    public ResponseEntity<ApiResponse<List<Bug>>> getBugsByReportedBy(@PathVariable Long userId) {
        List<Bug> bugs = bugRepository.findByReportedBy(userId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Bugs signalés récupérés !", bugs));
    }

    @GetMapping("/statistics")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getStatistics(
            @RequestParam(required = false) Long projectId,
            @RequestParam(required = false) Long campaignId,
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        Map<String, Object> stats = new HashMap<>();
        
        List<Bug> bugs;
        if (campaignId != null) {
            bugs = bugService.findByCampaignId(campaignId);
        } else if (projectId != null) {
            bugs = bugService.findByProjectId(projectId);
        } else if (user.getRole().name().equals("TESTEUR_JUNIOR")) {
            bugs = bugRepository.findByReportedBy(user.getId());
        } else {
            bugs = bugService.findAll();
        }
        
        long total = bugs.size();
        long open = bugs.stream().filter(b -> b.getStatus() == BugStatus.OPEN).count();
        long inProgress = bugs.stream().filter(b -> b.getStatus() == BugStatus.IN_PROGRESS).count();
        long resolved = bugs.stream().filter(b -> b.getStatus() == BugStatus.RESOLVED).count();
        long closed = bugs.stream().filter(b -> b.getStatus() == BugStatus.CLOSED).count();
        long critical = bugs.stream().filter(b -> b.getSeverity() == BugSeverity.CRITICAL).count();
        
        stats.put("total", total);
        stats.put("open", open);
        stats.put("inProgress", inProgress);
        stats.put("resolved", resolved);
        stats.put("closed", closed);
        stats.put("critical", critical);
        stats.put("active", open + inProgress);
        
        return ResponseEntity.ok(new ApiResponse<>(true, "Statistiques récupérées !", stats));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Bug>> getBugById(@PathVariable Long id) {
        Bug bug = bugService.findById(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Bug trouvé !", bug));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Bug>> createBug(
            @Valid @RequestBody BugRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        User reporter = userService.findById(principal.getId());
        Bug bug = bugService.createBug(request, reporter);
        return ResponseEntity.ok(new ApiResponse<>(true, "Bug signalé avec succès !", bug));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<Bug>> updateBug(
            @PathVariable Long id,
            @Valid @RequestBody BugRequest request) {
        Bug bug = bugService.updateBug(id, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Bug mis à jour avec succès !", bug));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteBug(@PathVariable Long id) {
        bugService.deleteBug(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Bug supprimé avec succès !"));
    }

    @PostMapping("/{id}/assign")
    public ResponseEntity<ApiResponse<Bug>> assignBug(@PathVariable Long id, @RequestParam Long userId) {
        Bug bug = bugService.assignBug(id, userId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Bug assigné !", bug));
    }

    @PostMapping("/{id}/resolve")
    public ResponseEntity<ApiResponse<Bug>> resolveBug(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        User resolver = userService.findById(principal.getId());
        Bug bug = bugService.resolveBug(id, resolver);
        return ResponseEntity.ok(new ApiResponse<>(true, "Bug marqué comme résolu !", bug));
    }

    @PostMapping("/{id}/reopen")
    public ResponseEntity<ApiResponse<Bug>> reopenBug(@PathVariable Long id) {
        Bug bug = bugService.reopenBug(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Bug réouvert !", bug));
    }

    @PostMapping("/{id}/close")
    public ResponseEntity<ApiResponse<Bug>> closeBug(@PathVariable Long id) {
        Bug bug = bugService.findById(id);
        bug.setStatus(BugStatus.CLOSED);
        Bug updated = bugRepository.save(bug);
        return ResponseEntity.ok(new ApiResponse<>(true, "Bug fermé !", updated));
    }

    @PostMapping("/{id}/remove-attachment")
    public ResponseEntity<ApiResponse<Bug>> removeAttachment(
            @PathVariable Long id,
            @RequestBody Map<String, String> request) {
        Bug bug = bugService.findById(id);
        String attachmentToRemove = request.get("attachment");
        if (attachmentToRemove != null && bug.getAttachments() != null) {
            String[] attachments = bug.getAttachments().split(",");
            String newAttachments = String.join(",", List.of(attachments).stream()
                    .filter(a -> !a.trim().equals(attachmentToRemove.trim()))
                    .toList());
            bug.setAttachments(newAttachments.isEmpty() ? null : newAttachments);
            Bug updated = bugRepository.save(bug);
            return ResponseEntity.ok(new ApiResponse<>(true, "Pièce jointe supprimée !", updated));
        }
        return ResponseEntity.ok(new ApiResponse<>(true, "Pièce jointe supprimée !", bug));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @PostMapping("/bulk-delete")
    public ResponseEntity<ApiResponse<Map<String, Object>>> bulkDelete(@RequestBody Map<String, List<Long>> request) {
        List<Long> ids = request.get("ids");
        if (ids == null || ids.isEmpty()) {
            throw new RuntimeException("Aucun ID fourni");
        }
        
        for (Long id : ids) {
            bugService.deleteBug(id);
        }
        
        Map<String, Object> result = new HashMap<>();
        result.put("count", ids.size());
        result.put("message", ids.size() + " bug(s) supprimé(s)");
        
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
        
        BugStatus newStatus = BugStatus.valueOf(status.toUpperCase());
        int count = 0;
        
        for (Long id : ids) {
            Bug bug = bugService.findById(id);
            bug.setStatus(newStatus);
            bugRepository.save(bug);
            count++;
        }
        
        Map<String, Object> result = new HashMap<>();
        result.put("count", count);
        result.put("message", count + " bug(s) mis à jour");
        
        return ResponseEntity.ok(new ApiResponse<>(true, "Mise à jour groupée terminée", result));
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    @PostMapping("/bulk-assign")
    public ResponseEntity<ApiResponse<Map<String, Object>>> bulkAssign(
            @RequestBody Map<String, Object> request) {
        @SuppressWarnings("unchecked")
        List<Long> ids = (List<Long>) request.get("ids");
        Long userId = request.get("userId") != null ? Long.valueOf(request.get("userId").toString()) : null;
        
        if (ids == null || ids.isEmpty()) {
            throw new RuntimeException("Aucun ID fourni");
        }
        
        int count = 0;
        
        for (Long id : ids) {
            Bug bug = bugService.findById(id);
            if (userId != null) {
                bug.assignTo(userId);
            } else {
                bug.setAssignedTo(null);
            }
            bugRepository.save(bug);
            count++;
        }
        
        Map<String, Object> result = new HashMap<>();
        result.put("count", count);
        result.put("message", count + " bug(s) assigné(s)");
        
        return ResponseEntity.ok(new ApiResponse<>(true, "Assignation groupée terminée", result));
    }
}
