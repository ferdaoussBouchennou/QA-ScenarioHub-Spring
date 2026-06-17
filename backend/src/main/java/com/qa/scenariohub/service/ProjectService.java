package com.qa.scenariohub.service;

import com.qa.scenariohub.dto.request.ProjectRequest;
import com.qa.scenariohub.dto.response.ProjectResponse;
import com.qa.scenariohub.entity.Project;
import com.qa.scenariohub.enums.ProjectStatus;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.exception.ResourceNotFoundException;
import com.qa.scenariohub.repository.ProjectRepository;
import com.qa.scenariohub.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;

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

    public Project createProject(ProjectRequest request, User creator) {
        Project project = Project.builder()
                .name(request.getName())
                .description(request.getDescription())
                .createdBy(creator.getId())
                .status(request.getStatus() != null ? request.getStatus() : ProjectStatus.active)
                .version(request.getVersion())
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .build();

        if (request.getTesterIds() != null && !request.getTesterIds().isEmpty()) {
            List<User> testers = userRepository.findAllById(request.getTesterIds());
            project.setTesters(new HashSet<>(testers));
        }

        return projectRepository.save(project);
    }

    public Project updateProject(Long id, ProjectRequest request) {
        Project project = findById(id);
        project.setName(request.getName());
        project.setDescription(request.getDescription());
        if (request.getStatus() != null) {
            project.setStatus(request.getStatus());
        }
        project.setVersion(request.getVersion());
        project.setStartDate(request.getStartDate());
        project.setEndDate(request.getEndDate());

        if (request.getTesterIds() != null) {
            List<User> testers = userRepository.findAllById(request.getTesterIds());
            project.setTesters(new HashSet<>(testers));
        }

        return projectRepository.save(project);
    }

    public void deleteProject(Long id) {
        Project project = findById(id);
        projectRepository.delete(project);
    }

    public Project addTester(Long projectId, Long testerId) {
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

        project.getTesters().add(tester);
        return projectRepository.save(project);
    }

    public Project removeTester(Long projectId, Long testerId) {
        Project project = findById(projectId);
        User tester = userRepository.findById(testerId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", testerId));

        project.getTesters().remove(tester);
        return projectRepository.save(project);
    }
}
