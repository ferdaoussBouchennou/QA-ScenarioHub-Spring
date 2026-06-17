package com.qa.scenariohub.dto.response;

import com.qa.scenariohub.entity.Module;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ModuleResponse {
    private Long id;
    private String name;
    private Long projectId;
    private LocalDateTime createdAt;

    public static ModuleResponse from(Module module) {
        return ModuleResponse.builder()
                .id(module.getId())
                .name(module.getName())
                .projectId(module.getProjectId())
                .createdAt(module.getCreatedAt())
                .build();
    }
}