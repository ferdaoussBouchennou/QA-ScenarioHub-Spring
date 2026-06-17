package com.qa.scenariohub.repository;

import com.qa.scenariohub.entity.Bug;
import com.qa.scenariohub.enums.BugPriority;
import com.qa.scenariohub.enums.BugSeverity;
import com.qa.scenariohub.enums.BugStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BugRepository extends JpaRepository<Bug, Long> {

    List<Bug> findByCampaignId(Long campaignId);

    List<Bug> findByReportedBy(Long userId);

    List<Bug> findByAssignedTo(Long userId);

    List<Bug> findByStatus(BugStatus status);

    List<Bug> findBySeverity(BugSeverity severity);

    List<Bug> findByTestCaseId(Long testCaseId);

    List<Bug> findByTestExecutionId(Long executionId);

    @Query("SELECT b FROM Bug b WHERE b.status IN ('OPEN', 'IN_PROGRESS')")
    List<Bug> findActive();

    @Query("SELECT b FROM Bug b WHERE b.severity = 'CRITICAL'")
    List<Bug> findCritical();

    @Query("SELECT b FROM Bug b WHERE b.priority IN ('HIGH', 'URGENT')")
    List<Bug> findHighPriority();

    @Query("SELECT b FROM Bug b WHERE b.assignedTo = :userId AND b.status IN ('OPEN', 'IN_PROGRESS')")
    List<Bug> findActiveByAssignedTo(@Param("userId") Long userId);

    long countByStatus(BugStatus status);

    long countBySeverity(BugSeverity severity);

    long countBySeverityAndStatus(BugSeverity severity, BugStatus status);

    long countByPriority(BugPriority priority);

    long countByReportedBy(Long userId);

    long countByAssignedTo(Long userId);

    @Query("SELECT COUNT(b) FROM Bug b WHERE b.assignedTo = :userId AND b.status IN ('OPEN', 'IN_PROGRESS')")
    long countActiveByAssignedTo(@Param("userId") Long userId);

    @Query("SELECT COUNT(b) FROM Bug b WHERE b.assignedTo = :userId AND b.severity = 'CRITICAL'")
    long countCriticalByAssignedTo(@Param("userId") Long userId);

    @Query("SELECT b FROM Bug b WHERE b.campaign.projectId = :projectId")
    List<Bug> findByProjectId(@Param("projectId") Long projectId);
}
