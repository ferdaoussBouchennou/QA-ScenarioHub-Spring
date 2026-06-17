package com.qa.scenariohub.service;

import com.qa.scenariohub.dto.request.TestCampaignRequest;
import com.qa.scenariohub.entity.CampaignTestCaseAssignment;
import com.qa.scenariohub.entity.TestCase;
import com.qa.scenariohub.entity.TestCampaign;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.enums.CampaignStatus;
import com.qa.scenariohub.exception.ResourceNotFoundException;
import com.qa.scenariohub.repository.CampaignTestCaseAssignmentRepository;
import com.qa.scenariohub.repository.TestCaseRepository;
import com.qa.scenariohub.repository.TestCampaignRepository;
import com.qa.scenariohub.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional
public class TestCampaignService {

    private final TestCampaignRepository testCampaignRepository;
    private final TestCaseRepository testCaseRepository;
    private final UserRepository userRepository;
    private final CampaignTestCaseAssignmentRepository assignmentRepository;

    @Transactional(readOnly = true)
    public TestCampaign findById(Long id) {
        return testCampaignRepository.findByIdWithRelations(id)
                .orElseThrow(() -> new ResourceNotFoundException("Campagne de test", "id", id));
    }

    @Transactional(readOnly = true)
    public List<TestCampaign> findByProjectId(Long projectId) {
        return testCampaignRepository.findByProjectId(projectId);
    }

    @Transactional(readOnly = true)
    public List<TestCampaign> findAccessibleCampaigns(User user) {
        if (user.isAdmin()) {
            return testCampaignRepository.findAllWithRelations();
        }
        if (user.isManager()) {
            return testCampaignRepository.findByCreatedBy(user.getId());
        }
        return testCampaignRepository.findByTesterId(user.getId());
    }

    public TestCampaign createCampaign(TestCampaignRequest request, User creator) {
        TestCampaign campaign = TestCampaign.builder()
                .name(request.getName())
                .description(request.getDescription())
                .projectId(request.getProjectId())
                .createdBy(creator.getId())
                .status(CampaignStatus.PLANNED)
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .build();

        if (request.getTestCaseIds() != null && !request.getTestCaseIds().isEmpty()) {
            List<TestCase> testCases = testCaseRepository.findAllById(request.getTestCaseIds());
            campaign.setTestCases(new HashSet<>(testCases));
        }

        if (request.getTesterIds() != null && !request.getTesterIds().isEmpty()) {
            List<User> testers = userRepository.findAllById(request.getTesterIds());
            campaign.setTesters(new HashSet<>(testers));
        }

        TestCampaign savedCampaign = testCampaignRepository.save(campaign);

        if (request.getTestCaseAssignments() != null && !request.getTestCaseAssignments().isEmpty()) {
            for (Map.Entry<Long, Set<Long>> entry : request.getTestCaseAssignments().entrySet()) {
                Long testCaseId = entry.getKey();
                Set<Long> testerIds = entry.getValue();
                for (Long testerId : testerIds) {
                    assignTestCaseToTester(savedCampaign.getId(), testCaseId, testerId, creator);
                }
            }
        }

        return savedCampaign;
    }

    public TestCampaign updateCampaign(Long id, TestCampaignRequest request) {
        TestCampaign campaign = findById(id);
        if (!campaign.canBeEdited()) {
            throw new IllegalStateException("Impossible de modifier une campagne complétée ou annulée.");
        }

        campaign.setName(request.getName());
        campaign.setDescription(request.getDescription());
        campaign.setStartDate(request.getStartDate());
        campaign.setEndDate(request.getEndDate());

        if (request.getStatus() != null) {
            campaign.setStatus(request.getStatus());
        }

        if (request.getTestCaseIds() != null) {
            List<TestCase> testCases = testCaseRepository.findAllById(request.getTestCaseIds());
            campaign.setTestCases(new HashSet<>(testCases));
        }

        if (request.getTesterIds() != null) {
            List<User> testers = userRepository.findAllById(request.getTesterIds());
            campaign.setTesters(new HashSet<>(testers));
        }

        TestCampaign savedCampaign = testCampaignRepository.save(campaign);

        if (request.getTestCaseAssignments() != null) {
            // Delete existing assignments
            assignmentRepository.deleteByCampaignId(savedCampaign.getId());
            // Recreate assignments
            User assigner = userRepository.findById(campaign.getCreatedBy()).orElse(null);
            if (assigner != null) {
                for (Map.Entry<Long, Set<Long>> entry : request.getTestCaseAssignments().entrySet()) {
                    Long testCaseId = entry.getKey();
                    Set<Long> testerIds = entry.getValue();
                    for (Long testerId : testerIds) {
                        assignTestCaseToTester(savedCampaign.getId(), testCaseId, testerId, assigner);
                    }
                }
            }
        }

        return savedCampaign;
    }

    public void deleteCampaign(Long id) {
        TestCampaign campaign = findById(id);
        testCampaignRepository.delete(campaign);
    }

    public TestCampaign startCampaign(Long id) {
        TestCampaign campaign = findById(id);
        if (!campaign.start()) {
            throw new IllegalStateException("La campagne ne peut pas être démarrée depuis son statut actuel : " + campaign.getStatus());
        }
        return testCampaignRepository.save(campaign);
    }

    public TestCampaign completeCampaign(Long id) {
        TestCampaign campaign = findById(id);
        if (!campaign.complete()) {
            throw new IllegalStateException("La campagne ne peut pas être complétée depuis son statut actuel : " + campaign.getStatus());
        }
        return testCampaignRepository.save(campaign);
    }

    public TestCampaign cancelCampaign(Long id) {
        TestCampaign campaign = findById(id);
        if (!campaign.cancel()) {
            throw new IllegalStateException("La campagne ne peut pas être annulée depuis son statut actuel : " + campaign.getStatus());
        }
        return testCampaignRepository.save(campaign);
    }

    public CampaignTestCaseAssignment assignTestCaseToTester(Long campaignId, Long testCaseId, Long testerId, User assigner) {
        TestCampaign campaign = findById(campaignId);
        TestCase testCase = testCaseRepository.findById(testCaseId)
                .orElseThrow(() -> new ResourceNotFoundException("Cas de test", "id", testCaseId));
        User tester = userRepository.findById(testerId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", testerId));

        if (assignmentRepository.existsByCampaignIdAndUserIdAndTestCaseId(campaignId, testerId, testCaseId)) {
            throw new IllegalArgumentException("Cette assignation existe déjà.");
        }

        CampaignTestCaseAssignment assignment = CampaignTestCaseAssignment.builder()
                .campaignId(campaignId)
                .testCaseId(testCaseId)
                .userId(testerId)
                .assignedBy(assigner.getId())
                .build();

        return assignmentRepository.save(assignment);
    }

    public void removeTestCaseAssignment(Long campaignId, Long testCaseId, Long testerId) {
        if (!assignmentRepository.existsByCampaignIdAndUserIdAndTestCaseId(campaignId, testerId, testCaseId)) {
            throw new ResourceNotFoundException("Assignation", "campaignId/testerId/testCaseId", campaignId + "/" + testerId + "/" + testCaseId);
        }
        assignmentRepository.deleteByCampaignIdAndUserIdAndTestCaseId(campaignId, testerId, testCaseId);
    }

    @Transactional(readOnly = true)
    public List<CampaignTestCaseAssignment> getAssignments(Long campaignId) {
        return assignmentRepository.findByCampaignId(campaignId);
    }

    @Transactional(readOnly = true)
    public byte[] exportCampaignCsv(TestCampaign campaign) {
        StringBuilder csv = new StringBuilder();
        csv.append("Campagne de Test: ").append(campaign.getName()).append("\n");
        csv.append("Statut: ").append(campaign.getStatus().name()).append("\n");
        csv.append("Date Création: ").append(campaign.getCreatedAt()).append("\n\n");
        
        csv.append("Cas de Test Assignés\n");
        csv.append("ID,Cas de Test,Testeur,Statut\n");
        
        List<CampaignTestCaseAssignment> assignments = assignmentRepository.findByCampaignId(campaign.getId());
        for (CampaignTestCaseAssignment assignment : assignments) {
            TestCase testCase = testCaseRepository.findById(assignment.getTestCaseId()).orElse(null);
            User user = userRepository.findById(assignment.getUserId()).orElse(null);
            
            csv.append(assignment.getId()).append(",");
            csv.append(testCase != null ? testCase.getTitle() : "N/A").append(",");
            csv.append(user != null ? user.getFullName() : "N/A").append(",");
            csv.append(assignment.getStatus() != null ? assignment.getStatus() : "PENDING").append("\n");
        }
        
        return csv.toString().getBytes();
    }

    @Transactional(readOnly = true)
    public byte[] exportCampaignPdf(TestCampaign campaign) {
        try (java.io.ByteArrayOutputStream baos = new java.io.ByteArrayOutputStream()) {
            com.lowagie.text.Document document = new com.lowagie.text.Document();
            com.lowagie.text.pdf.PdfWriter.getInstance(document, baos);
            document.open();

            document.add(new com.lowagie.text.Paragraph("Rapport de Campagne : " + campaign.getName()));
            document.add(new com.lowagie.text.Paragraph("Statut : " + campaign.getStatus().name()));
            document.add(new com.lowagie.text.Paragraph("Date de creation : " + campaign.getCreatedAt()));
            document.add(new com.lowagie.text.Paragraph(" "));
            document.add(new com.lowagie.text.Paragraph("Cas de Test Assignes :"));
            document.add(new com.lowagie.text.Paragraph("---"));

            List<CampaignTestCaseAssignment> assignments = assignmentRepository.findByCampaignId(campaign.getId());
            for (CampaignTestCaseAssignment assignment : assignments) {
                TestCase testCase = testCaseRepository.findById(assignment.getTestCaseId()).orElse(null);
                User user = userRepository.findById(assignment.getUserId()).orElse(null);
                String line = (testCase != null ? testCase.getTitle() : "N/A")
                        + " | Testeur : " + (user != null ? user.getFullName() : "N/A")
                        + " | Statut : " + (assignment.getStatus() != null ? assignment.getStatus() : "PENDING");
                document.add(new com.lowagie.text.Paragraph(line));
            }

            document.close();
            return baos.toByteArray();
        } catch (Exception e) {
            e.printStackTrace();
            return new byte[0];
        }
    }
}
