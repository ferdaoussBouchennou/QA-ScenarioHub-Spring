package com.qa.scenariohub.dto.response;

import com.qa.scenariohub.entity.Project;
import com.qa.scenariohub.entity.ProjectUser;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.enums.ProjectStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProjectResponse {

    private Long id;
    private String name;
    private String description;
    private Long createdBy;
    private String creatorName;
    private String creatorEmail;
    private ProjectStatus status;
    private String version;
    private LocalDate startDate;
    private LocalDate endDate;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private List<TesterSummary> testers;
    private TesterSummary manager;
    private Integer scenariosCount;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TesterSummary {
        private Long id;
        private String name;
        private String email;
    }

    public static ProjectResponse from(Project project) {
        TesterSummary manager = null;
        List<TesterSummary> testers = List.of();
        if (project.getProjectUsers() != null && !project.getProjectUsers().isEmpty()) {
            // Find manager
            manager = project.getProjectUsers().stream()
                    .filter(pu -> "manager".equals(pu.getRole()))
                    .findFirst()
                    .map(pu -> TesterSummary.builder()
                            .id(pu.getUser().getId())
                            .name(pu.getUser().getName())
                            .email(pu.getUser().getEmail())
                            .build())
                    .orElse(null);

            // Find testers
            testers = project.getProjectUsers().stream()
                    .filter(pu -> "testeur_junior".equals(pu.getRole()))
                    .map(pu -> TesterSummary.builder()
                            .id(pu.getUser().getId())
                            .name(pu.getUser().getName())
                            .email(pu.getUser().getEmail())
                            .build())
                    .collect(Collectors.toList());
        }
        
        // If no manager found in projectUsers, use created_by (Laravel style)
        if (manager == null && project.getCreator() != null) {
            manager = TesterSummary.builder()
                    .id(project.getCreator().getId())
                    .name(project.getCreator().getName())
                    .email(project.getCreator().getEmail())
                    .build();
        }
        
        return ProjectResponse.builder()
                .id(project.getId())
                .name(project.getName())
                .description(project.getDescription())
                .createdBy(project.getCreatedBy())
                .creatorName(project.getCreator() != null ? project.getCreator().getName() : null)
                .creatorEmail(project.getCreator() != null ? project.getCreator().getEmail() : null)
                .status(project.getStatus())
                .version(project.getVersion())
                .startDate(project.getStartDate())
                .endDate(project.getEndDate())
                .createdAt(project.getCreatedAt())
                .updatedAt(project.getUpdatedAt())
                .testers(testers)
                .manager(manager)
                .scenariosCount(project.getTestScenarios() != null ? project.getTestScenarios().size() : 0)
                .build();
    }
}
