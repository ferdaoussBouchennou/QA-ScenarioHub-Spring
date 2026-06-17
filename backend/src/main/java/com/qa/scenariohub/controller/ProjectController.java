package com.qa.scenariohub.controller;

import com.qa.scenariohub.dto.request.ProjectRequest;
import com.qa.scenariohub.dto.response.ApiResponse;
import com.qa.scenariohub.dto.response.ProjectResponse;
import com.qa.scenariohub.entity.Project;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.exception.AccessDeniedException;
import com.qa.scenariohub.security.UserPrincipal;
import com.qa.scenariohub.service.ProjectService;
import com.qa.scenariohub.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/projects")
@RequiredArgsConstructor
public class ProjectController {

    private final ProjectService projectService;
    private final UserService userService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<ProjectResponse>>> getAccessibleProjects(@AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        List<ProjectResponse> projects = projectService.findAccessibleProjectResponses(user);
        return ResponseEntity.ok(new ApiResponse<>(true, "Projets récupérés !", projects));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ProjectResponse>> getProjectById(@PathVariable Long id, @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        Project project = projectService.findByIdWithTesters(id);

        if (!user.isAdmin() && !project.getCreatedBy().equals(user.getId())
                && project.getTesters().stream().noneMatch(t -> t.getId().equals(user.getId()))) {
            throw new AccessDeniedException("Vous n'avez pas accès à ce projet.");
        }

        return ResponseEntity.ok(new ApiResponse<>(true, "Projet trouvé !", projectService.findProjectResponseById(id)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<ProjectResponse>> createProject(
            @Valid @RequestBody ProjectRequest request, 
            @AuthenticationPrincipal UserPrincipal principal) {
        User creator = userService.findById(principal.getId());
        Project project = projectService.createProject(request, creator);
        return ResponseEntity.ok(new ApiResponse<>(true, "Projet créé avec succès !", ProjectResponse.from(project)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<ProjectResponse>> updateProject(
            @PathVariable Long id, 
            @Valid @RequestBody ProjectRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        Project project = projectService.findById(id);

        if (!user.isAdmin() && !project.getCreatedBy().equals(user.getId())) {
            throw new AccessDeniedException("Vous n'êtes pas autorisé à modifier ce projet.");
        }

        Project updatedProject = projectService.updateProject(id, request, user);
        return ResponseEntity.ok(new ApiResponse<>(true, "Projet mis à jour !", ProjectResponse.from(updatedProject)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<Void>> deleteProject(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        Project project = projectService.findById(id);

        if (!user.isAdmin() && !project.getCreatedBy().equals(user.getId())) {
            throw new AccessDeniedException("Vous n'êtes pas autorisé à supprimer ce projet.");
        }

        projectService.deleteProject(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Projet supprimé !"));
    }

    @PostMapping("/{id}/testers")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<ProjectResponse>> addTester(
            @PathVariable Long id, 
            @RequestParam Long testerId,
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        Project project = projectService.findById(id);

        if (!user.isAdmin() && !project.getCreatedBy().equals(user.getId())) {
            throw new AccessDeniedException("Vous n'êtes pas autorisé à gérer les membres de ce projet.");
        }

        Project updatedProject = projectService.addTester(id, testerId, user);
        return ResponseEntity.ok(new ApiResponse<>(true, "Testeur ajouté au projet !", ProjectResponse.from(updatedProject)));
    }

    @DeleteMapping("/{id}/testers/{testerId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<ProjectResponse>> removeTester(
            @PathVariable Long id, 
            @PathVariable Long testerId,
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        Project project = projectService.findById(id);

        if (!user.isAdmin() && !project.getCreatedBy().equals(user.getId())) {
            throw new AccessDeniedException("Vous n'êtes pas autorisé à gérer les membres de ce projet.");
        }

        Project updatedProject = projectService.removeTester(id, testerId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Testeur retiré du projet !", ProjectResponse.from(updatedProject)));
    }
}
