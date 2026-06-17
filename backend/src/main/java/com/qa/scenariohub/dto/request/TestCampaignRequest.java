package com.qa.scenariohub.dto.request;

import com.qa.scenariohub.enums.CampaignStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;
import java.util.Map;
import java.util.Set;

@Data
public class TestCampaignRequest {

    @NotBlank(message = "Le nom de la campagne est obligatoire")
    @Size(min = 2, max = 100, message = "Le nom doit contenir entre 2 et 100 caractères")
    private String name;

    private String description;

    @NotNull(message = "L'ID du projet est obligatoire")
    private Long projectId;

    private CampaignStatus status;

    private LocalDate startDate;

    private LocalDate endDate;

    private Set<Long> testCaseIds;

    private Set<Long> testerIds;

    private Map<Long, Set<Long>> testCaseAssignments;
}
