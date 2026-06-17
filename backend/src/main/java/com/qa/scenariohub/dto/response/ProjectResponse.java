package com.qa.scenariohub.dto.response;

import com.qa.scenariohub.entity.Project;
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
                .testers(summarizeTesters(project.getTesters()))
                .scenariosCount(project.getTestScenarios() != null ? project.getTestScenarios().size() : 0)
                .build();
    }

    private static List<TesterSummary> summarizeTesters(Set<User> testers) {
        if (testers == null || testers.isEmpty()) {
            return List.of();
        }
        return testers.stream()
                .map(t -> TesterSummary.builder()
                        .id(t.getId())
                        .name(t.getName())
                        .email(t.getEmail())
                        .build())
                .collect(Collectors.toList());
    }
}
