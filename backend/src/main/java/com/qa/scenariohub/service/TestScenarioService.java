package com.qa.scenariohub.service;

import com.qa.scenariohub.dto.request.TestScenarioRequest;
import com.qa.scenariohub.entity.TestScenario;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.enums.ValidationStatus;
import com.qa.scenariohub.exception.ResourceNotFoundException;
import com.qa.scenariohub.repository.TestScenarioRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class TestScenarioService {

    private final TestScenarioRepository testScenarioRepository;

    @Transactional(readOnly = true)
    public TestScenario findById(Long id) {
        return testScenarioRepository.findByIdWithRelations(id)
                .orElseThrow(() -> new ResourceNotFoundException("Scénario de test", "id", id));
    }

    @Transactional(readOnly = true)
    public List<TestScenario> findAll() {
        return testScenarioRepository.findAllWithRelations();
    }

    @Transactional(readOnly = true)
    public List<TestScenario> findByProjectId(Long projectId) {
        return testScenarioRepository.findByProjectId(projectId);
    }

    @Transactional(readOnly = true)
    public List<TestScenario> findByProjectIdAndStatus(Long projectId, ValidationStatus status) {
        return testScenarioRepository.findByProjectIdAndValidationStatus(projectId, status);
    }

    @Transactional(readOnly = true)
    public List<TestScenario> findByModuleId(Long moduleId) {
        return testScenarioRepository.findByModuleId(moduleId);
    }

    public TestScenario createScenario(TestScenarioRequest request, User creator) {
        TestScenario scenario = TestScenario.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .projectId(request.getProjectId())
                .moduleId(request.getModuleId())
                .createdBy(creator.getId())
                .validationStatus(creator.isAdmin() ? ValidationStatus.VALIDATED : ValidationStatus.PENDING)
                .validatedBy(creator.isAdmin() ? creator.getId() : null)
                .validatedAt(creator.isAdmin() ? LocalDateTime.now() : null)
                .build();
        return testScenarioRepository.save(scenario);
    }

    public TestScenario updateScenario(Long id, TestScenarioRequest request) {
        TestScenario scenario = findById(id);
        scenario.setTitle(request.getTitle());
        scenario.setDescription(request.getDescription());
        scenario.setModuleId(request.getModuleId());
        
        if (request.getValidationStatus() != null) {
            scenario.setValidationStatus(request.getValidationStatus());
        }

        return testScenarioRepository.save(scenario);
    }

    public void deleteScenario(Long id) {
        TestScenario scenario = findById(id);
        testScenarioRepository.delete(scenario);
    }

    public TestScenario validateScenario(Long id, User validator) {
        TestScenario scenario = findById(id);
        scenario.setValidationStatus(ValidationStatus.VALIDATED);
        scenario.setValidatedBy(validator.getId());
        scenario.setValidatedAt(LocalDateTime.now());
        scenario.setRejectionReason(null);
        return testScenarioRepository.save(scenario);
    }

    public TestScenario rejectScenario(Long id, User validator, String reason) {
        TestScenario scenario = findById(id);
        scenario.setValidationStatus(ValidationStatus.REJECTED);
        scenario.setValidatedBy(validator.getId());
        scenario.setValidatedAt(LocalDateTime.now());
        scenario.setRejectionReason(reason);
        return testScenarioRepository.save(scenario);
    }

    public int bulkAction(String action, List<Long> scenarioIds, User actor, String rejectionReason) {
        int count = 0;
        for (Long id : scenarioIds) {
            TestScenario scenario = findById(id);
            switch (action) {
                case "validate" -> {
                    if (scenario.getValidationStatus() != ValidationStatus.VALIDATED) {
                        validateScenario(id, actor);
                        count++;
                    }
                }
                case "reject" -> {
                    if (rejectionReason == null || rejectionReason.isBlank()) {
                        throw new IllegalArgumentException("La raison du rejet est obligatoire.");
                    }
                    if (scenario.getValidationStatus() != ValidationStatus.REJECTED) {
                        rejectScenario(id, actor, rejectionReason);
                        count++;
                    }
                }
                case "delete" -> {
                    deleteScenario(id);
                    count++;
                }
                default -> throw new IllegalArgumentException("Action non supportée : " + action);
            }
        }
        return count;
    }
}
