package com.qa.scenariohub.service;

import com.qa.scenariohub.dto.request.ProjectRequest;
import com.qa.scenariohub.dto.response.ProjectResponse;
import com.qa.scenariohub.entity.Project;
import com.qa.scenariohub.entity.ProjectUser;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.enums.ProjectStatus;
import com.qa.scenariohub.exception.ResourceNotFoundException;
import com.qa.scenariohub.repository.ProjectRepository;
import com.qa.scenariohub.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;

    // #region debug-point helpers
    private void debugReport(String runId, String hypothesisId, String location, String msg, String dataJson) {
        try {
            String debugServerUrl = "http://127.0.0.1:7777/event";
            String sessionId = "project-user-duplicate";
            Path envPath = Path.of(".dbg", "project-user-duplicate.env");
            if (Files.exists(envPath)) {
                for (String line : Files.readAllLines(envPath, StandardCharsets.UTF_8)) {
                    if (line.startsWith("DEBUG_SERVER_URL=")) {
                        debugServerUrl = line.substring("DEBUG_SERVER_URL=".length()).trim();
                    } else if (line.startsWith("DEBUG_SESSION_ID=")) {
                        sessionId = line.substring("DEBUG_SESSION_ID=".length()).trim();
                    }
                }
            }

            HttpURLConnection connection = (HttpURLConnection) URI.create(debugServerUrl).toURL().openConnection();
            connection.setRequestMethod("POST");
            connection.setDoOutput(true);
            connection.setRequestProperty("Content-Type", "application/json");
            String payload = "{"
                    + "\"sessionId\":\"" + jsonEscape(sessionId) + "\","
                    + "\"runId\":\"" + jsonEscape(runId) + "\","
                    + "\"hypothesisId\":\"" + jsonEscape(hypothesisId) + "\","
                    + "\"location\":\"" + jsonEscape(location) + "\","
                    + "\"msg\":\"" + jsonEscape(msg) + "\","
                    + "\"data\":" + dataJson + ","
                    + "\"ts\":" + System.currentTimeMillis()
                    + "}";
            try (OutputStream os = connection.getOutputStream()) {
                os.write(payload.getBytes(StandardCharsets.UTF_8));
            }
            connection.getResponseCode();
            connection.disconnect();
        } catch (Exception ignored) {
        }
    }

    private String debugProjectUsers(Project project) {
        return project.getProjectUsers().stream()
                .map(pu -> "{"
                        + "\"id\":" + (pu.getId() == null ? "null" : pu.getId()) + ","
                        + "\"userId\":" + (pu.getUserId() == null ? "null" : pu.getUserId()) + ","
                        + "\"role\":\"" + jsonEscape(String.valueOf(pu.getRole())) + "\""
                        + "}")
                .collect(Collectors.joining(",", "[", "]"));
    }

    private String debugIds(Set<Long> ids) {
        if (ids == null) {
            return "null";
        }
        return ids.stream()
                .map(String::valueOf)
                .collect(Collectors.joining(",", "[", "]"));
    }

    private String jsonEscape(String value) {
        if (value == null) {
            return "";
        }
        return value
                .replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\r", "\\r")
                .replace("\n", "\\n");
    }
    // #endregion

    @Transactional(readOnly = true)
    public Project findById(Long id) {
        return projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Projet", "id", id));
    }

    @Transactional(readOnly = true)
    public List<Project> findAll() {
        return projectRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<Project> findAccessibleProjects(User user) {
        if (user.isAdmin()) {
            return projectRepository.findAllWithTesters();
        }
        return projectRepository.findAccessibleByUserWithTesters(user.getId());
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> findAccessibleProjectResponses(User user) {
        return findAccessibleProjects(user).stream()
                .map(ProjectResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public ProjectResponse findProjectResponseById(Long id) {
        return ProjectResponse.from(findByIdWithTesters(id));
    }

    @Transactional(readOnly = true)
    public Project findByIdWithTesters(Long id) {
        return projectRepository.findByIdWithTesters(id)
                .orElseThrow(() -> new ResourceNotFoundException("Projet", "id", id));
    }

    public Project createProject(ProjectRequest request, User currentUser) {
        // Determine manager (created_by)
        Long managerId;
        if (currentUser.isAdmin() && request.getManagerId() != null) {
            managerId = request.getManagerId();
        } else {
            managerId = currentUser.getId();
        }
        User manager = userRepository.findById(managerId)
                .orElseThrow(() -> new ResourceNotFoundException("Manager", "id", managerId));

        Project project = Project.builder()
                .name(request.getName())
                .description(request.getDescription())
                .createdBy(managerId)
                .status(request.getStatus() != null ? request.getStatus() : ProjectStatus.active)
                .version(request.getVersion())
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .build();

        Project savedProject = projectRepository.save(project);

        // Add manager to project_user
        ProjectUser managerPu = ProjectUser.builder()
                .projectId(savedProject.getId())
                .project(savedProject)
                .userId(manager.getId())
                .user(manager)
                .role("manager")
                .invitedBy(currentUser.getId())
                .joinedAt(LocalDateTime.now())
                .build();
        savedProject.getProjectUsers().add(managerPu);

        // Add testers to project_user
        if (request.getTesterIds() != null && !request.getTesterIds().isEmpty()) {
            List<User> testers = userRepository.findAllById(request.getTesterIds());
            for (User tester : testers) {
                // Check if tester already exists (maybe manager is also a tester?)
                boolean alreadyExists = savedProject.getProjectUsers().stream()
                        .anyMatch(pu -> pu.getUserId().equals(tester.getId()));
                if (!alreadyExists) {
                    ProjectUser pu = ProjectUser.builder()
                            .projectId(savedProject.getId())
                            .project(savedProject)
                            .userId(tester.getId())
                            .user(tester)
                            .role("testeur_junior")
                            .invitedBy(currentUser.getId())
                            .joinedAt(LocalDateTime.now())
                            .build();
                    savedProject.getProjectUsers().add(pu);
                }
            }
        }

        return projectRepository.save(savedProject);
    }

    public Project updateProject(Long id, ProjectRequest request, User currentUser) {
        Project project = findByIdWithTesters(id);
        // #region debug-point A:update-entry
        debugReport(
                "pre-fix",
                "A",
                "ProjectService.updateProject:entry",
                "[DEBUG] Enter updateProject",
                "{"
                        + "\"projectId\":" + id + ","
                        + "\"currentUserId\":" + currentUser.getId() + ","
                        + "\"managerId\":" + (request.getManagerId() == null ? "null" : request.getManagerId()) + ","
                        + "\"testerIds\":" + debugIds(request.getTesterIds()) + ","
                        + "\"existingProjectUsers\":" + debugProjectUsers(project)
                        + "}"
        );
        // #endregion
        project.setName(request.getName());
        project.setDescription(request.getDescription());
        if (request.getStatus() != null) {
            project.setStatus(request.getStatus());
        }
        project.setVersion(request.getVersion());
        project.setStartDate(request.getStartDate());
        project.setEndDate(request.getEndDate());

        // Only admin can change manager
        if (currentUser.isAdmin() && request.getManagerId() != null) {
            // #region debug-point B:manager-branch-before
            debugReport(
                    "pre-fix",
                    "B",
                    "ProjectService.updateProject:manager-before",
                    "[DEBUG] Before manager update branch",
                    "{"
                            + "\"projectId\":" + project.getId() + ","
                            + "\"requestedManagerId\":" + request.getManagerId() + ","
                            + "\"projectUsers\":" + debugProjectUsers(project)
                            + "}"
            );
            // #endregion
            project.setCreatedBy(request.getManagerId());
            User manager = userRepository.findById(request.getManagerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Manager", "id", request.getManagerId()));
            // Remove old manager
            project.getProjectUsers().removeIf(pu -> "manager".equals(pu.getRole()));
            // Add new manager (check if already exists as tester)
            boolean alreadyExists = project.getProjectUsers().stream()
                    .anyMatch(pu -> pu.getUserId().equals(manager.getId()));
            if (alreadyExists) {
                // If already exists as tester, update role to manager
                project.getProjectUsers().stream()
                        .filter(pu -> pu.getUserId().equals(manager.getId()))
                        .findFirst()
                        .ifPresent(pu -> pu.setRole("manager"));
            } else {
                // Add new manager
                ProjectUser managerPu = ProjectUser.builder()
                        .projectId(project.getId())
                        .project(project)
                        .userId(manager.getId())
                        .user(manager)
                        .role("manager")
                        .invitedBy(currentUser.getId())
                        .joinedAt(LocalDateTime.now())
                        .build();
                project.getProjectUsers().add(managerPu);
            }
            // #region debug-point C:manager-branch-after
            debugReport(
                    "pre-fix",
                    "C",
                    "ProjectService.updateProject:manager-after",
                    "[DEBUG] After manager update branch",
                    "{"
                            + "\"projectId\":" + project.getId() + ","
                            + "\"requestedManagerId\":" + request.getManagerId() + ","
                            + "\"projectUsers\":" + debugProjectUsers(project)
                            + "}"
            );
            // #endregion
        }

        // Update testers by diff to avoid delete+reinsert of identical project_user rows
        if (request.getTesterIds() != null) {
            // #region debug-point D:testers-before
            debugReport(
                    "pre-fix",
                    "D",
                    "ProjectService.updateProject:testers-before",
                    "[DEBUG] Before tester rebuild",
                    "{"
                            + "\"projectId\":" + project.getId() + ","
                            + "\"testerIds\":" + debugIds(request.getTesterIds()) + ","
                            + "\"projectUsers\":" + debugProjectUsers(project)
                            + "}"
            );
            // #endregion
            Set<Long> requestedTesterIds = request.getTesterIds();
            project.getProjectUsers().removeIf(pu ->
                    "testeur_junior".equals(pu.getRole()) && !requestedTesterIds.contains(pu.getUserId()));

            List<User> testers = userRepository.findAllById(requestedTesterIds);
            for (User tester : testers) {
                ProjectUser existingMembership = project.getProjectUsers().stream()
                        .filter(pu -> pu.getUserId().equals(tester.getId()))
                        .findFirst()
                        .orElse(null);

                if (existingMembership == null) {
                    ProjectUser pu = ProjectUser.builder()
                            .projectId(project.getId())
                            .project(project)
                            .userId(tester.getId())
                            .user(tester)
                            .role("testeur_junior")
                            .invitedBy(currentUser.getId())
                            .joinedAt(LocalDateTime.now())
                            .build();
                    project.getProjectUsers().add(pu);
                } else if (!"manager".equals(existingMembership.getRole())) {
                    existingMembership.setRole("testeur_junior");
                }
            }
            // #region debug-point E:testers-after
            debugReport(
                    "pre-fix",
                    "E",
                    "ProjectService.updateProject:testers-after",
                    "[DEBUG] After tester rebuild",
                    "{"
                            + "\"projectId\":" + project.getId() + ","
                            + "\"testerIds\":" + debugIds(request.getTesterIds()) + ","
                            + "\"projectUsers\":" + debugProjectUsers(project)
                            + "}"
            );
            // #endregion
        }

        // #region debug-point E:before-save
        debugReport(
                "pre-fix",
                "E",
                "ProjectService.updateProject:before-save",
                "[DEBUG] Before save(project)",
                "{"
                        + "\"projectId\":" + project.getId() + ","
                        + "\"createdBy\":" + (project.getCreatedBy() == null ? "null" : project.getCreatedBy()) + ","
                        + "\"projectUsers\":" + debugProjectUsers(project)
                        + "}"
        );
        // #endregion
        return projectRepository.save(project);
    }

    public void deleteProject(Long id) {
        Project project = findById(id);
        projectRepository.delete(project);
    }

    public Project addTester(Long projectId, Long testerId, User currentUser) {
        Project project = findById(projectId);
        User tester = userRepository.findById(testerId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", testerId));

        if (!tester.isTesteurJunior()) {
            throw new IllegalArgumentException("Seuls les testeurs juniors peuvent être assignés à un projet.");
        }
        if (!Boolean.TRUE.equals(tester.getIsActive())) {
            throw new IllegalArgumentException("Ce testeur est inactif.");
        }
        if (project.getTesters().stream().anyMatch(t -> t.getId().equals(testerId))) {
            throw new IllegalArgumentException("Ce testeur est déjà assigné à ce projet.");
        }

        // Check if tester already exists (maybe they are the manager)
        boolean alreadyExists = project.getProjectUsers().stream()
                .anyMatch(pu -> pu.getUserId().equals(testerId));
        if (!alreadyExists) {
            ProjectUser pu = ProjectUser.builder()
                    .projectId(project.getId())
                    .project(project)
                    .userId(tester.getId())
                    .user(tester)
                    .role("testeur_junior")
                    .invitedBy(currentUser.getId())
                    .joinedAt(LocalDateTime.now())
                    .build();
            project.getProjectUsers().add(pu);
        }

        return projectRepository.save(project);
    }

    public Project removeTester(Long projectId, Long testerId) {
        Project project = findById(projectId);
        User tester = userRepository.findById(testerId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", testerId));

        project.getProjectUsers().removeIf(pu -> "testeur_junior".equals(pu.getRole()) && pu.getUserId().equals(testerId));
        return projectRepository.save(project);
    }
}
