package com.qa.scenariohub.controller;

import com.qa.scenariohub.dto.response.ApiResponse;
import com.qa.scenariohub.entity.TestExecution;
import com.qa.scenariohub.enums.BugSeverity;
import com.qa.scenariohub.enums.BugStatus;
import com.qa.scenariohub.enums.CampaignStatus;
import com.qa.scenariohub.enums.ExecutionStatus;
import com.qa.scenariohub.enums.ProjectStatus;
import com.qa.scenariohub.enums.Role;
import com.qa.scenariohub.repository.*;
import com.qa.scenariohub.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import org.springframework.data.domain.Sort;
import com.lowagie.text.Document;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfWriter;
import java.io.ByteArrayOutputStream;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private static final DateTimeFormatter CHART_LABEL = DateTimeFormatter.ofPattern("dd/MM");

    private final UserService userService;
    private final ProjectRepository projectRepository;
    private final TestCampaignRepository testCampaignRepository;
    private final TestScenarioRepository testScenarioRepository;
    private final BugRepository bugRepository;
    private final UserRepository userRepository;
    private final TestExecutionRepository testExecutionRepository;
    private final TestCaseRepository testCaseRepository;

    @GetMapping("/dashboard/stats")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getDashboardStats() {
        Map<String, Object> stats = new HashMap<>();
        long totalProjects = projectRepository.count();
        long activeProjects = projectRepository.countByStatus(ProjectStatus.active);
        long totalCampaigns = testCampaignRepository.count();
        long activeCampaignsCount = testCampaignRepository.countByStatus(CampaignStatus.IN_PROGRESS);
        long openBugs = bugRepository.countByStatus(BugStatus.OPEN)
                + bugRepository.countByStatus(BugStatus.IN_PROGRESS);

        stats.put("totalProjects", totalProjects);
        stats.put("activeProjects", activeProjects);
        stats.put("totalUsers", userService.findAll().size());
        stats.put("totalCampaigns", totalCampaigns);
        stats.put("activeCampaignsCount", activeCampaignsCount);
        stats.put("totalScenarios", testScenarioRepository.count());
        stats.put("totalBugs", bugRepository.count());
        stats.put("openBugs", openBugs);
        stats.put("totalTestCases", testCaseRepository.count());
        stats.put("totalExecutions", testExecutionRepository.count());

        Map<String, Long> roleDistribution = new HashMap<>();
        roleDistribution.put("admins", userRepository.countByRole(Role.ADMIN));
        roleDistribution.put("managers", userRepository.countByRole(Role.MANAGER));
        roleDistribution.put("testers", userRepository.countByRole(Role.TESTEUR_JUNIOR));
        stats.put("roleDistribution", roleDistribution);

        stats.put("executionStats", buildExecutionStats());
        stats.put("bugsBySeverity", buildBugsBySeverity());
        stats.put("bugsByPriority", buildBugsByPriority());
        stats.put("executionsChart", buildExecutionsChart());
        stats.put("criticalBugs", bugRepository.countBySeverityAndStatus(BugSeverity.CRITICAL, BugStatus.OPEN));
        stats.put("userStats", buildUserStats());
        stats.put("bugStats", buildBugStats());
        stats.put("alerts", buildAlerts());
        stats.put("recentActivity", buildRecentActivity());
        stats.put("activeCampaigns", buildActiveCampaigns());
        stats.put("recentProjects", buildRecentProjects());
        stats.put("recentUsers", userRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt")).stream().limit(5).map(u -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", u.getId());
            map.put("name", u.getName());
            map.put("email", u.getEmail());
            map.put("role", u.getRole());
            map.put("createdAt", u.getCreatedAt());
            return map;
        }).toList());

        return ResponseEntity.ok(new ApiResponse<>(true, "Statistiques récupérées avec succès !", stats));
    }

    @GetMapping("/dashboard/realtime")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getRealtimeStats() {
        Map<String, Object> realtime = new HashMap<>();
        realtime.put("executionsToday", testExecutionRepository.findAll().stream()
                .filter(e -> e != null && e.getExecutedAt() != null && e.getExecutedAt().toLocalDate().equals(LocalDate.now()))
                .count());
        realtime.put("newBugsToday", bugRepository.findAll().stream()
                .filter(b -> b != null && b.getCreatedAt() != null && b.getCreatedAt().toLocalDate().equals(LocalDate.now()))
                .count());
        realtime.put("activeUsers", userRepository.findByIsActiveTrue().size());
        realtime.put("activeCampaignsCount", testCampaignRepository.countByStatus(CampaignStatus.IN_PROGRESS));
        return ResponseEntity.ok(new ApiResponse<>(true, "Stats temps réel", realtime));
    }

    @GetMapping("/dashboard/export")
    public ResponseEntity<byte[]> exportStats(@RequestParam(defaultValue = "csv") String format,
                                              @RequestParam(defaultValue = "month") String period) {
        String filename = "admin_stats_" + period + "_" + LocalDate.now();
        if ("pdf".equalsIgnoreCase(format)) {
            byte[] pdfBytes = buildExportPdf(period);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + ".pdf\"")
                    .contentType(MediaType.APPLICATION_PDF)
                    .body(pdfBytes);
        } else {
            String csv = buildExportCsv(period);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + ".csv\"")
                    .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                    .body(csv.getBytes(StandardCharsets.UTF_8));
        }
    }

    private Map<String, Object> buildUserStats() {
        Map<String, Object> userStats = new HashMap<>();
        userStats.put("admins", userRepository.countByRole(Role.ADMIN));
        userStats.put("managers", userRepository.countByRole(Role.MANAGER));
        userStats.put("testers", userRepository.countByRole(Role.TESTEUR_JUNIOR));
        userStats.put("activeUsers", userRepository.findByIsActiveTrue().size());
        userStats.put("inactiveUsers", userRepository.findByIsActiveFalse().size());
        long newThisMonth = userRepository.findAll().stream()
                .filter(u -> u.getCreatedAt() != null
                        && u.getCreatedAt().getMonth() == LocalDate.now().getMonth()
                        && u.getCreatedAt().getYear() == LocalDate.now().getYear())
                .count();
        userStats.put("newUsersThisMonth", newThisMonth);
        return userStats;
    }

    private Map<String, Object> buildBugStats() {
        Map<String, Object> bugStats = new HashMap<>();
        bugStats.put("criticalBugs", bugRepository.countBySeverityAndStatus(BugSeverity.CRITICAL, BugStatus.OPEN));
        bugStats.put("bugsByPriority", buildBugsByPriority());
        long newThisMonth = bugRepository.findAll().stream()
                .filter(b -> b.getCreatedAt() != null
                        && b.getCreatedAt().getMonth() == LocalDate.now().getMonth()
                        && b.getCreatedAt().getYear() == LocalDate.now().getYear())
                .count();
        bugStats.put("newBugsThisMonth", newThisMonth);
        long resolvedThisMonth = bugRepository.findAll().stream()
                .filter(b -> b.getUpdatedAt() != null
                        && b.getUpdatedAt().getMonth() == LocalDate.now().getMonth()
                        && b.getUpdatedAt().getYear() == LocalDate.now().getYear()
                        && b.getStatus() == BugStatus.RESOLVED)
                .count();
        bugStats.put("resolvedBugsThisMonth", resolvedThisMonth);
        return bugStats;
    }

    private List<Map<String, Object>> buildAlerts() {
        List<Map<String, Object>> alerts = new ArrayList<>();

        // Bugs critiques non assignés
        long unassignedCriticalBugs = bugRepository.findAll().stream()
                .filter(b -> b.getSeverity() == BugSeverity.CRITICAL
                        && b.getStatus() == BugStatus.OPEN
                        && b.getAssignedTo() == null)
                .count();
        if (unassignedCriticalBugs > 0) {
            Map<String, Object> a = new HashMap<>();
            a.put("type", "danger");
            a.put("icon", "alert-triangle");
            a.put("title", "Bugs critiques non assignés");
            a.put("message", unassignedCriticalBugs + " bug(s) critique(s) en attente d'assignation");
            a.put("action", "Voir les bugs");
            a.put("url", "/admin/projects");
            alerts.add(a);
        }

        // Campagnes en retard
        long overdueCampaigns = testCampaignRepository.findAll().stream()
                .filter(c -> c.getStatus() == CampaignStatus.IN_PROGRESS
                        && c.getEndDate() != null
                        && c.getEndDate().isBefore(LocalDate.now()))
                .count();
        if (overdueCampaigns > 0) {
            Map<String, Object> a = new HashMap<>();
            a.put("type", "warning");
            a.put("icon", "clock");
            a.put("title", "Campagnes en retard");
            a.put("message", overdueCampaigns + " campagne(s) dépassent leur date de fin prévue");
            a.put("action", "Voir les campagnes");
            a.put("url", "/admin/campaigns");
            alerts.add(a);
        }

        // Projets inactifs
        LocalDateTime oneMonthAgo = LocalDateTime.now().minusMonths(1);
        long inactiveProjects = projectRepository.findAll().stream()
                .filter(p -> p.getStatus() == com.qa.scenariohub.enums.ProjectStatus.active
                        && (p.getUpdatedAt() == null || p.getUpdatedAt().isBefore(oneMonthAgo)))
                .count();
        if (inactiveProjects > 0) {
            Map<String, Object> a = new HashMap<>();
            a.put("type", "info");
            a.put("icon", "folder");
            a.put("title", "Projets inactifs");
            a.put("message", inactiveProjects + " projet(s) actif(s) sans activité depuis un mois");
            a.put("action", "Voir les projets");
            a.put("url", "/admin/projects");
            alerts.add(a);
        }

        return alerts;
    }

    private List<Map<String, Object>> buildRecentActivity() {
        List<Map<String, Object>> activities = new ArrayList<>();

        // Nouveaux utilisateurs
        userRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt")).stream().limit(5).forEach(u -> {
            Map<String, Object> a = new HashMap<>();
            a.put("type", "user_created");
            a.put("message", "Nouvel utilisateur créé : " + u.getName());
            a.put("date", u.getCreatedAt());
            a.put("icon", "user-plus");
            a.put("color", "green");
            activities.add(a);
        });

        // Nouveaux projets
        projectRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt")).stream().limit(5).forEach(p -> {
            Map<String, Object> a = new HashMap<>();
            a.put("type", "project_created");
            a.put("message", "Nouveau projet créé : " + p.getName());
            a.put("date", p.getCreatedAt());
            a.put("icon", "folder-plus");
            a.put("color", "blue");
            activities.add(a);
        });

        // Trier par date décroissante
        activities.sort((a, b) -> {
            LocalDateTime dateA = (LocalDateTime) a.get("date");
            LocalDateTime dateB = (LocalDateTime) b.get("date");
            return dateB.compareTo(dateA);
        });

        return activities.stream().limit(10).toList();
    }

    private List<Map<String, Object>> buildActiveCampaigns() {
        return testCampaignRepository.findByStatus(CampaignStatus.IN_PROGRESS).stream()
                .sorted(Comparator.comparing(c -> ((com.qa.scenariohub.entity.TestCampaign)c).getStartDate()).reversed())
                .limit(5)
                .map(c -> {
                    Map<String, Object> map = new HashMap<>();
                    map.put("id", c.getId());
                    map.put("name", c.getName());
                    map.put("projectName", c.getProject() != null ? c.getProject().getName() : "N/A");
                    long totalTestCases = c.getTestCases() != null ? c.getTestCases().size() : 0;
                    long executedTestCases = testExecutionRepository.findByCampaignId(c.getId()).stream()
                            .map(TestExecution::getTestCaseId)
                            .distinct()
                            .count();
                    double completionRate = totalTestCases > 0 ? (double) Math.round(((double) executedTestCases / totalTestCases) * 100 * 100) / 100 : 0;
                    map.put("totalTestCases", totalTestCases);
                    map.put("executedTestCases", executedTestCases);
                    map.put("completionRate", completionRate);
                    map.put("endDate", c.getEndDate());
                    return map;
                }).toList();
    }

    private List<Map<String, Object>> buildRecentProjects() {
        return projectRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt")).stream().limit(5).map(p -> {
            Map<String, Object> pm = new HashMap<>();
            pm.put("id", p.getId());
            pm.put("name", p.getName());
            pm.put("status", p.getStatus() != null ? p.getStatus().name() : "active");
            pm.put("creator", p.getCreator() != null ? p.getCreator().getName() : "N/A");
            pm.put("createdAt", p.getCreatedAt());
            pm.put("scenariosCount", p.getTestScenarios() != null ? p.getTestScenarios().size() : 0);
            pm.put("campaignsCount", p.getCampaigns() != null ? p.getCampaigns().size() : 0);
            return pm;
        }).toList();
    }

    private Map<String, Long> buildBugsByPriority() {
        Map<String, Long> bugsByPriority = new LinkedHashMap<>();
        for (com.qa.scenariohub.enums.BugPriority priority : com.qa.scenariohub.enums.BugPriority.values()) {
            bugsByPriority.put(priority.name().toLowerCase(), bugRepository.countByPriority(priority));
        }
        return bugsByPriority;
    }

    private String buildExportCsv(String period) {
        StringBuilder sb = new StringBuilder();
        sb.append("Statistiques Administrateur - ").append(period).append("\n\n");
        sb.append("Utilisateurs,").append(userService.findAll().size()).append("\n");
        sb.append("Projets,").append(projectRepository.count()).append("\n");
        sb.append("Campagnes,").append(testCampaignRepository.count()).append("\n");
        sb.append("Scénarios,").append(testScenarioRepository.count()).append("\n");
        sb.append("Cas de test,").append(testCaseRepository.count()).append("\n");
        sb.append("Exécutions,").append(testExecutionRepository.count()).append("\n");
        sb.append("Bugs,").append(bugRepository.count()).append("\n");
        return sb.toString();
    }

    private byte[] buildExportPdf(String period) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Document document = new Document();
            PdfWriter.getInstance(document, baos);
            document.open();
            
            document.add(new Paragraph("Statistiques Administrateur - " + period));
            document.add(new Paragraph(" "));
            document.add(new Paragraph("Utilisateurs : " + userService.findAll().size()));
            document.add(new Paragraph("Projets : " + projectRepository.count()));
            document.add(new Paragraph("Campagnes : " + testCampaignRepository.count()));
            document.add(new Paragraph("Scenarios : " + testScenarioRepository.count()));
            document.add(new Paragraph("Cas de test : " + testCaseRepository.count()));
            document.add(new Paragraph("Executions : " + testExecutionRepository.count()));
            document.add(new Paragraph("Bugs : " + bugRepository.count()));
            
            document.close();
            return baos.toByteArray();
        } catch (Exception e) {
            e.printStackTrace();
            return new byte[0];
        }
    }

    private Map<String, Object> buildExecutionStats() {
        long total = testExecutionRepository.count();
        long passed = testExecutionRepository.countByStatus(ExecutionStatus.PASSED);
        long failed = testExecutionRepository.countByStatus(ExecutionStatus.FAILED);
        long blocked = testExecutionRepository.countByStatus(ExecutionStatus.BLOCKED);
        long skipped = testExecutionRepository.countByStatus(ExecutionStatus.SKIPPED);

        long executionsToday = testExecutionRepository.findAll().stream()
                .filter(e -> e.getExecutedAt() != null && e.getExecutedAt().toLocalDate().equals(LocalDate.now()))
                .count();
        LocalDate weekStart = LocalDate.now().minusWeeks(1);
        long executionsThisWeek = testExecutionRepository.findAll().stream()
                .filter(e -> e.getExecutedAt() != null && !e.getExecutedAt().toLocalDate().isBefore(weekStart))
                .count();

        Map<String, Object> executionStats = new HashMap<>();
        executionStats.put("totalExecutions", total);
        executionStats.put("passedExecutions", passed);
        executionStats.put("failedExecutions", failed);
        executionStats.put("blockedExecutions", blocked);
        executionStats.put("skippedExecutions", skipped);
        executionStats.put("successRate", total > 0 ? Math.round((passed * 100.0) / total * 100.0) / 100.0 : 0);
        executionStats.put("executionsToday", executionsToday);
        executionStats.put("executionsThisWeek", executionsThisWeek);
        return executionStats;
    }

    private Map<String, Long> buildBugsBySeverity() {
        Map<String, Long> bugsBySeverity = new LinkedHashMap<>();
        for (BugSeverity severity : BugSeverity.values()) {
            bugsBySeverity.put(severity.name().toLowerCase(), bugRepository.countBySeverity(severity));
        }
        return bugsBySeverity;
    }

    private Map<String, Object> buildExecutionsChart() {
        LocalDateTime from = LocalDate.now().minusDays(29).atStartOfDay();
        List<TestExecution> recent = testExecutionRepository.findRecent(from);

        List<String> labels = new ArrayList<>();
        List<Map<String, Object>> data = new ArrayList<>();

        for (int i = 29; i >= 0; i--) {
            LocalDate day = LocalDate.now().minusDays(i);
            labels.add(day.format(CHART_LABEL));

            int passed = 0;
            int failed = 0;
            int total = 0;
            for (TestExecution execution : recent) {
                if (execution.getExecutedAt() == null) {
                    continue;
                }
                LocalDate executedDay = execution.getExecutedAt().toLocalDate();
                if (!executedDay.equals(day)) {
                    continue;
                }
                total++;
                if (execution.getStatus() == ExecutionStatus.PASSED) {
                    passed++;
                } else if (execution.getStatus() == ExecutionStatus.FAILED) {
                    failed++;
                }
            }
            Map<String, Object> point = new HashMap<>();
            point.put("date", day.toString());
            point.put("total", total);
            point.put("passed", passed);
            point.put("failed", failed);
            data.add(point);
        }

        Map<String, Object> chart = new HashMap<>();
        chart.put("labels", labels);
        chart.put("data", data);
        return chart;
    }
}
