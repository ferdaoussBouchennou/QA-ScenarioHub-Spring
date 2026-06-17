package com.qa.scenariohub.dto.request;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

@Data
public class BulkTesterAssignmentRequest {

    @NotNull(message = "L'identifiant du projet est obligatoire")
    private Long projectId;

    @NotEmpty(message = "Au moins un testeur est requis")
    private List<Long> testerIds;
}
