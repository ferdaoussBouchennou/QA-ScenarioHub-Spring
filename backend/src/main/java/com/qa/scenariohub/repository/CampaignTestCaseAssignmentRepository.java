package com.qa.scenariohub.repository;

import com.qa.scenariohub.entity.CampaignTestCaseAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CampaignTestCaseAssignmentRepository extends JpaRepository<CampaignTestCaseAssignment, Long> {

    List<CampaignTestCaseAssignment> findByCampaignId(Long campaignId);

    List<CampaignTestCaseAssignment> findByCampaignIdAndUserId(Long campaignId, Long userId);

    List<CampaignTestCaseAssignment> findByCampaignIdAndTestCaseId(Long campaignId, Long testCaseId);

    List<CampaignTestCaseAssignment> findByUserId(Long userId);

    boolean existsByCampaignIdAndUserIdAndTestCaseId(Long campaignId, Long userId, Long testCaseId);

    void deleteByCampaignIdAndUserIdAndTestCaseId(Long campaignId, Long userId, Long testCaseId);

    void deleteByCampaignId(Long campaignId);

    @Query("SELECT DISTINCT a.campaignId FROM CampaignTestCaseAssignment a WHERE a.userId = :userId")
    List<Long> findCampaignIdsByUserId(@Param("userId") Long userId);
}
