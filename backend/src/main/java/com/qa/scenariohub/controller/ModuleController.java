package com.qa.scenariohub.controller;

import com.qa.scenariohub.dto.request.ModuleRequest;
import com.qa.scenariohub.dto.response.ApiResponse;
import com.qa.scenariohub.dto.response.ModuleResponse;
import com.qa.scenariohub.entity.Module;
import com.qa.scenariohub.service.ModuleService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/modules")
@RequiredArgsConstructor
public class ModuleController {

    private final ModuleService moduleService;

    @GetMapping("/project/{projectId}")
    public ResponseEntity<ApiResponse<List<ModuleResponse>>> getModulesByProject(@PathVariable Long projectId) {
        List<Module> modules = moduleService.findByProjectId(projectId);
        List<ModuleResponse> responses = modules.stream().map(ModuleResponse::from).collect(Collectors.toList());
        return ResponseEntity.ok(new ApiResponse<>(true, "Modules du projet récupérés !", responses));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ModuleResponse>> getModuleById(@PathVariable Long id) {
        Module module = moduleService.findById(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Module trouvé !", ModuleResponse.from(module)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<ModuleResponse>> createModule(@Valid @RequestBody ModuleRequest request) {
        Module module = moduleService.createModule(request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Module créé avec succès !", ModuleResponse.from(module)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<ModuleResponse>> updateModule(@PathVariable Long id, @Valid @RequestBody ModuleRequest request) {
        Module module = moduleService.updateModule(id, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Module mis à jour !", ModuleResponse.from(module)));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<ApiResponse<Void>> deleteModule(@PathVariable Long id) {
        moduleService.deleteModule(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Module supprimé avec succès !"));
    }
}
