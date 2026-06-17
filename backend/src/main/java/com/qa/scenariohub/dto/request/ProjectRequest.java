package com.qa.scenariohub.dto.request;

import com.qa.scenariohub.enums.ProjectStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDate;
import java.util.Set;

@Data
public class ProjectRequest {

    @NotBlank(message = "Le nom du projet est obligatoire")
    @Size(min = 2, max = 100, message = "Le nom doit contenir entre 2 et 100 caractères")
    private String name;

    private String description;

    private ProjectStatus status = ProjectStatus.active;

    private String version;

    private LocalDate startDate;

    private LocalDate endDate;

    private Set<Long> testerIds;
    
    private Long managerId; // For admin to assign a manager
}
