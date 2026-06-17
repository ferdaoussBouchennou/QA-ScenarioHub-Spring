package com.qa.scenariohub.service;

import com.qa.scenariohub.dto.request.ModuleRequest;
import com.qa.scenariohub.entity.Module;
import com.qa.scenariohub.exception.ResourceNotFoundException;
import com.qa.scenariohub.repository.ModuleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class ModuleService {

    private final ModuleRepository moduleRepository;

    @Transactional(readOnly = true)
    public Module findById(Long id) {
        return moduleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Module", "id", id));
    }

    @Transactional(readOnly = true)
    public List<Module> findByProjectId(Long projectId) {
        return moduleRepository.findByProjectIdOrderByNameAsc(projectId);
    }

    public Module createModule(ModuleRequest request) {
        Module module = Module.builder()
                .name(request.getName())
                .projectId(request.getProjectId())
                .build();
        return moduleRepository.save(module);
    }

    public Module updateModule(Long id, ModuleRequest request) {
        Module module = findById(id);
        module.setName(request.getName());
        module.setProjectId(request.getProjectId());
        return moduleRepository.save(module);
    }

    public void deleteModule(Long id) {
        Module module = findById(id);
        moduleRepository.delete(module);
    }
}
