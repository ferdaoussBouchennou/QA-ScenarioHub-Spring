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

    @Query("SELECT DISTINCT ts FROM TestScenario ts LEFT JOIN FETCH ts.project LEFT JOIN FETCH ts.module LEFT JOIN FETCH ts.testCases LEFT JOIN FETCH ts.creator LEFT JOIN FETCH ts.validator")
    List<TestScenario> findAllWithRelations();

    @Query("SELECT DISTINCT ts FROM TestScenario ts LEFT JOIN FETCH ts.project LEFT JOIN FETCH ts.module LEFT JOIN FETCH ts.testCases LEFT JOIN FETCH ts.creator LEFT JOIN FETCH ts.validator WHERE ts.projectId = :projectId")
    List<TestScenario> findByProjectId(@Param("projectId") Long projectId);

    @Query("SELECT DISTINCT ts FROM TestScenario ts LEFT JOIN FETCH ts.project LEFT JOIN FETCH ts.module LEFT JOIN FETCH ts.testCases LEFT JOIN FETCH ts.creator LEFT JOIN FETCH ts.validator WHERE ts.projectId = :projectId AND ts.validationStatus = :status")
    List<TestScenario> findByProjectIdAndValidationStatus(@Param("projectId") Long projectId, @Param("status") ValidationStatus status);

    @Query("SELECT DISTINCT ts FROM TestScenario ts LEFT JOIN FETCH ts.project LEFT JOIN FETCH ts.module LEFT JOIN FETCH ts.testCases LEFT JOIN FETCH ts.creator LEFT JOIN FETCH ts.validator WHERE ts.createdBy = :userId")
    List<TestScenario> findByCreatedBy(@Param("userId") Long userId);

    @Query("SELECT DISTINCT ts FROM TestScenario ts LEFT JOIN FETCH ts.project LEFT JOIN FETCH ts.module LEFT JOIN FETCH ts.testCases LEFT JOIN FETCH ts.creator LEFT JOIN FETCH ts.validator WHERE ts.validationStatus = :status")
    List<TestScenario> findByValidationStatus(@Param("status") ValidationStatus status);

    @Query("SELECT DISTINCT ts FROM TestScenario ts LEFT JOIN FETCH ts.project LEFT JOIN FETCH ts.module LEFT JOIN FETCH ts.testCases LEFT JOIN FETCH ts.creator LEFT JOIN FETCH ts.validator WHERE ts.moduleId = :moduleId")
    List<TestScenario> findByModuleId(@Param("moduleId") Long moduleId);

    @Query("SELECT DISTINCT ts FROM TestScenario ts LEFT JOIN FETCH ts.project LEFT JOIN FETCH ts.module LEFT JOIN FETCH ts.testCases LEFT JOIN FETCH ts.creator LEFT JOIN FETCH ts.validator WHERE ts.validationStatus IN ('PENDING', 'REJECTED')")
    List<TestScenario> findNeedingAttention();

    long countByProjectId(Long projectId);

    long countByProjectIdAndValidationStatus(Long projectId, ValidationStatus status);

    @Query("SELECT COUNT(ts) FROM TestScenario ts WHERE ts.createdBy = :userId")
    long countByCreatedBy(@Param("userId") Long userId);

    @Query("SELECT DISTINCT ts FROM TestScenario ts LEFT JOIN FETCH ts.project LEFT JOIN FETCH ts.module LEFT JOIN FETCH ts.testCases LEFT JOIN FETCH ts.creator LEFT JOIN FETCH ts.validator WHERE ts.id = :id")
    java.util.Optional<TestScenario> findByIdWithRelations(@Param("id") Long id);
}
