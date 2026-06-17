package com.qa.scenariohub.service;

import com.qa.scenariohub.entity.User;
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

    @Value("${app.gemini.api-key}")
    private String apiKey;

    private final String apiUrl = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent";

    public boolean isConfigured() {
        return apiKey != null && !apiKey.trim().isEmpty();
    }

    /**
     * Génère une réponse contextuelle basée sur les données de l'application
     */
    public Map<String, Object> generateResponse(User user, String question, String extraContext) {
        Map<String, Object> result = new HashMap<>();
        try {
            if (!isConfigured()) {
                result.put("success", false);
                result.put("error", "L'API Key Gemini n'est pas configurée.");
                return result;
            }

            // Récupérer le contexte de l'application selon le rôle
            String appContextString = getApplicationContextString(user);

            // Construire le prompt
            String prompt = buildPrompt(user, question, extraContext, appContextString);

            // Préparer le payload JSON pour Gemini API
            Map<String, Object> requestBody = new HashMap<>();
            
            Map<String, Object> textPart = new HashMap<>();
            textPart.put("text", prompt);
            
            Map<String, Object> partContainer = new HashMap<>();
            partContainer.put("parts", Collections.singletonList(textPart));
            
            requestBody.put("contents", Collections.singletonList(partContainer));

            Map<String, Object> generationConfig = new HashMap<>();
            generationConfig.put("temperature", 0.7);
            generationConfig.put("maxOutputTokens", 1000);
            requestBody.put("generationConfig", generationConfig);

            // Effectuer l'appel HTTP via WebClient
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
            result.put("error", "Désolé, je n'ai pas pu générer de réponse.");
        } catch (Exception e) {
            logger.error("Erreur lors de la génération de la réponse Gemini AI", e);
            result.put("success", false);
            result.put("error", "Une erreur technique est survenue : " + e.getMessage());
        }
        return result;
    }

    private String getApplicationContextString(User user) {
        StringBuilder sb = new StringBuilder();
        sb.append("Rôle utilisateur: ").append(getRoleDisplayName(user.getRole())).append("\n");
        sb.append("Nom utilisateur: ").append(user.getName()).append("\n\n");

        sb.append("DONNÉES DU SYSTÈME:\n");

        if (user.isAdmin()) {
            sb.append("- Total Projets: ").append(projectRepository.count()).append("\n");
            sb.append("- Total Utilisateurs: ").append(userRepository.count()).append("\n");
            sb.append("- Total Campagnes: ").append(testCampaignRepository.count()).append("\n");
            sb.append("- Total Scénarios: ").append(testScenarioRepository.count()).append("\n");
            sb.append("- Total Bugs: ").append(bugRepository.count()).append("\n");
            sb.append("- Campagnes Actives: ").append(testCampaignRepository.countByStatus(CampaignStatus.IN_PROGRESS)).append("\n");
            sb.append("- Scénarios en attente: ").append(testScenarioRepository.findByValidationStatus(ValidationStatus.PENDING).size()).append("\n");
            sb.append("- Administrateurs: ").append(userRepository.countByRole(Role.ADMIN)).append("\n");
            sb.append("- Managers: ").append(userRepository.countByRole(Role.MANAGER)).append("\n");
            sb.append("- Testeurs: ").append(userRepository.countByRole(Role.TESTEUR_JUNIOR)).append("\n");
        } else if (user.isManager()) {
            long myProjects = projectRepository.countByCreatedBy(user.getId());
            sb.append("- Mes Projets: ").append(myProjects).append("\n");
            sb.append("- Mes Campagnes créées: ").append(testCampaignRepository.countByCreatedBy(user.getId())).append("\n");
            sb.append("- Mes Scénarios créés: ").append(testScenarioRepository.countByCreatedBy(user.getId())).append("\n");
        } else {
            sb.append("- Mes Scénarios créés: ").append(testScenarioRepository.countByCreatedBy(user.getId())).append("\n");
            sb.append("- Mes Bugs rapportés: ").append(bugRepository.countByReportedBy(user.getId())).append("\n");
            sb.append("- Mes Bugs assignés: ").append(bugRepository.countByAssignedTo(user.getId())).append("\n");
        }

        return sb.toString();
    }

    private String buildPrompt(User user, String question, String extraContext, String appContext) {
        String roleDesc = switch (user.getRole()) {
            case ADMIN -> "assistant IA pour un administrateur";
            case MANAGER -> "assistant IA pour un manager de projet QA";
            case TESTEUR_JUNIOR -> "assistant IA pour un testeur junior";
        };

        StringBuilder prompt = new StringBuilder();
        prompt.append("Vous êtes un ").append(roleDesc).append(" d'une application web de gestion de tests logiciels (QA-ScenarioHub).\n\n");
        prompt.append("CONTEXTE APPLICATIF:\n").append(appContext).append("\n");
        
        if (extraContext != null && !extraContext.trim().isEmpty()) {
            prompt.append("CONTEXTE SUPPLÉMENTAIRE:\n").append(extraContext).append("\n\n");
        }
        
        prompt.append("QUESTION DE L'UTILISATEUR:\n").append(question).append("\n\n");
        
        prompt.append("INSTRUCTIONS:\n");
        prompt.append("1. Répondez de manière spécifique à cette application de gestion de tests.\n");
        prompt.append("2. Utilisez les données contextuelles fournies.\n");
        prompt.append("3. Adaptez votre réponse au rôle de l'utilisateur.\n");
        prompt.append("4. Soyez précis et actionnable.\n");
        prompt.append("5. Répondez en français.\n");
        prompt.append("6. Limitez votre réponse à 300 mots maximum.\n\n");
        
        return prompt.toString();
    }

    private String formatResponse(String text) {
        if (text == null) return "";
        return text.trim()
                .replaceAll("système de gestion de tests", "votre application de gestion de tests")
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

    public List<String> getSuggestions(Role role) {
        return switch (role) {
            case ADMIN -> Arrays.asList(
                    "Quelles sont les statistiques globales de l'application ?",
                    "Comment puis-je gérer efficacement les utilisateurs ?",
                    "Quels sont les projets les plus actifs ?",
                    "Comment analyser les performances des équipes ?"
            );
            case MANAGER -> Arrays.asList(
                    "Comment organiser mes campagnes de test ?",
                    "Quelles sont les performances de mon équipe ?",
                    "Comment prioriser mes scénarios de test ?",
                    "Quels sont les bugs critiques dans mes projets ?"
            );
            case TESTEUR_JUNIOR -> Arrays.asList(
                    "Comment créer un bon scénario de test ?",
                    "Quelles sont mes tâches en attente ?",
                    "Comment rapporter efficacement un bug ?",
                    "Comment améliorer mes compétences en test ?"
            );
        };
    }
}
