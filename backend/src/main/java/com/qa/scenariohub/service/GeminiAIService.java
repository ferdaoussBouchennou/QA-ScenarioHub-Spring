package com.qa.scenariohub.service;

import com.qa.scenariohub.entity.*;
import com.qa.scenariohub.enums.BugStatus;
import com.qa.scenariohub.enums.CampaignStatus;
import com.qa.scenariohub.enums.Role;
import com.qa.scenariohub.enums.ValidationStatus;
import com.qa.scenariohub.repository.*;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.util.*;

@Service
@RequiredArgsConstructor
public class GeminiAIService {

    private static final Logger logger = LoggerFactory.getLogger(GeminiAIService.class);

    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;
    private final TestCampaignRepository testCampaignRepository;
    private final TestScenarioRepository testScenarioRepository;
    private final BugRepository bugRepository;
    private final TestCaseRepository testCaseRepository;

    @Value("${app.gemini.api-key}")
    private String apiKey;

    private final String apiUrl = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent";

    public boolean isConfigured() {
        return apiKey != null && !apiKey.trim().isEmpty();
    }

    /**
     * Genere une reponse contextuelle basee sur les donnees de l application.
     *
     * @param user         Utilisateur authentifie
     * @param question     Question posee par l utilisateur
     * @param extraContext Contexte supplementaire libre (optionnel)
     * @param projectId    ID de projet pour enrichir le contexte (optionnel, Solution 2)
     */
    public Map<String, Object> generateResponse(User user, String question, String extraContext, Long projectId) {
        Map<String, Object> result = new HashMap<>();
        try {
            if (!isConfigured()) {
                result.put("success", false);
                result.put("error", "L'API Key Gemini n'est pas configuree.");
                return result;
            }

            // Solution 1 : contexte enrichi selon le role
            String appContextString = getApplicationContextString(user);

            // Solution 2 : contexte supplementaire du projet selectionne
            String projectContext = "";
            if (projectId != null) {
                projectContext = buildProjectContext(projectId);
            }

            // Construire le prompt complet
            String prompt = buildPrompt(user, question, extraContext, appContextString, projectContext);

            // Preparer le payload JSON pour Gemini API
            Map<String, Object> requestBody = new HashMap<>();

            Map<String, Object> textPart = new HashMap<>();
            textPart.put("text", prompt);

            Map<String, Object> partContainer = new HashMap<>();
            partContainer.put("parts", Collections.singletonList(textPart));

            requestBody.put("contents", Collections.singletonList(partContainer));

            Map<String, Object> generationConfig = new HashMap<>();
            generationConfig.put("temperature", 0.7);
            generationConfig.put("maxOutputTokens", 1500);
            requestBody.put("generationConfig", generationConfig);

            // Effectuer l appel HTTP via WebClient
            WebClient webClient = WebClient.builder().build();
            Map responseMap = webClient.post()
                    .uri(apiUrl + "?key=" + apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(requestBody)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block();

            if (responseMap != null && responseMap.containsKey("candidates")) {
                List candidates = (List) responseMap.get("candidates");
                if (!candidates.isEmpty()) {
                    Map candidate = (Map) candidates.get(0);
                    Map contentMap = (Map) candidate.get("content");
                    List parts = (List) contentMap.get("parts");
                    if (!parts.isEmpty()) {
                        Map part = (Map) parts.get(0);
                        String text = (String) part.get("text");
                        result.put("success", true);
                        result.put("response", formatResponse(text));
                        return result;
                    }
                }
            }

            result.put("success", false);
            result.put("error", "Desole, je n'ai pas pu generer de reponse.");
        } catch (Exception e) {
            logger.error("Erreur lors de la generation de la reponse Gemini AI", e);
            result.put("success", false);
            result.put("error", "Une erreur technique est survenue : " + e.getMessage());
        }
        return result;
    }

    /**
     * Surcharge de compatibilite (sans projectId).
     */
    public Map<String, Object> generateResponse(User user, String question, String extraContext) {
        return generateResponse(user, question, extraContext, null);
    }

    // Solution 1 : Contexte enrichi par role

    private String getApplicationContextString(User user) {
        StringBuilder sb = new StringBuilder();
        sb.append("Role utilisateur: ").append(getRoleDisplayName(user.getRole())).append("\n");
        sb.append("Nom utilisateur: ").append(user.getName()).append("\n\n");
        sb.append("DONNEES DU SYSTEME:\n");

        if (user.isAdmin()) {
            buildAdminContext(sb);
        } else if (user.isManager()) {
            buildManagerContext(sb, user);
        } else {
            buildTesterContext(sb, user);
        }

        return sb.toString();
    }

    private void buildAdminContext(StringBuilder sb) {
        sb.append("- Total Projets: ").append(projectRepository.count()).append("\n");
        sb.append("- Total Utilisateurs: ").append(userRepository.count()).append("\n");
        sb.append("- Total Campagnes: ").append(testCampaignRepository.count()).append("\n");
        sb.append("- Total Scenarios: ").append(testScenarioRepository.count()).append("\n");
        sb.append("- Total Bugs: ").append(bugRepository.count()).append("\n");
        sb.append("- Campagnes Actives: ").append(testCampaignRepository.countByStatus(CampaignStatus.IN_PROGRESS)).append("\n");
        sb.append("- Scenarios en attente: ").append(testScenarioRepository.findByValidationStatus(ValidationStatus.PENDING).size()).append("\n");
        sb.append("- Administrateurs: ").append(userRepository.countByRole(Role.ADMIN)).append("\n");
        sb.append("- Managers: ").append(userRepository.countByRole(Role.MANAGER)).append("\n");
        sb.append("- Testeurs: ").append(userRepository.countByRole(Role.TESTEUR_JUNIOR)).append("\n");

        List<Project> projects = projectRepository.findAll();
        if (!projects.isEmpty()) {
            sb.append("\nPROJETS DE LA PLATEFORME (").append(Math.min(projects.size(), 10)).append(" premiers):\n");
            projects.stream().limit(10).forEach(p -> {
                sb.append("  - [").append(p.getId()).append("] ").append(p.getName())
                        .append(" (Statut: ").append(p.getStatus()).append(")\n");
                if (p.getDescription() != null && !p.getDescription().isBlank()) {
                    sb.append("    Description: ").append(truncate(p.getDescription(), 80)).append("\n");
                }
            });
        }

        List<Bug> criticalBugs = bugRepository.findCritical().stream()
                .filter(b -> b.getStatus() == BugStatus.OPEN || b.getStatus() == BugStatus.IN_PROGRESS)
                .limit(5)
                .toList();
        if (!criticalBugs.isEmpty()) {
            sb.append("\nBUGS CRITIQUES OUVERTS:\n");
            criticalBugs.forEach(b -> sb.append("  - [").append(b.getId()).append("] ")
                    .append(b.getTitle())
                    .append(" (Statut: ").append(b.getStatus()).append(")\n"));
        }
    }

    private void buildManagerContext(StringBuilder sb, User user) {
        List<Project> myProjects = projectRepository.findByCreatedBy(user.getId());
        sb.append("- Mes Projets: ").append(myProjects.size()).append("\n");
        sb.append("- Mes Campagnes creees: ").append(testCampaignRepository.countByCreatedBy(user.getId())).append("\n");
        sb.append("- Mes Scenarios crees: ").append(testScenarioRepository.countByCreatedBy(user.getId())).append("\n");

        if (!myProjects.isEmpty()) {
            sb.append("\nMES PROJETS DETAILLES:\n");
            myProjects.stream().limit(8).forEach(p -> {
                sb.append("  - [").append(p.getId()).append("] ").append(p.getName())
                        .append(" (Statut: ").append(p.getStatus()).append(")\n");
                if (p.getDescription() != null && !p.getDescription().isBlank()) {
                    sb.append("    Description: ").append(truncate(p.getDescription(), 100)).append("\n");
                }
                long scenarioCount = testScenarioRepository.countByProjectId(p.getId());
                long caseCount = testCaseRepository.countByProjectId(p.getId());
                sb.append("    Scenarios: ").append(scenarioCount)
                        .append(" | Cas de test: ").append(caseCount).append("\n");
            });
        }

        List<TestScenario> myScenarios = testScenarioRepository.findByCreatedBy(user.getId());
        if (!myScenarios.isEmpty()) {
            sb.append("\nMES SCENARIOS DETAILLES (").append(Math.min(myScenarios.size(), 10)).append(" premiers):\n");
            myScenarios.stream().limit(10).forEach(sc -> {
                sb.append("  - [").append(sc.getId()).append("] ").append(sc.getTitle())
                        .append(" (Statut: ").append(sc.getValidationStatus()).append(")\n");
                if (sc.getProject() != null) {
                    sb.append("    Projet: ").append(sc.getProject().getName()).append("\n");
                }
                if (!sc.getTestCases().isEmpty()) {
                    sb.append("    Cas de test (").append(sc.getTestCases().size()).append("):\n");
                    sc.getTestCases().stream().limit(5).forEach(tc ->
                            sb.append("      * [").append(tc.getId()).append("] ")
                                    .append(tc.getTitle())
                                    .append(" (").append(tc.getSteps().size()).append(" etapes)\n")
                    );
                }
            });
        }

        appendManagerBugs(sb, myProjects);
    }

    private void buildTesterContext(StringBuilder sb, User user) {
        List<TestScenario> myScenarios = testScenarioRepository.findByCreatedBy(user.getId());
        List<Bug> myReportedBugs = bugRepository.findByReportedBy(user.getId());
        List<Bug> myAssignedBugs = bugRepository.findByAssignedTo(user.getId());
        List<Project> myProjects = projectRepository.findByTesterId(user.getId());

        sb.append("- Mes Scenarios crees: ").append(myScenarios.size()).append("\n");
        sb.append("- Mes Bugs rapportes: ").append(myReportedBugs.size()).append("\n");
        sb.append("- Mes Bugs assignes: ").append(myAssignedBugs.size()).append("\n");
        sb.append("- Mes Projets assignes: ").append(myProjects.size()).append("\n");

        if (!myProjects.isEmpty()) {
            sb.append("\nMES PROJETS ASSIGNES:\n");
            myProjects.forEach(p -> {
                sb.append("  - [").append(p.getId()).append("] ").append(p.getName())
                        .append(" (Statut: ").append(p.getStatus()).append(")\n");
                if (p.getDescription() != null && !p.getDescription().isBlank()) {
                    sb.append("    Description: ").append(truncate(p.getDescription(), 100)).append("\n");
                }
            });
        }

        if (!myScenarios.isEmpty()) {
            sb.append("\nMES SCENARIOS DETAILLES (").append(Math.min(myScenarios.size(), 10)).append(" premiers):\n");
            myScenarios.stream().limit(10).forEach(sc -> {
                sb.append("  - [").append(sc.getId()).append("] ").append(sc.getTitle())
                        .append(" (Statut: ").append(sc.getValidationStatus()).append(")\n");
                if (sc.getProject() != null) {
                    sb.append("    Projet: ").append(sc.getProject().getName()).append("\n");
                }
                if (sc.getDescription() != null && !sc.getDescription().isBlank()) {
                    sb.append("    Description: ").append(truncate(sc.getDescription(), 80)).append("\n");
                }
                if (!sc.getTestCases().isEmpty()) {
                    sb.append("    Cas de test (").append(sc.getTestCases().size()).append("):\n");
                    sc.getTestCases().stream().limit(5).forEach(tc -> {
                        sb.append("      * [").append(tc.getId()).append("] ").append(tc.getTitle())
                                .append(" (").append(tc.getSteps().size()).append(" etapes)\n");
                        if (!tc.getSteps().isEmpty()) {
                            tc.getSteps().stream().limit(3).forEach(step ->
                                    sb.append("        ").append(step.getStepNumber())
                                            .append(". ").append(truncate(step.getAction(), 70)).append("\n")
                            );
                            if (tc.getSteps().size() > 3) {
                                sb.append("        ... et ").append(tc.getSteps().size() - 3).append(" autre(s) etape(s)\n");
                            }
                        }
                    });
                }
            });
        }

        if (!myReportedBugs.isEmpty()) {
            sb.append("\nMES BUGS RAPPORTES (").append(Math.min(myReportedBugs.size(), 8)).append(" premiers):\n");
            myReportedBugs.stream().limit(8).forEach(b -> {
                sb.append("  - [").append(b.getId()).append("] ").append(b.getTitle())
                        .append(" (Severite: ").append(b.getSeverity())
                        .append(", Priorite: ").append(b.getPriority())
                        .append(", Statut: ").append(b.getStatus()).append(")\n");
                if (b.getDescription() != null && !b.getDescription().isBlank()) {
                    sb.append("    Description: ").append(truncate(b.getDescription(), 100)).append("\n");
                }
            });
        }

        List<Bug> activeBugs = bugRepository.findActiveByAssignedTo(user.getId());
        if (!activeBugs.isEmpty()) {
            sb.append("\nBUGS ASSIGNES A MOI (actifs - ").append(activeBugs.size()).append("):\n");
            activeBugs.stream().limit(5).forEach(b ->
                    sb.append("  - [").append(b.getId()).append("] ").append(b.getTitle())
                            .append(" (Severite: ").append(b.getSeverity())
                            .append(", Statut: ").append(b.getStatus()).append(")\n")
            );
        }
    }

    // Solution 2 : Contexte complet d un projet specifique

    private String buildProjectContext(Long projectId) {
        Optional<Project> projectOpt = projectRepository.findByIdWithTesters(projectId);
        if (projectOpt.isEmpty()) {
            return "Projet introuvable (id=" + projectId + ").\n";
        }

        Project project = projectOpt.get();
        StringBuilder sb = new StringBuilder();
        sb.append("=== PROJET SELECTIONNE: ").append(project.getName()).append(" ===\n");
        sb.append("ID: ").append(project.getId()).append("\n");
        sb.append("Statut: ").append(project.getStatus()).append("\n");
        if (project.getDescription() != null && !project.getDescription().isBlank()) {
            sb.append("Description: ").append(project.getDescription()).append("\n");
        }
        if (project.getVersion() != null) {
            sb.append("Version: ").append(project.getVersion()).append("\n");
        }
        if (project.getStartDate() != null) {
            sb.append("Debut: ").append(project.getStartDate()).append("\n");
        }
        if (project.getEndDate() != null) {
            sb.append("Fin prevue: ").append(project.getEndDate()).append("\n");
        }

        Set<ProjectUser> members = project.getProjectUsers();
        if (!members.isEmpty()) {
            sb.append("\nEQUIPE DU PROJET:\n");
            members.forEach(pu -> {
                String userName = pu.getUser() != null ? pu.getUser().getName() : "Utilisateur #" + pu.getUserId();
                sb.append("  - ").append(userName).append(" (").append(pu.getRole()).append(")\n");
            });
        }

        List<TestScenario> scenarios = testScenarioRepository.findByProjectId(projectId);
        long totalCases = testCaseRepository.countByProjectId(projectId);
        sb.append("\nSTATISTIQUES:\n");
        sb.append("  - Scenarios: ").append(scenarios.size()).append("\n");
        sb.append("  - Cas de test total: ").append(totalCases).append("\n");

        if (!scenarios.isEmpty()) {
            sb.append("\nSCENARIOS DE TEST (").append(scenarios.size()).append("):\n");
            scenarios.forEach(sc -> {
                sb.append("  [").append(sc.getId()).append("] ").append(sc.getTitle())
                        .append(" [").append(sc.getValidationStatus()).append("]\n");
                if (sc.getDescription() != null && !sc.getDescription().isBlank()) {
                    sb.append("    Description: ").append(truncate(sc.getDescription(), 120)).append("\n");
                }
                if (sc.getModule() != null) {
                    sb.append("    Module: ").append(sc.getModule().getName()).append("\n");
                }

                if (!sc.getTestCases().isEmpty()) {
                    sb.append("    Cas de test (").append(sc.getTestCases().size()).append("):\n");
                    sc.getTestCases().forEach(tc -> {
                        sb.append("      - [").append(tc.getId()).append("] ").append(tc.getTitle()).append("\n");
                        if (tc.getDescription() != null && !tc.getDescription().isBlank()) {
                            sb.append("        Description: ").append(truncate(tc.getDescription(), 80)).append("\n");
                        }
                        if (tc.getPreconditions() != null && !tc.getPreconditions().isBlank()) {
                            sb.append("        Preconditions: ").append(truncate(tc.getPreconditions(), 80)).append("\n");
                        }
                        if (!tc.getSteps().isEmpty()) {
                            sb.append("        Etapes (").append(tc.getSteps().size()).append("):\n");
                            tc.getSteps().forEach(step -> {
                                sb.append("          ").append(step.getStepNumber())
                                        .append(". ").append(truncate(step.getAction(), 80)).append("\n");
                                if (step.getExpectedResult() != null && !step.getExpectedResult().isBlank()) {
                                    sb.append("             => ").append(truncate(step.getExpectedResult(), 60)).append("\n");
                                }
                            });
                        }
                        sb.append("        Resultat attendu: ").append(truncate(tc.getExpectedResult(), 80)).append("\n");
                    });
                } else {
                    sb.append("    (Aucun cas de test)\n");
                }
            });
        }

        List<Bug> projectBugs = bugRepository.findByProjectId(projectId);
        if (!projectBugs.isEmpty()) {
            sb.append("\nBUGS DU PROJET (").append(projectBugs.size()).append("):\n");
            projectBugs.stream().limit(15).forEach(b -> {
                sb.append("  - [").append(b.getId()).append("] ").append(b.getTitle())
                        .append(" [Severite: ").append(b.getSeverity())
                        .append(", Priorite: ").append(b.getPriority())
                        .append(", Statut: ").append(b.getStatus()).append("]\n");
                if (b.getDescription() != null && !b.getDescription().isBlank()) {
                    sb.append("    Description: ").append(truncate(b.getDescription(), 100)).append("\n");
                }
            });
            if (projectBugs.size() > 15) {
                sb.append("  ... et ").append(projectBugs.size() - 15).append(" autre(s) bug(s)\n");
            }
        }

        List<TestCampaign> campaigns = testCampaignRepository.findByProjectId(projectId);
        if (!campaigns.isEmpty()) {
            sb.append("\nCAMPAGNES DE TEST (").append(campaigns.size()).append("):\n");
            campaigns.forEach(c -> sb.append("  - [").append(c.getId()).append("] ").append(c.getName())
                    .append(" [").append(c.getStatus()).append("]\n"));
        }

        sb.append("======================\n");
        return sb.toString();
    }

    private void appendManagerBugs(StringBuilder sb, List<Project> myProjects) {
        if (myProjects.isEmpty()) return;
        List<Bug> allBugs = new ArrayList<>();
        myProjects.stream().limit(5).forEach(p -> allBugs.addAll(bugRepository.findByProjectId(p.getId())));
        if (!allBugs.isEmpty()) {
            sb.append("\nBUGS DANS MES PROJETS (").append(Math.min(allBugs.size(), 10)).append(" premiers):\n");
            allBugs.stream().limit(10).forEach(b ->
                    sb.append("  - [").append(b.getId()).append("] ").append(b.getTitle())
                            .append(" [Severite: ").append(b.getSeverity())
                            .append(", Statut: ").append(b.getStatus()).append("]\n")
            );
        }
    }

    private String buildPrompt(User user, String question, String extraContext,
                               String appContext, String projectContext) {
        String roleDesc = switch (user.getRole()) {
            case ADMIN -> "assistant IA pour un administrateur";
            case MANAGER -> "assistant IA pour un manager de projet QA";
            case TESTEUR_JUNIOR -> "assistant IA pour un testeur junior";
        };

        StringBuilder prompt = new StringBuilder();
        prompt.append("Vous etes un ").append(roleDesc)
                .append(" d'une application web de gestion de tests logiciels (QA-ScenarioHub).\n\n");

        prompt.append("CONTEXTE UTILISATEUR ET SYSTEME:\n").append(appContext).append("\n");

        if (!projectContext.isEmpty()) {
            prompt.append("CONTEXTE DU PROJET SELECTIONNE:\n").append(projectContext).append("\n");
        }

        if (extraContext != null && !extraContext.trim().isEmpty()) {
            prompt.append("CONTEXTE SUPPLEMENTAIRE:\n").append(extraContext).append("\n\n");
        }

        prompt.append("QUESTION DE L'UTILISATEUR:\n").append(question).append("\n\n");

        prompt.append("INSTRUCTIONS:\n");
        prompt.append("1. Repondez de maniere SPECIFIQUE en utilisant les donnees reelles fournies ci-dessus.\n");
        prompt.append("2. Citez les noms reels des projets, scenarios et bugs quand c'est pertinent.\n");
        prompt.append("3. Adaptez votre reponse au role de l'utilisateur.\n");
        prompt.append("4. Soyez precis et actionnable.\n");
        prompt.append("5. Repondez en francais.\n");
        prompt.append("6. Limitez votre reponse a 400 mots maximum.\n");
        prompt.append("7. Si vous generez des cas de test, basez-vous sur les scenarios existants.\n\n");

        return prompt.toString();
    }

    private String formatResponse(String text) {
        if (text == null) return "";
        return text.trim()
                .replaceAll("systeme de gestion de tests", "votre application de gestion de tests")
                .replaceAll("plateforme", "application")
                .replaceAll("outil", "application");
    }

    private String getRoleDisplayName(Role role) {
        return switch (role) {
            case ADMIN -> "Administrateur";
            case MANAGER -> "Manager";
            case TESTEUR_JUNIOR -> "Testeur Junior";
        };
    }

    private String truncate(String text, int maxLength) {
        if (text == null) return "";
        return text.length() <= maxLength ? text : text.substring(0, maxLength - 3) + "...";
    }

    public List<String> getSuggestions(Role role) {
        return switch (role) {
            case ADMIN -> Arrays.asList(
                    "Quelles sont les statistiques globales de l application ?",
                    "Comment puis-je gerer efficacement les utilisateurs ?",
                    "Quels sont les projets les plus actifs ?",
                    "Comment analyser les performances des equipes ?"
            );
            case MANAGER -> Arrays.asList(
                    "Quels bugs critiques y a-t-il dans mes projets ?",
                    "Genere des cas de test pour mon projet actuel",
                    "Comment prioriser mes scenarios de test ?",
                    "Quels scenarios sont encore en attente de validation ?"
            );
            case TESTEUR_JUNIOR -> Arrays.asList(
                    "Quels bugs m ont ete assignes ?",
                    "Comment ameliorer les etapes de mon scenario de test ?",
                    "Comment rapporter efficacement un bug ?",
                    "Genere des cas de test pour mon scenario actuel"
            );
        };
    }
}
