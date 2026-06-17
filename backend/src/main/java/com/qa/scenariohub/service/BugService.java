package com.qa.scenariohub.service;

import com.qa.scenariohub.dto.request.BugRequest;
import com.qa.scenariohub.entity.Bug;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.enums.BugStatus;
import com.qa.scenariohub.exception.ResourceNotFoundException;
import com.qa.scenariohub.repository.BugRepository;
import com.qa.scenariohub.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class BugService {

    private final BugRepository bugRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public Bug findById(Long id) {
        return bugRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Bug", "id", id));
    }

    @Transactional(readOnly = true)
    public List<Bug> findAll() {
        return bugRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<Bug> findActive() {
        return bugRepository.findActive();
    }

    @Transactional(readOnly = true)
    public List<Bug> findByCampaignId(Long campaignId) {
        return bugRepository.findByCampaignId(campaignId);
    }

    @Transactional(readOnly = true)
    public List<Bug> findByProjectId(Long projectId) {
        return bugRepository.findByProjectId(projectId);
    }

    @Transactional(readOnly = true)
    public List<Bug> findByAssignedTo(Long userId) {
        return bugRepository.findByAssignedTo(userId);
    }

    public Bug createBug(BugRequest request, User reporter) {
        Bug bug = Bug.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .severity(request.getSeverity())
                .priority(request.getPriority())
                .status(BugStatus.OPEN)
                .stepsToReproduce(request.getStepsToReproduce())
                .expectedBehavior(request.getExpectedBehavior())
                .actualBehavior(request.getActualBehavior())
                .environmentInfo(request.getEnvironmentInfo())
                .attachments(request.getAttachments())
                .testCaseId(request.getTestCaseId())
                .testExecutionId(request.getTestExecutionId())
                .campaignId(request.getCampaignId())
                .scenarioId(request.getScenarioId())
                .reportedBy(reporter.getId())
                .build();

        if (request.getAssignedTo() != null) {
            User assignee = userRepository.findById(request.getAssignedTo())
                    .orElseThrow(() -> new ResourceNotFoundException("User", "id", request.getAssignedTo()));
            bug.assignTo(assignee.getId());
        }

        return bugRepository.save(bug);
    }

    public Bug updateBug(Long id, BugRequest request) {
        Bug bug = findById(id);
        bug.setTitle(request.getTitle());
        bug.setDescription(request.getDescription());
        bug.setSeverity(request.getSeverity());
        bug.setPriority(request.getPriority());
        bug.setStepsToReproduce(request.getStepsToReproduce());
        bug.setExpectedBehavior(request.getExpectedBehavior());
        bug.setActualBehavior(request.getActualBehavior());
        bug.setEnvironmentInfo(request.getEnvironmentInfo());
        bug.setAttachments(request.getAttachments());

        if (request.getStatus() != null) {
            bug.setStatus(request.getStatus());
        }

        if (request.getAssignedTo() != null) {
            User assignee = userRepository.findById(request.getAssignedTo())
                    .orElseThrow(() -> new ResourceNotFoundException("User", "id", request.getAssignedTo()));
            bug.assignTo(assignee.getId());
        } else {
            bug.setAssignedTo(null);
        }

        return bugRepository.save(bug);
    }

    public void deleteBug(Long id) {
        Bug bug = findById(id);
        bugRepository.delete(bug);
    }

    public Bug assignBug(Long bugId, Long userId) {
        Bug bug = findById(bugId);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
        bug.assignTo(user.getId());
        return bugRepository.save(bug);
    }

    public Bug resolveBug(Long bugId, User resolver) {
        Bug bug = findById(bugId);
        bug.markAsResolved(resolver.getId());
        return bugRepository.save(bug);
    }

    public Bug reopenBug(Long bugId) {
        Bug bug = findById(bugId);
        bug.reopen();
        return bugRepository.save(bug);
    }
}
