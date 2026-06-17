package com.qa.scenariohub.repository;

import com.qa.scenariohub.entity.TestExecution;
import com.qa.scenariohub.enums.ExecutionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface TestExecutionRepository extends JpaRepository<TestExecution, Long> {

    @Query("SELECT DISTINCT te FROM TestExecution te LEFT JOIN FETCH te.testCase LEFT JOIN FETCH te.campaign LEFT JOIN FETCH te.stepExecutions")
    List<TestExecution> findAllWithRelations();

    @Query("SELECT DISTINCT te FROM TestExecution te LEFT JOIN FETCH te.testCase LEFT JOIN FETCH te.campaign LEFT JOIN FETCH te.stepExecutions WHERE te.id = :id")
    Optional<TestExecution> findByIdWithRelations(@Param("id") Long id);

    @Query("SELECT DISTINCT te FROM TestExecution te LEFT JOIN FETCH te.testCase LEFT JOIN FETCH te.campaign LEFT JOIN FETCH te.stepExecutions WHERE te.campaignId = :campaignId")
    List<TestExecution> findByCampaignId(@Param("campaignId") Long campaignId);

    @Query("SELECT DISTINCT te FROM TestExecution te LEFT JOIN FETCH te.testCase LEFT JOIN FETCH te.campaign LEFT JOIN FETCH te.stepExecutions WHERE te.executedBy = :userId")
    List<TestExecution> findByExecutedBy(@Param("userId") Long userId);

    @Query("SELECT DISTINCT te FROM TestExecution te LEFT JOIN FETCH te.testCase LEFT JOIN FETCH te.campaign LEFT JOIN FETCH te.stepExecutions WHERE te.testCaseId = :testCaseId")
    List<TestExecution> findByTestCaseId(@Param("testCaseId") Long testCaseId);

    List<TestExecution> findByCampaignIdAndStatus(Long campaignId, ExecutionStatus status);

    long countByCampaignId(Long campaignId);

    long countByCampaignIdAndStatus(Long campaignId, ExecutionStatus status);

    long countByExecutedBy(Long userId);

    long countByExecutedByAndStatus(Long userId, ExecutionStatus status);

    long countByStatus(ExecutionStatus status);

    @Query("SELECT te FROM TestExecution te WHERE te.executedAt >= :dateFrom")
    List<TestExecution> findRecent(@Param("dateFrom") LocalDateTime dateFrom);

    @Query("SELECT te FROM TestExecution te WHERE te.campaignId = :campaignId AND te.executedAt >= :dateFrom ORDER BY te.executedAt ASC")
    List<TestExecution> findByCampaignIdAndExecutedAtAfter(@Param("campaignId") Long campaignId, @Param("dateFrom") LocalDateTime dateFrom);

    @Query("SELECT DISTINCT te FROM TestExecution te LEFT JOIN FETCH te.testCase LEFT JOIN FETCH te.campaign LEFT JOIN FETCH te.stepExecutions WHERE te.testCase.scenario.projectId = :projectId")
    List<TestExecution> findByProjectId(@Param("projectId") Long projectId);

    @Query("SELECT te FROM TestExecution te WHERE te.campaignId = :campaignId AND te.testCaseId = :testCaseId AND te.executedBy = :userId")
    List<TestExecution> findByCampaignAndTestCaseAndUser(
            @Param("campaignId") Long campaignId,
            @Param("testCaseId") Long testCaseId,
            @Param("userId") Long userId);
}
