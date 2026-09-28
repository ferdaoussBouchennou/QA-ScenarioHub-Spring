package com.qa.scenariohub.repository;

import com.qa.scenariohub.entity.TestCase;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TestCaseRepository extends JpaRepository<TestCase, Long> {

    @EntityGraph(attributePaths = {"creator", "module", "steps"})
    List<TestCase> findByTestScenarioId(Long scenarioId);

    @EntityGraph(attributePaths = {"creator", "module", "steps"})
    @Query("SELECT tc FROM TestCase tc WHERE tc.scenario.projectId = :projectId")
    List<TestCase> findByProjectId(@Param("projectId") Long projectId);

    @EntityGraph(attributePaths = {"creator", "module", "steps"})
    Optional<TestCase> findById(Long id);

    long countByTestScenarioId(Long scenarioId);

    @Query("SELECT COUNT(tc) FROM TestCase tc WHERE tc.scenario.projectId = :projectId")
    long countByProjectId(@Param("projectId") Long projectId);
}
