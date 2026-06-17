package com.qa.scenariohub.controller;

import com.qa.scenariohub.dto.response.ApiResponse;
import com.qa.scenariohub.entity.*;
import com.qa.scenariohub.enums.BugSeverity;
import com.qa.scenariohub.enums.BugStatus;
import com.qa.scenariohub.enums.CampaignStatus;
import com.qa.scenariohub.enums.ExecutionStatus;
import com.qa.scenariohub.enums.ProjectStatus;
import com.qa.scenariohub.enums.Role;
import com.qa.scenariohub.repository.*;
import com.qa.scenariohub.security.UserPrincipal;
import com.qa.scenariohub.service.UserService;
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
@RequestMapping("/api/manager/dashboard")
@PreAuthorize("hasRole('MANAGER')")
@RequiredArgsConstructor
public class ManagerDashboardController {

    private final UserService userService;
    private final ProjectRepository projectRepository;
    private final TestCampaignRepository testCampaignRepository;
    private final TestCaseRepository testCaseRepository;
    private final TestExecutionRepository testExecutionRepository;
    private final BugRepository bugRepository;
    private final UserRepository userRepository;

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<Map<String, Object>>> stats(@AuthenticationPrincipal UserPrincipal principal) {
        Long managerId = principal.getId();
        List<Project> managerProjects = projectRepository.findByCreatedBy(managerId);
        Set<Long> projectIds = managerProjects.stream().map(Project::getId).collect(java.util.stream.Collectors.toSet());
        Map<String, Object> data = new HashMap<>();
        data.put("generalStats", generalStats(managerProjects, projectIds));
        data.put("projectsStats", projectsStats(managerProjects, projectIds));
        data.put("alerts", alerts(managerProjects, projectIds));
        data.put("recentExecutions", recentExecutions(projectIds));
        data.put("activeCampaigns", activeCampaigns(projectIds));
        data.put("testersActivity", testersActivity(managerProjects, projectIds));
        data.put("bugsStats", bugsStats(projectIds));
        data.put("campaignsProgress", campaignsProgress(projectIds));
        data.put("chartsData", chartsData(projectIds));
        return ResponseEntity.ok(new ApiResponse<>(true, "Dashboard manager", data));
    }

    private Map<String, Object> generalStats(List<Project> managerProjects, Set<Long> projectIds) {
        List<TestCampaign> campaigns = managerCampaigns(projectIds);
        List<TestExecution> executions = managerExecutions(projectIds);
        List<Bug> bugs = managerBugs(projectIds);
        Set<Long> testerIds = managerTesterIds(managerProjects);

        long projects = managerProjects.size();
        long activeProjects = managerProjects.stream()
                .filter(p -> p.getStatus() == ProjectStatus.active).count();
        long activeCampaigns = campaigns.stream()
                .filter(c -> c.getStatus() == CampaignStatus.IN_PROGRESS)
                .count();

        long totalTestCases = 0;
        for (Long projectId : projectIds) {
            totalTestCases += testCaseRepository.countByProjectId(projectId);
        }

        long executedTestCases = executions.stream()
                .map(TestExecution::getTestCaseId)
                .filter(Objects::nonNull)
                .distinct()
                .count();

        long criticalBugs = bugs.stream()
                .filter(b -> b.getSeverity() == BugSeverity.CRITICAL)
                .filter(this::isUnresolvedBug)
                .count();

        Map<String, Object> m = new HashMap<>();
        m.put("totalProjects", projects);
        m.put("activeProjects", activeProjects);
        m.put("totalCampaigns", campaigns.size());
        m.put("activeCampaigns", activeCampaigns);
        m.put("totalTesters", testerIds.size());
        m.put("totalTestCases", totalTestCases);
        m.put("executedTestCases", executedTestCases);
        m.put("totalBugs", bugs.size());
        m.put("criticalBugs", criticalBugs);
        return m;
    }

    private List<Map<String, Object>> projectsStats(List<Project> managerProjects, Set<Long> projectIds) {
        List<Map<String, Object>> stats = new ArrayList<>();
        for (Project project : managerProjects) {
            long testCasesCount = testCaseRepository.countByProjectId(project.getId());
            List<TestExecution> projectExecutions = testExecutionRepository.findByProjectId(project.getId());
            long executedTestCasesCount = projectExecutions.stream()
                    .map(TestExecution::getTestCaseId)
                    .filter(Objects::nonNull)
                    .distinct()
                    .count();
            long activeCampaignsCount = testCampaignRepository.findByProjectId(project.getId()).stream()
                    .filter(campaign -> campaign.getStatus() == CampaignStatus.IN_PROGRESS)
                    .count();
            long openBugsCount = bugRepository.findByProjectId(project.getId()).stream()
                    .filter(this::isUnresolvedBug)
                    .count();

            Map<String, Object> row = new HashMap<>();
            row.put("projectId", project.getId());
            row.put("projectName", project.getName());
            row.put("status", project.getStatus() != null ? project.getStatus().name() : "");
            row.put("testCasesCount", testCasesCount);
            row.put("executedTestCasesCount", executedTestCasesCount);
            row.put("testersCount", project.getTesters() != null ? project.getTesters().size() : 0);
            row.put("activeCampaignsCount", activeCampaignsCount);
            row.put("openBugsCount", openBugsCount);
            row.put("completionRate", testCasesCount > 0
                    ? Math.round((executedTestCasesCount * 10000.0) / testCasesCount) / 100.0
                    : 0.0);
            stats.add(row);
        }

        stats.sort(Comparator.comparing(
                row -> ((Number) row.get("completionRate")).doubleValue(),
                Comparator.reverseOrder()
        ));
        return stats;
    }

    private List<Map<String, Object>> alerts(List<Project> managerProjects, Set<Long> projectIds) {
        List<Map<String, Object>> list = new ArrayList<>();
        long critical = managerBugs(projectIds).stream()
                .filter(b -> b.getSeverity() == BugSeverity.CRITICAL
                        && isUnresolvedBug(b))
                .count();
        if (critical > 0) {
            list.add(Map.of(
                    "type", "danger",
                    "icon", "bug",
                    "title", "Bugs critiques",
                    "message", critical + " bug(s) critique(s)",
                    "action", "Voir",
                    "url", "/manager/bugs"));
        }

        long overdueCampaigns = managerCampaigns(projectIds).stream()
                .filter(campaign -> campaign.getStatus() == CampaignStatus.IN_PROGRESS)
                .filter(campaign -> campaign.getEndDate() != null && campaign.getEndDate().isBefore(LocalDate.now()))
                .count();
        if (overdueCampaigns > 0) {
            list.add(Map.of(
                    "type", "warning",
                    "icon", "clock",
                    "title", "Campagnes en retard",
                    "message", overdueCampaigns + " campagne(s) en retard",
                    "action", "Voir",
                    "url", "/manager/campaigns"));
        }

        long projectsWithoutTesters = managerProjects.stream()
                .filter(project -> project.getStatus() == ProjectStatus.active)
                .filter(project -> project.getTesters() == null || project.getTesters().isEmpty())
                .count();
        if (projectsWithoutTesters > 0) {
            list.add(Map.of(
                    "type", "info",
                    "icon", "users-slash",
                    "title", "Projets sans testeurs",
                    "message", projectsWithoutTesters + " projet(s) actif(s) sans testeur assigné",
                    "action", "Voir",
                    "url", "/manager/projects"));
        }
        return list;
    }

    private List<Map<String, Object>> recentExecutions(Set<Long> projectIds) {
        return managerExecutions(projectIds).stream()
                .sorted(Comparator.comparing(TestExecution::getExecutedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(8)
                .map(e -> {
                    Map<String, Object> row = new HashMap<>();
                    row.put("id", e.getId());
                    row.put("testCaseId", e.getTestCaseId());
                    row.put("testCaseTitle", e.getTestCase() != null ? e.getTestCase().getTitle() : null);
                    row.put("scenarioTitle", e.getTestCase() != null && e.getTestCase().getScenario() != null
                            ? e.getTestCase().getScenario().getTitle()
                            : null);
                    row.put("projectName", e.getTestCase() != null && e.getTestCase().getScenario() != null
                            && e.getTestCase().getScenario().getProject() != null
                            ? e.getTestCase().getScenario().getProject().getName()
                            : null);
                    row.put("executorName", e.getExecutor() != null ? e.getExecutor().getName() : null);
                    row.put("campaignName", e.getCampaign() != null ? e.getCampaign().getName() : null);
                    row.put("status", e.getStatus() != null ? e.getStatus().name() : "");
                    row.put("executedAt", e.getExecutedAt());
                    return row;
                })
                .toList();
    }

    private List<Map<String, Object>> activeCampaigns(Set<Long> projectIds) {
        return managerCampaigns(projectIds).stream()
                .filter(c -> c.getStatus() == CampaignStatus.IN_PROGRESS)
                .limit(5)
                .map(c -> {
                    List<TestExecution> campaignExecutions = testExecutionRepository.findByCampaignId(c.getId());
                    long totalTestCases = c.getTestCases() != null ? c.getTestCases().size() : 0;
                    long executedCount = campaignExecutions.stream()
                            .map(TestExecution::getTestCaseId)
                            .filter(Objects::nonNull)
                            .distinct()
                            .count();
                    long passedCount = campaignExecutions.stream()
                            .filter(execution -> execution.getStatus() == ExecutionStatus.PASSED)
                            .map(TestExecution::getTestCaseId)
                            .filter(Objects::nonNull)
                            .distinct()
                            .count();

                    Map<String, Object> row = new HashMap<>();
                    row.put("id", c.getId());
                    row.put("name", c.getName());
                    row.put("projectId", c.getProjectId());
                    row.put("projectName", c.getProject() != null ? c.getProject().getName() : null);
                    row.put("totalTestCases", totalTestCases);
                    row.put("executedCount", executedCount);
                    row.put("passedCount", passedCount);
                    row.put("completionRate", totalTestCases > 0
                            ? Math.round((executedCount * 10000.0) / totalTestCases) / 100.0
                            : 0.0);
                    row.put("successRate", executedCount > 0
                            ? Math.round((passedCount * 10000.0) / executedCount) / 100.0
                            : 0.0);
                    return row;
                })
                .toList();
    }

    private List<Map<String, Object>> testersActivity(List<Project> managerProjects, Set<Long> projectIds) {
        Set<Long> testerIds = managerTesterIds(managerProjects);
        List<TestExecution> executions = managerExecutions(projectIds);
        List<Bug> bugs = managerBugs(projectIds);
        LocalDateTime dateFrom = LocalDate.now().minusDays(29).atStartOfDay();

        return testerIds.stream()
                .map(userService::findById)
                .filter(user -> Boolean.TRUE.equals(user.getIsActive()) && user.getRole() == Role.TESTEUR_JUNIOR)
                .map(tester -> {
                    List<TestExecution> testerExecutions = executions.stream()
                            .filter(execution -> tester.getId().equals(execution.getExecutedBy()))
                            .filter(execution -> execution.getExecutedAt() != null && !execution.getExecutedAt().isBefore(dateFrom))
                            .toList();
                    long bugsReported = bugs.stream()
                            .filter(bug -> tester.getId().equals(bug.getReportedBy()))
                            .filter(bug -> bug.getCreatedAt() != null && !bug.getCreatedAt().isBefore(dateFrom))
                            .count();
                    long passedExecutions = testerExecutions.stream()
                            .filter(execution -> execution.getStatus() == ExecutionStatus.PASSED)
                            .count();
                    long assignedProjects = managerProjects.stream()
                            .filter(project -> project.getTesters() != null
                                    && project.getTesters().stream().anyMatch(user -> tester.getId().equals(user.getId())))
                            .count();

                    Map<String, Object> row = new HashMap<>();
                    row.put("id", tester.getId());
                    row.put("name", tester.getName());
                    row.put("assignedProjects", assignedProjects);
                    row.put("executionsCount", testerExecutions.size());
                    row.put("passedExecutions", passedExecutions);
                    row.put("bugsReported", bugsReported);
                    row.put("successRate", testerExecutions.isEmpty()
                            ? 0.0
                            : Math.round((passedExecutions * 10000.0) / testerExecutions.size()) / 100.0);
                    row.put("avgDailyExecutions", Math.round((testerExecutions.size() / 30.0) * 10.0) / 10.0);
                    row.put("lastActivity", testerExecutions.stream()
                            .map(TestExecution::getExecutedAt)
                            .filter(Objects::nonNull)
                            .max(LocalDateTime::compareTo)
                            .orElse(null));
                    return row;
                })
                .sorted(Comparator.comparing(
                        row -> ((Number) row.get("executionsCount")).longValue(),
                        Comparator.reverseOrder()
                ))
                .toList();
    }

    private Map<String, Object> bugsStats(Set<Long> projectIds) {
        List<Bug> bugs = managerBugs(projectIds);
        List<Bug> recentBugs = bugs.stream()
                .sorted(Comparator.comparing(Bug::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(10)
                .toList();
        List<Bug> criticalBugs = bugs.stream()
                .filter(bug -> bug.getSeverity() == BugSeverity.CRITICAL)
                .filter(this::isUnresolvedBug)
                .sorted(Comparator.comparing(Bug::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();

        Map<String, Object> result = new HashMap<>();
        result.put("totalBugs", bugs.size());
        result.put("openBugs", bugs.stream().filter(this::isUnresolvedBug).count());
        result.put("criticalBugs", criticalBugs.size());
        result.put("highBugs", bugs.stream()
                .filter(bug -> bug.getSeverity() == BugSeverity.HIGH)
                .filter(this::isUnresolvedBug)
                .count());
        result.put("resolvedBugs", bugs.stream().filter(bug -> bug.getStatus() == BugStatus.RESOLVED).count());
        result.put("recentBugs", recentBugs.stream().map(bug -> {
            Map<String, Object> row = new HashMap<>();
            row.put("id", bug.getId());
            row.put("title", bug.getTitle());
            row.put("severity", bug.getSeverity() != null ? bug.getSeverity().name() : "");
            row.put("status", bug.getStatus() != null ? bug.getStatus().name() : "");
            row.put("createdAt", bug.getCreatedAt());
            row.put("projectName", bug.getTestCase() != null && bug.getTestCase().getScenario() != null
                    && bug.getTestCase().getScenario().getProject() != null
                    ? bug.getTestCase().getScenario().getProject().getName()
                    : null);
            row.put("reporterName", bug.getReporter() != null ? bug.getReporter().getName() : null);
            return row;
        }).toList());
        return result;
    }

    private List<Map<String, Object>> campaignsProgress(Set<Long> projectIds) {
        return managerCampaigns(projectIds).stream()
                .map(campaign -> {
                    List<TestExecution> campaignExecutions = testExecutionRepository.findByCampaignId(campaign.getId());
                    long totalTestCases = campaign.getTestCases() != null ? campaign.getTestCases().size() : 0;
                    long executedTestCases = campaignExecutions.stream()
                            .map(TestExecution::getTestCaseId)
                            .filter(Objects::nonNull)
                            .distinct()
                            .count();
                    long passed = campaignExecutions.stream()
                            .filter(execution -> execution.getStatus() == ExecutionStatus.PASSED)
                            .map(TestExecution::getTestCaseId)
                            .filter(Objects::nonNull)
                            .distinct()
                            .count();
                    long failed = campaignExecutions.stream()
                            .filter(execution -> execution.getStatus() == ExecutionStatus.FAILED)
                            .map(TestExecution::getTestCaseId)
                            .filter(Objects::nonNull)
                            .distinct()
                            .count();
                    long blocked = campaignExecutions.stream()
                            .filter(execution -> execution.getStatus() == ExecutionStatus.BLOCKED)
                            .map(TestExecution::getTestCaseId)
                            .filter(Objects::nonNull)
                            .distinct()
                            .count();
                    long skipped = campaignExecutions.stream()
                            .filter(execution -> execution.getStatus() == ExecutionStatus.SKIPPED)
                            .map(TestExecution::getTestCaseId)
                            .filter(Objects::nonNull)
                            .distinct()
                            .count();

                    Map<String, Object> row = new HashMap<>();
                    row.put("id", campaign.getId());
                    row.put("name", campaign.getName());
                    row.put("projectName", campaign.getProject() != null ? campaign.getProject().getName() : null);
                    row.put("status", campaign.getStatus() != null ? campaign.getStatus().name() : "");
                    row.put("totalTestCases", totalTestCases);
                    row.put("executedTestCases", executedTestCases);
                    row.put("completionRate", totalTestCases > 0
                            ? Math.round((executedTestCases * 10000.0) / totalTestCases) / 100.0
                            : 0.0);
                    row.put("successRate", executedTestCases > 0
                            ? Math.round((passed * 10000.0) / executedTestCases) / 100.0
                            : 0.0);
                    row.put("passed", passed);
                    row.put("failed", failed);
                    row.put("blocked", blocked);
                    row.put("skipped", skipped);
                    return row;
                })
                .sorted(Comparator.comparing(
                        row -> ((Number) row.get("completionRate")).doubleValue(),
                        Comparator.reverseOrder()
                ))
                .toList();
    }

    private Map<String, Object> chartsData(Set<Long> projectIds) {
        LocalDateTime from = LocalDate.now().minusDays(29).atStartOfDay();
        List<TestExecution> executions = managerExecutions(projectIds).stream()
                .filter(execution -> execution.getExecutedAt() != null && !execution.getExecutedAt().isBefore(from))
                .toList();
        List<String> labels = new ArrayList<>();
        List<Integer> passed = new ArrayList<>();
        List<Integer> failed = new ArrayList<>();
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd/MM");
        for (int i = 29; i >= 0; i--) {
            LocalDate day = LocalDate.now().minusDays(i);
            labels.add(day.format(fmt));
            int p = 0, f = 0;
            for (TestExecution ex : executions) {
                if (ex.getExecutedAt() != null && ex.getExecutedAt().toLocalDate().equals(day)) {
                    if (ex.getStatus() == ExecutionStatus.PASSED) p++;
                    if (ex.getStatus() == ExecutionStatus.FAILED) f++;
                }
            }
            passed.add(p);
            failed.add(f);
        }
        return Map.of("labels", labels, "passed", passed, "failed", failed);
    }

    private List<TestCampaign> managerCampaigns(Set<Long> projectIds) {
        List<TestCampaign> campaigns = new ArrayList<>();
        for (Long projectId : projectIds) {
            campaigns.addAll(testCampaignRepository.findByProjectId(projectId));
        }
        return campaigns;
    }

    private List<TestExecution> managerExecutions(Set<Long> projectIds) {
        List<TestExecution> executions = new ArrayList<>();
        for (Long projectId : projectIds) {
            executions.addAll(testExecutionRepository.findByProjectId(projectId));
        }
        return executions;
    }

    private List<Bug> managerBugs(Set<Long> projectIds) {
        List<Bug> bugs = new ArrayList<>();
        for (Long projectId : projectIds) {
            bugs.addAll(bugRepository.findByProjectId(projectId));
        }
        return bugs;
    }

    private Set<Long> managerTesterIds(List<Project> managerProjects) {
        Set<Long> testerIds = new HashSet<>();
        for (Project project : managerProjects) {
            if (project.getTesters() == null) {
                continue;
            }
            for (User tester : project.getTesters()) {
                if (tester.getRole() == Role.TESTEUR_JUNIOR) {
                    testerIds.add(tester.getId());
                }
            }
        }
        return testerIds;
    }

    private boolean isUnresolvedBug(Bug bug) {
        return bug.getStatus() == BugStatus.OPEN
                || bug.getStatus() == BugStatus.IN_PROGRESS;
    }
}
