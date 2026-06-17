package com.qa.scenariohub.service;

import com.qa.scenariohub.dto.request.BulkTesterAssignmentRequest;
import com.qa.scenariohub.dto.request.TesterAssignmentRequest;
import com.qa.scenariohub.entity.Project;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.enums.Role;
import com.qa.scenariohub.exception.AccessDeniedException;
import com.qa.scenariohub.exception.ResourceNotFoundException;
import com.qa.scenariohub.repository.ProjectRepository;
import com.qa.scenariohub.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class TesterAssignmentService {

    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;
    private final ProjectService projectService;

    @Transactional(readOnly = true)
    public List<User> listTestersForManager(User manager, String search, Long projectId, String assignmentStatus) {
        List<User> testers = userRepository.findByRoleAndIsActiveTrue(Role.TESTEUR_JUNIOR);

        if (search != null && !search.isBlank()) {
            String q = search.toLowerCase();
            testers = testers.stream()
                    .filter(t -> t.getName().toLowerCase().contains(q) || t.getEmail().toLowerCase().contains(q))
                    .collect(Collectors.toList());
        }

        if (projectId != null) {
            Project project = resolveManagerProject(manager, projectId);
            testers = testers.stream()
                    .filter(t -> {
                        boolean assigned = project.getTesters().stream().anyMatch(pt -> pt.getId().equals(t.getId()));
                        if ("assigned".equalsIgnoreCase(assignmentStatus)) {
                            return assigned;
                        }
                        if ("not_assigned".equalsIgnoreCase(assignmentStatus)) {
                            return !assigned;
                        }
                        return true;
                    })
                    .collect(Collectors.toList());
        }

        return testers;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getTesterDetailsForManager(User manager, Long testerId) {
        User tester = userRepository.findById(testerId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", testerId));

        if (!tester.isTesteurJunior() || !Boolean.TRUE.equals(tester.getIsActive())) {
            throw new ResourceNotFoundException("Testeur introuvable ou inactif");
        }

        List<Project> managerProjects = projectRepository.findByCreatedBy(manager.getId());
        List<Project> assignedProjects = managerProjects.stream()
                .filter(p -> p.getTesters().stream().anyMatch(t -> t.getId().equals(testerId)))
                .collect(Collectors.toList());
        List<Project> availableProjects = managerProjects.stream()
                .filter(p -> com.qa.scenariohub.enums.ProjectStatus.active == p.getStatus())
                .filter(p -> assignedProjects.stream().noneMatch(ap -> ap.getId().equals(p.getId())))
                .collect(Collectors.toList());

        Map<String, Object> result = new HashMap<>();
        result.put("tester", tester);
        result.put("assignedProjects", assignedProjects);
        result.put("availableProjects", availableProjects);
        return result;
    }

    public Project assignTester(User manager, TesterAssignmentRequest request) {
        Project project = resolveManagerProject(manager, request.getProjectId());
        User tester = resolveActiveTester(request.getTesterId());

        if (project.getTesters().stream().anyMatch(t -> t.getId().equals(tester.getId()))) {
            throw new IllegalArgumentException("Ce testeur est déjà assigné à ce projet.");
        }

        return projectService.addTester(project.getId(), tester.getId(), manager);
    }

    public Project unassignTester(User manager, TesterAssignmentRequest request) {
        Project project = resolveManagerProject(manager, request.getProjectId());
        resolveActiveTester(request.getTesterId());

        if (project.getTesters().stream().noneMatch(t -> t.getId().equals(request.getTesterId()))) {
            throw new IllegalArgumentException("Ce testeur n'est pas assigné à ce projet.");
        }

        return projectService.removeTester(project.getId(), request.getTesterId());
    }

    public Map<String, Object> bulkAssign(User manager, BulkTesterAssignmentRequest request) {
        Project project = resolveManagerProject(manager, request.getProjectId());
        int assignedCount = 0;
        List<String> errors = new ArrayList<>();

        for (Long testerId : request.getTesterIds()) {
            try {
                User tester = resolveActiveTester(testerId);
                if (project.getTesters().stream().anyMatch(t -> t.getId().equals(tester.getId()))) {
                    errors.add("Le testeur " + tester.getName() + " est déjà assigné.");
                    continue;
                }
                projectService.addTester(project.getId(), testerId, manager);
                assignedCount++;
                project = projectService.findById(project.getId());
            } catch (Exception e) {
                errors.add("Testeur ID " + testerId + " : " + e.getMessage());
            }
        }

        Map<String, Object> result = new HashMap<>();
        result.put("assignedCount", assignedCount);
        result.put("errors", errors);
        result.put("project", project);
        return result;
    }

    public Map<String, Object> bulkUnassign(User manager, BulkTesterAssignmentRequest request) {
        Project project = resolveManagerProject(manager, request.getProjectId());
        int removedCount = 0;

        for (Long testerId : request.getTesterIds()) {
            if (project.getTesters().stream().anyMatch(t -> t.getId().equals(testerId))) {
                projectService.removeTester(project.getId(), testerId);
                removedCount++;
                project = projectService.findById(project.getId());
            }
        }

        Map<String, Object> result = new HashMap<>();
        result.put("removedCount", removedCount);
        result.put("project", project);
        return result;
    }

    private Project resolveManagerProject(User manager, Long projectId) {
        Project project = projectService.findById(projectId);
        if (!manager.isAdmin() && (project.getCreatedBy() == null || !project.getCreatedBy().equals(manager.getId()))) {
            throw new AccessDeniedException("Vous n'avez pas les permissions pour ce projet.");
        }
        return project;
    }

    private User resolveActiveTester(Long testerId) {
        User tester = userRepository.findById(testerId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", testerId));
        if (!tester.isTesteurJunior() || !Boolean.TRUE.equals(tester.getIsActive())) {
            throw new IllegalArgumentException("Testeur non trouvé ou inactif.");
        }
        return tester;
    }
}
