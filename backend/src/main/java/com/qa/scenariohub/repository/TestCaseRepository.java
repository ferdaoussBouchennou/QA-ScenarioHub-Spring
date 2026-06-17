package com.qa.scenariohub.repository;

import com.qa.scenariohub.entity.TestCase;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TestCaseRepository extends JpaRepository<TestCase, Long> {

    List<TestCase> findByTestScenarioId(Long scenarioId);

    @Query("SELECT tc FROM TestCase tc WHERE tc.scenario.projectId = :projectId")
    List<TestCase> findByProjectId(@Param("projectId") Long projectId);

    long countByTestScenarioId(Long scenarioId);

    @Query("SELECT COUNT(tc) FROM TestCase tc WHERE tc.scenario.projectId = :projectId")
    long countByProjectId(@Param("projectId") Long projectId);
}
