package com.qa.scenariohub.repository;

import com.qa.scenariohub.entity.TestCampaign;
import com.qa.scenariohub.enums.CampaignStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TestCampaignRepository extends JpaRepository<TestCampaign, Long> {

    @Query("SELECT DISTINCT tc FROM TestCampaign tc LEFT JOIN FETCH tc.project LEFT JOIN FETCH tc.creator LEFT JOIN FETCH tc.testCases")
    List<TestCampaign> findAllWithRelations();

    @Query("SELECT DISTINCT tc FROM TestCampaign tc LEFT JOIN FETCH tc.project LEFT JOIN FETCH tc.creator LEFT JOIN FETCH tc.testCases WHERE tc.id = :id")
    Optional<TestCampaign> findByIdWithRelations(@Param("id") Long id);

    @Query("SELECT DISTINCT tc FROM TestCampaign tc LEFT JOIN FETCH tc.project LEFT JOIN FETCH tc.creator LEFT JOIN FETCH tc.testCases WHERE tc.projectId = :projectId")
    List<TestCampaign> findByProjectId(@Param("projectId") Long projectId);

    List<TestCampaign> findByCreatedBy(Long userId);

    List<TestCampaign> findByStatus(CampaignStatus status);

    List<TestCampaign> findByProjectIdAndStatus(Long projectId, CampaignStatus status);

    @Query("SELECT DISTINCT tc FROM TestCampaign tc LEFT JOIN FETCH tc.project LEFT JOIN FETCH tc.creator LEFT JOIN FETCH tc.testCases WHERE tc.status IN ('PLANNED', 'IN_PROGRESS')")
    List<TestCampaign> findActive();

    @Query("SELECT DISTINCT tc FROM TestCampaign tc LEFT JOIN FETCH tc.project LEFT JOIN FETCH tc.creator LEFT JOIN FETCH tc.testCases JOIN tc.testers t WHERE t.id = :userId")
    List<TestCampaign> findByTesterId(@Param("userId") Long userId);

    @Query("SELECT DISTINCT tc FROM TestCampaign tc LEFT JOIN FETCH tc.project LEFT JOIN FETCH tc.creator LEFT JOIN FETCH tc.testCases WHERE tc.projectId = :projectId AND tc.status IN ('PLANNED', 'IN_PROGRESS')")
    List<TestCampaign> findActiveByProjectId(@Param("projectId") Long projectId);

    long countByProjectId(Long projectId);

    long countByCreatedBy(Long userId);

    long countByStatus(CampaignStatus status);

    @Query("SELECT COUNT(tc) FROM TestCampaign tc WHERE tc.createdBy = :userId AND tc.status IN ('PLANNED', 'IN_PROGRESS')")
    long countActiveByCreatedBy(@Param("userId") Long userId);
}
