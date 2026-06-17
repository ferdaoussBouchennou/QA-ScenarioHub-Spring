package com.qa.scenariohub.controller;

import com.qa.scenariohub.dto.request.BulkTesterAssignmentRequest;
import com.qa.scenariohub.dto.request.TesterAssignmentRequest;
import com.qa.scenariohub.dto.response.ApiResponse;
import com.qa.scenariohub.dto.response.ProjectResponse;
import com.qa.scenariohub.dto.response.UserResponse;
import com.qa.scenariohub.entity.Project;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.security.UserPrincipal;
import com.qa.scenariohub.service.TesterAssignmentService;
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
@RequestMapping("/api/manager/testers")
@PreAuthorize("hasRole('MANAGER')")
@RequiredArgsConstructor
public class ManagerTesterController {

    private final TesterAssignmentService testerAssignmentService;
    private final UserService userService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<UserResponse>>> listTesters(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Long projectId,
            @RequestParam(required = false) String assignmentStatus) {
        User manager = userService.findById(principal.getId());
        List<UserResponse> testers = testerAssignmentService
                .listTestersForManager(manager, search, projectId, assignmentStatus)
                .stream()
                .map(UserResponse::from)
                .toList();
        return ResponseEntity.ok(new ApiResponse<>(true, "Testeurs récupérés", testers));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getTester(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        User manager = userService.findById(principal.getId());
        Map<String, Object> details = testerAssignmentService.getTesterDetailsForManager(manager, id);

        @SuppressWarnings("unchecked")
        List<Project> assigned = (List<Project>) details.get("assignedProjects");
        @SuppressWarnings("unchecked")
        List<Project> available = (List<Project>) details.get("availableProjects");

        Map<String, Object> response = new HashMap<>();
        response.put("tester", UserResponse.from((User) details.get("tester")));
        response.put("assignedProjects", assigned.stream().map(this::projectSummary).toList());
        response.put("availableProjects", available.stream().map(this::projectSummary).toList());

        return ResponseEntity.ok(new ApiResponse<>(true, "Détails du testeur", response));
    }

    @PostMapping("/assign")
    public ResponseEntity<ApiResponse<ProjectResponse>> assignTester(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody TesterAssignmentRequest request) {
        User manager = userService.findById(principal.getId());
        Project project = testerAssignmentService.assignTester(manager, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Testeur assigné au projet", ProjectResponse.from(project)));
    }

    @PostMapping("/unassign")
    public ResponseEntity<ApiResponse<ProjectResponse>> unassignTester(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody TesterAssignmentRequest request) {
        User manager = userService.findById(principal.getId());
        Project project = testerAssignmentService.unassignTester(manager, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Testeur retiré du projet", ProjectResponse.from(project)));
    }

    @PostMapping("/bulk-assign")
    public ResponseEntity<ApiResponse<Map<String, Object>>> bulkAssign(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody BulkTesterAssignmentRequest request) {
        User manager = userService.findById(principal.getId());
        Map<String, Object> result = testerAssignmentService.bulkAssign(manager, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Assignation groupée terminée", result));
    }

    @PostMapping("/bulk-unassign")
    public ResponseEntity<ApiResponse<Map<String, Object>>> bulkUnassign(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody BulkTesterAssignmentRequest request) {
        User manager = userService.findById(principal.getId());
        Map<String, Object> result = testerAssignmentService.bulkUnassign(manager, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Retrait groupé terminé", result));
    }

    private Map<String, Object> projectSummary(Project project) {
        Map<String, Object> summary = new HashMap<>();
        summary.put("id", project.getId());
        summary.put("name", project.getName());
        summary.put("status", project.getStatus());
        return summary;
    }
}
