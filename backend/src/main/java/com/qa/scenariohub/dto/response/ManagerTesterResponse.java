package com.qa.scenariohub.dto.response;

import com.qa.scenariohub.entity.Project;
import com.qa.scenariohub.entity.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ManagerTesterResponse {

    private UserResponse tester;
    private List<ProjectSummary> assignedProjects;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProjectSummary {
        private Long id;
        private String name;
    }

    public static ManagerTesterResponse from(User user, List<Project> managerProjects) {
        List<ProjectSummary> assigned = managerProjects.stream()
                .filter(p -> p.getTesters().stream().anyMatch(t -> t.getId().equals(user.getId())))
                .map(p -> ProjectSummary.builder().id(p.getId()).name(p.getName()).build())
                .toList();

        return ManagerTesterResponse.builder()
                .tester(UserResponse.from(user))
                .assignedProjects(assigned)
                .build();
    }
}
