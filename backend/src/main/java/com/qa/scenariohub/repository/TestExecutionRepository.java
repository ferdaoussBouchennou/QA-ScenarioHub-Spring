package com.qa.scenariohub.repository;

import com.qa.scenariohub.entity.TestExecution;
import com.qa.scenariohub.enums.ExecutionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface TestExecutionRepository extends JpaRepository<TestExecution, Long> {

    List<TestExecution> findByCampaignId(Long campaignId);

    List<TestExecution> findByExecutedBy(Long userId);

    List<TestExecution> findByTestCaseId(Long testCaseId);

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

    @Query("SELECT te FROM TestExecution te WHERE te.testCase.scenario.projectId = :projectId")
    List<TestExecution> findByProjectId(@Param("projectId") Long projectId);

    @Query("SELECT te FROM TestExecution te WHERE te.campaignId = :campaignId AND te.testCaseId = :testCaseId AND te.executedBy = :userId")
    List<TestExecution> findByCampaignAndTestCaseAndUser(
            @Param("campaignId") Long campaignId,
            @Param("testCaseId") Long testCaseId,
            @Param("userId") Long userId);
}
