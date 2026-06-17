package com.qa.scenariohub.dto.response;

import com.qa.scenariohub.entity.TestCampaign;
import com.qa.scenariohub.enums.CampaignStatus;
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
public class TestCampaignResponse {
    private Long id;
    private String name;
    private String description;
    private Long projectId;
    private String projectName;
    private Long createdBy;
    private String creatorName;
    private CampaignStatus status;
    private LocalDate startDate;
    private LocalDate endDate;
    private LocalDateTime startedAt;
    private LocalDateTime completedAt;
    private LocalDateTime createdAt;
    private List<Long> testCaseIds;

    public static TestCampaignResponse from(TestCampaign campaign, String projectName, String creatorName) {
        List<Long> testCaseIds = campaign.getTestCases() != null
                ? campaign.getTestCases().stream().map(tc -> tc.getId()).collect(Collectors.toList())
                : List.of();

        return TestCampaignResponse.builder()
                .id(campaign.getId())
                .name(campaign.getName())
                .description(campaign.getDescription())
                .projectId(campaign.getProjectId())
                .projectName(projectName)
                .createdBy(campaign.getCreatedBy())
                .creatorName(creatorName)
                .status(campaign.getStatus())
                .startDate(campaign.getStartDate())
                .endDate(campaign.getEndDate())
                .startedAt(campaign.getStartedAt())
                .completedAt(campaign.getCompletedAt())
                .createdAt(campaign.getCreatedAt())
                .testCaseIds(testCaseIds)
                .build();
    }
}