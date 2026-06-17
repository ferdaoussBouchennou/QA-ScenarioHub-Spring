package com.qa.scenariohub.controller;

import com.qa.scenariohub.dto.response.ApiResponse;
import com.qa.scenariohub.entity.*;
import com.qa.scenariohub.enums.BugSeverity;
import com.qa.scenariohub.enums.CampaignStatus;
import com.qa.scenariohub.enums.ExecutionStatus;
import com.qa.scenariohub.enums.ProjectStatus;
import com.qa.scenariohub.repository.*;
import com.qa.scenariohub.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController
@RequestMapping("/api/testeur/dashboard")
@PreAuthorize("hasRole('TESTEUR_JUNIOR')")
@RequiredArgsConstructor
public class TesteurDashboardController {

    private final ProjectRepository projectRepository;
    private final TestCampaignRepository testCampaignRepository;
    private final TestExecutionRepository testExecutionRepository;
    private final BugRepository bugRepository;
    private final CampaignTestCaseAssignmentRepository campaignTestCaseAssignmentRepository;

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<Map<String, Object>>> stats(@AuthenticationPrincipal UserPrincipal principal) {
        Long userId = principal.getId();
        List<Project> testerProjects = projectRepository.findByTesterId(userId);
        Set<Long> projectIds = testerProjects.stream().map(Project::getId).collect(java.util.stream.Collectors.toSet());
        List<TestCampaign> relevantCampaigns = activeRelevantCampaigns(userId, projectIds);
        Map<String, Object> data = new HashMap<>();
        data.put("stats", generalStats(userId, testerProjects, relevantCampaigns));
        data.put("projects", assignedProjects(testerProjects));
        data.put("activeCampaigns", activeCampaigns(userId, relevantCampaigns));
        data.put("recentExecutions", recentExecutions(userId));
        data.put("recentBugs", recentBugs(userId));
        data.put("pendingTasks", pendingTasks(userId));
        data.put("chartData", chartData(userId));
        return ResponseEntity.ok(new ApiResponse<>(true, "Dashboard testeur", data));
    }

    private Map<String, Object> generalStats(Long userId, List<Project> testerProjects, List<TestCampaign> relevantCampaigns) {
        LocalDateTime monthStart = LocalDate.now().withDayOfMonth(1).atStartOfDay();
        List<TestExecution> monthly = testExecutionRepository.findByExecutedBy(userId).stream()
                .filter(e -> e.getExecutedAt() != null && !e.getExecutedAt().isBefore(monthStart))
                .toList();
        long passed = monthly.stream().filter(e -> e.getStatus() == ExecutionStatus.PASSED).count();
        List<Bug> monthlyBugs = bugRepository.findAll().stream()
                .filter(b -> userId.equals(b.getReportedBy()) && b.getCreatedAt() != null
                        && !b.getCreatedAt().isBefore(monthStart))
                .toList();
        Map<String, Object> m = new HashMap<>();
        m.put("monthlyExecutions", monthly.size());
        m.put("monthlySuccessRate", monthly.isEmpty() ? 0 : Math.round((passed * 100.0) / monthly.size() * 10) / 10.0);
        m.put("monthlyBugs", monthlyBugs.size());
        m.put("monthlyCriticalBugs", monthlyBugs.stream().filter(b -> b.getSeverity() == BugSeverity.CRITICAL).count());
        m.put("totalExecutions", testExecutionRepository.findByExecutedBy(userId).size());
        m.put("totalBugs", bugRepository.findAll().stream().filter(b -> userId.equals(b.getReportedBy())).count());
        m.put("activeProjects", testerProjects.stream()
                .filter(p -> p.getStatus() == ProjectStatus.active).count());
        m.put("activeCampaigns", relevantCampaigns.stream()
                .filter(c -> c.getStatus() == CampaignStatus.IN_PROGRESS).count());
        return m;
    }

    private List<Map<String, Object>> assignedProjects(List<Project> testerProjects) {
        return testerProjects.stream().limit(5).map(p -> {
            Map<String, Object> row = new HashMap<>();
            row.put("id", p.getId());
            row.put("name", p.getName());
            row.put("status", p.getStatus() != null ? p.getStatus().name() : "");
            return row;
        }).toList();
    }

    private List<Map<String, Object>> activeCampaigns(Long userId, List<TestCampaign> relevantCampaigns) {
        List<TestExecution> testerExecutions = testExecutionRepository.findByExecutedBy(userId);
        return relevantCampaigns.stream()
                .limit(5)
                .map(c -> {
                    long myExecutions = testerExecutions.stream()
                            .filter(execution -> Objects.equals(c.getId(), execution.getCampaignId()))
                            .count();

                    Map<String, Object> row = new HashMap<>();
                    row.put("id", c.getId());
                    row.put("name", c.getName());
                    row.put("projectName", c.getProject() != null ? c.getProject().getName() : null);
                    row.put("status", c.getStatus() != null ? c.getStatus().name() : "");
                    row.put("myExecutions", myExecutions);
                    return row;
                })
                .toList();
    }

    private List<Map<String, Object>> recentExecutions(Long userId) {
        return testExecutionRepository.findByExecutedBy(userId).stream()
                .sorted(Comparator.comparing(TestExecution::getExecutedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(6)
                .map(e -> Map.<String, Object>of(
                        "id", e.getId(),
                        "status", e.getStatus() != null ? e.getStatus().name().toLowerCase() : "",
                        "executedAt", e.getExecutedAt() != null ? e.getExecutedAt().toString() : ""))
                .toList();
    }

    private List<Map<String, Object>> recentBugs(Long userId) {
        return bugRepository.findAll().stream()
                .filter(b -> userId.equals(b.getReportedBy()))
                .sorted(Comparator.comparing(Bug::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(5)
                .map(b -> Map.<String, Object>of("id", b.getId(), "title", b.getTitle(), "severity", b.getSeverity().name().toLowerCase()))
                .toList();
    }

    private List<Map<String, Object>> pendingTasks(Long userId) {
        List<Map<String, Object>> tasks = new ArrayList<>();
        List<CampaignTestCaseAssignment> assignments = campaignTestCaseAssignmentRepository.findByUserId(userId);

        assignments.stream()
                .filter(assignment -> assignment.getCampaign() != null)
                .filter(assignment -> assignment.getCampaign().getStatus() == CampaignStatus.PLANNED
                        || assignment.getCampaign().getStatus() == CampaignStatus.IN_PROGRESS)
                .filter(assignment -> testExecutionRepository.findByCampaignAndTestCaseAndUser(
                        assignment.getCampaignId(),
                        assignment.getTestCaseId(),
                        userId
                ).isEmpty())
                .sorted(Comparator.comparing(
                        assignment -> assignment.getCampaign().getEndDate(),
                        Comparator.nullsLast(Comparator.naturalOrder())
                ))
                .limit(10)
                .forEach(assignment -> {
                    String projectName = assignment.getTestCase() != null
                            && assignment.getTestCase().getScenario() != null
                            && assignment.getTestCase().getScenario().getProject() != null
                            ? assignment.getTestCase().getScenario().getProject().getName()
                            : "Projet";
                    String testCaseTitle = assignment.getTestCase() != null
                            ? assignment.getTestCase().getTitle()
                            : "Cas de test";
                    String campaignName = assignment.getCampaign().getName();

                    tasks.add(Map.of(
                            "type", "test_case",
                            "title", testCaseTitle,
                            "subtitle", projectName + " - " + campaignName,
                            "url", "/testeur/campaigns/" + assignment.getCampaignId()
                    ));
                });

        bugRepository.findActiveByAssignedTo(userId).stream()
                .limit(5)
                .forEach(bug -> tasks.add(Map.of(
                        "type", "bug",
                        "title", "Bug assigné : " + bug.getTitle(),
                        "subtitle", bug.getSeverity() != null ? bug.getSeverity().name() : "",
                        "url", ""
                )));

        if (tasks.size() > 8) return tasks.subList(0, 8);
        return tasks;
    }

    private Map<String, Object> chartData(Long userId) {
        List<String> labels = new ArrayList<>();
        List<Integer> values = new ArrayList<>();
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd/MM");
        for (int i = 6; i >= 0; i--) {
            LocalDate day = LocalDate.now().minusDays(i);
            labels.add(day.format(fmt));
            int count = (int) testExecutionRepository.findByExecutedBy(userId).stream()
                    .filter(e -> e.getExecutedAt() != null && e.getExecutedAt().toLocalDate().equals(day))
                    .count();
            values.add(count);
        }
        return Map.of("labels", labels, "values", values);
    }

    private List<TestCampaign> activeRelevantCampaigns(Long userId, Set<Long> projectIds) {
        Set<Long> assignedCampaignIds = new HashSet<>(campaignTestCaseAssignmentRepository.findCampaignIdsByUserId(userId));
        List<TestCampaign> campaigns = new ArrayList<>();

        for (Long projectId : projectIds) {
            campaigns.addAll(testCampaignRepository.findByProjectId(projectId).stream()
                    .filter(campaign -> campaign.getStatus() == CampaignStatus.PLANNED
                            || campaign.getStatus() == CampaignStatus.IN_PROGRESS)
                    .filter(campaign -> assignedCampaignIds.isEmpty() || assignedCampaignIds.contains(campaign.getId()))
                    .toList());
        }

        campaigns.sort(Comparator.comparing(TestCampaign::getStartDate, Comparator.nullsLast(Comparator.reverseOrder())));
        return campaigns;
    }
}
