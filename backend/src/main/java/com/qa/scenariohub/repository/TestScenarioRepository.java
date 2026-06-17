package com.qa.scenariohub.repository;

import com.qa.scenariohub.entity.TestScenario;
import com.qa.scenariohub.enums.ValidationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TestScenarioRepository extends JpaRepository<TestScenario, Long> {

    List<TestScenario> findByProjectId(Long projectId);

    List<TestScenario> findByProjectIdAndValidationStatus(Long projectId, ValidationStatus status);

    List<TestScenario> findByCreatedBy(Long userId);

    List<TestScenario> findByValidationStatus(ValidationStatus status);

    List<TestScenario> findByModuleId(Long moduleId);

    @Query("SELECT ts FROM TestScenario ts WHERE ts.validationStatus IN ('PENDING', 'REJECTED')")
    List<TestScenario> findNeedingAttention();

    long countByProjectId(Long projectId);

    long countByProjectIdAndValidationStatus(Long projectId, ValidationStatus status);

    @Query("SELECT COUNT(ts) FROM TestScenario ts WHERE ts.createdBy = :userId")
    long countByCreatedBy(@Param("userId") Long userId);
}
