package com.qa.scenariohub.config;

import com.qa.scenariohub.entity.Bug;
import com.qa.scenariohub.entity.Project;
import com.qa.scenariohub.entity.TestCampaign;
import com.qa.scenariohub.entity.TestCase;
import com.qa.scenariohub.entity.TestExecution;
import com.qa.scenariohub.entity.TestScenario;
import com.qa.scenariohub.entity.TestStep;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.enums.BugPriority;
import com.qa.scenariohub.enums.BugSeverity;
import com.qa.scenariohub.enums.BugStatus;
import com.qa.scenariohub.enums.CampaignStatus;
import com.qa.scenariohub.enums.ExecutionStatus;
import com.qa.scenariohub.enums.ProjectStatus;
import com.qa.scenariohub.enums.Role;
import com.qa.scenariohub.enums.ValidationStatus;
import com.qa.scenariohub.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Données de démo identiques au DatabaseSeeder Laravel (admin@test.com / password).
 * S'exécute uniquement si la table users est vide.
 */
@Component
@Order(100)
@RequiredArgsConstructor
@Slf4j
public class DatabaseSeeder implements ApplicationRunner {

    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;
    private final ModuleRepository moduleRepository;
    private final TestScenarioRepository testScenarioRepository;
    private final TestCaseRepository testCaseRepository;
    private final TestStepRepository testStepRepository;
    private final TestCampaignRepository testCampaignRepository;
    private final TestExecutionRepository testExecutionRepository;
    private final BugRepository bugRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.count() > 0) {
            log.info("Base déjà peuplée — seed ignoré.");
            return;
        }
        log.info("Initialisation des données de démo QA-ScenarioHub…");
        seed();
        log.info("Seed terminé : {} utilisateurs, {} projets.", userRepository.count(), projectRepository.count());
    }

    private void seed() {
        String pwd = passwordEncoder.encode("password");
        LocalDateTime verified = LocalDateTime.now().minusDays(30);

        User admin = saveUser("Admin QA", "admin@test.com", pwd, Role.ADMIN, true, verified);
        User mgr1 = saveUser("Manager 1 - Ahmed Benali", "manager1@test.com", pwd, Role.MANAGER, true, verified);
        User mgr2 = saveUser("Manager 2 - Fatima Zahra", "manager2@test.com", pwd, Role.MANAGER, true, verified);
        User mgr3 = saveUser("Manager 3 - Mohamed Alami", "manager3@test.com", pwd, Role.MANAGER, true, verified);
        User t1 = saveUser("Testeur 1 - Sara Idrissi", "testeur1@test.com", pwd, Role.TESTEUR_JUNIOR, true, verified);
        User t2 = saveUser("Testeur 2 - Youssef Tazi", "testeur2@test.com", pwd, Role.TESTEUR_JUNIOR, true, verified);
        User t3 = saveUser("Testeur 3 - Aicha Benkirane", "testeur3@test.com", pwd, Role.TESTEUR_JUNIOR, true, verified);
        User t4 = saveUser("Testeur 4 - Omar Senhaji", "testeur4@test.com", pwd, Role.TESTEUR_JUNIOR, true, verified);
        User t5 = saveUser("Testeur 5 - Laila Amrani", "testeur5@test.com", pwd, Role.TESTEUR_JUNIOR, true, verified);
        saveUser("Testeur Inactif - Karim Fassi", "testeur.inactif@test.com", pwd, Role.TESTEUR_JUNIOR, false, verified);

        Project p1 = saveProject("Système de Gestion Bancaire",
                "Application web pour la gestion des comptes bancaires, transactions et clients.",
                mgr1.getId(), ProjectStatus.active, "2.1.0",
                LocalDate.of(2024, 1, 15), LocalDate.of(2024, 6, 30));
        Project p2 = saveProject("E-Commerce Marketplace",
                "Plateforme de commerce électronique multi-vendeurs.",
                mgr1.getId(), ProjectStatus.active, "1.5.2",
                LocalDate.of(2024, 2, 1), LocalDate.of(2024, 8, 15));
        Project p3 = saveProject("Application Mobile Santé",
                "Application mobile pour rendez-vous médicaux et téléconsultations.",
                mgr2.getId(), ProjectStatus.active, "3.0.0",
                LocalDate.of(2024, 3, 1), LocalDate.of(2024, 9, 30));
        Project p4 = saveProject("Système ERP Entreprise",
                "Solution ERP complète RH, comptabilité, inventaire et CRM.",
                mgr2.getId(), ProjectStatus.active, "4.2.1",
                LocalDate.of(2024, 1, 10), LocalDate.of(2024, 12, 31));
        Project p5 = saveProject("Plateforme E-Learning",
                "Plateforme d'apprentissage en ligne avec cours vidéo et quiz.",
                mgr3.getId(), ProjectStatus.active, "2.3.0",
                LocalDate.of(2024, 2, 15), LocalDate.of(2024, 10, 30));
        saveProject("Système de Réservation Hôtelière",
                "Application de réservation d'hôtels.",
                mgr3.getId(), ProjectStatus.inactive, "1.0.0",
                LocalDate.of(2023, 9, 1), LocalDate.of(2024, 1, 31));
        saveProject("Ancien Système CRM",
                "Ancien CRM remplacé par le module ERP.",
                mgr1.getId(), ProjectStatus.archived, "2.5.4",
                LocalDate.of(2023, 1, 1), LocalDate.of(2023, 12, 31));

        assignTesters(p1, t1, t2, t3);
        assignTesters(p2, t2, t3, t4);
        assignTesters(p3, t1, t4, t5);
        assignTesters(p4, t3, t5);
        assignTesters(p5, t1, t2, t5);

        com.qa.scenariohub.entity.Module m1 = saveModule("Gestion des Comptes", p1.getId());
        com.qa.scenariohub.entity.Module m2 = saveModule("Transactions", p1.getId());
        saveModule("Gestion Clients", p1.getId());
        com.qa.scenariohub.entity.Module m6 = saveModule("Panier et Commandes", p2.getId());
        com.qa.scenariohub.entity.Module m10 = saveModule("Rendez-vous", p3.getId());
        com.qa.scenariohub.entity.Module m13 = saveModule("Ressources Humaines", p4.getId());
        com.qa.scenariohub.entity.Module m17 = saveModule("Gestion des Cours", p5.getId());

        TestScenario s1 = saveScenario("Création de compte bancaire standard",
                "Test complet de la création d'un nouveau compte bancaire.",
                p1.getId(), m1.getId(), mgr1.getId(), ValidationStatus.VALIDATED, admin.getId());
        TestScenario s2 = saveScenario("Virement entre comptes internes",
                "Processus de virement entre deux comptes.",
                p1.getId(), m2.getId(), mgr1.getId(), ValidationStatus.VALIDATED, null);
        TestScenario s3 = saveScenario("Processus de commande complète",
                "Parcours client du panier à la confirmation.",
                p2.getId(), m6.getId(), mgr1.getId(), ValidationStatus.VALIDATED, admin.getId());
        TestScenario s4 = saveScenario("Prise de rendez-vous en ligne",
                "Réservation d'un créneau chez un médecin.",
                p3.getId(), m10.getId(), mgr2.getId(), ValidationStatus.VALIDATED, admin.getId());
        TestScenario s5 = saveScenario("Calcul automatique de la paie",
                "Génération des bulletins de paie.",
                p4.getId(), m13.getId(), mgr2.getId(), ValidationStatus.VALIDATED, null);
        TestScenario s6 = saveScenario("Création et publication d'un cours",
                "Upload de contenu vidéo et publication.",
                p5.getId(), m17.getId(), mgr3.getId(), ValidationStatus.VALIDATED, admin.getId());
        TestScenario sPending = saveScenario("Nouveau scénario en attente",
                "Scénario créé par un testeur junior.",
                p1.getId(), m1.getId(), t1.getId(), ValidationStatus.PENDING, null);
        saveScenario("Scénario rejeté - export PDF",
                "Export de relevé mensuel incomplet.",
                p1.getId(), m2.getId(), mgr1.getId(), ValidationStatus.REJECTED, admin.getId());

        TestCase tc1 = saveTestCase("Créer un compte courant", s1.getId(), mgr1.getId(),
                "Utilisateur non connecté", "Compte créé avec numéro unique");
        TestCase tc2 = saveTestCase("Effectuer un virement", s2.getId(), mgr1.getId(),
                "Deux comptes avec solde suffisant", "Virement enregistré");
        TestCase tc3 = saveTestCase("Commander un produit", s3.getId(), mgr1.getId(),
                "Produit en stock", "Commande confirmée");
        TestCase tc4 = saveTestCase("Réserver un RDV", s4.getId(), mgr2.getId(),
                "Médecin disponible", "RDV confirmé par email");
        TestCase tc5 = saveTestCase("Calculer la paie mensuelle", s5.getId(), mgr2.getId(),
                "Employés actifs", "Bulletins générés");
        saveTestCase("Publier un cours vidéo", s6.getId(), mgr3.getId(),
                "Manager connecté", "Cours visible aux apprenants");

        saveStep(tc1.getId(), 1, "Ouvrir le formulaire de création", "Formulaire affiché");
        saveStep(tc1.getId(), 2, "Remplir les champs obligatoires", "Validation OK");
        saveStep(tc1.getId(), 3, "Soumettre le formulaire", "Compte créé");
        saveStep(tc2.getId(), 1, "Sélectionner compte source et destination", "Comptes listés");
        saveStep(tc2.getId(), 2, "Saisir le montant et valider", "Virement effectué");
        saveStep(tc3.getId(), 1, "Ajouter au panier", "Article dans le panier");
        saveStep(tc3.getId(), 2, "Passer commande et payer", "Paiement accepté");

        TestCampaign c1 = saveCampaign("Campagne Bancaire Q1", p1.getId(), mgr1.getId(),
                CampaignStatus.IN_PROGRESS, LocalDate.now().minusDays(10), LocalDate.now().plusDays(20));
        TestCampaign c2 = saveCampaign("Campagne E-Commerce Sprint 3", p2.getId(), mgr1.getId(),
                CampaignStatus.IN_PROGRESS, LocalDate.now().minusDays(5), LocalDate.now().plusDays(25));
        TestCampaign c3 = saveCampaign("Campagne Santé Mobile", p3.getId(), mgr2.getId(),
                CampaignStatus.PLANNED, LocalDate.now().plusDays(3), LocalDate.now().plusDays(30));
        TestCampaign c4 = saveCampaign("Campagne ERP Paie", p4.getId(), mgr2.getId(),
                CampaignStatus.COMPLETED, LocalDate.now().minusDays(60), LocalDate.now().minusDays(5));
        saveCampaign("Campagne E-Learning Beta", p5.getId(), mgr3.getId(),
                CampaignStatus.PLANNED, LocalDate.now().plusDays(7), LocalDate.now().plusDays(45));

        linkCampaignCases(c1, tc1, tc2);
        linkCampaignCases(c2, tc3);
        linkCampaignCases(c4, tc5);
        assignCampaignTesters(c1, t1, t2);
        assignCampaignTesters(c2, t3, t4);
        assignCampaignTesters(c4, t3, t5);

        LocalDateTime now = LocalDateTime.now();
        TestExecution ex1 = saveExecution(tc1.getId(), c1.getId(), t1.getId(), ExecutionStatus.PASSED, now.minusDays(2));
        TestExecution ex2 = saveExecution(tc2.getId(), c1.getId(), t2.getId(), ExecutionStatus.FAILED, now.minusDays(1));
        TestExecution ex3 = saveExecution(tc3.getId(), c2.getId(), t3.getId(), ExecutionStatus.PASSED, now.minusHours(12));
        TestExecution ex4 = saveExecution(tc4.getId(), null, t4.getId(), ExecutionStatus.BLOCKED, now.minusDays(3));
        saveExecution(tc5.getId(), c4.getId(), t3.getId(), ExecutionStatus.PASSED, now.minusDays(15));
        saveExecution(tc1.getId(), c1.getId(), t1.getId(), ExecutionStatus.SKIPPED, now.minusDays(5));

        saveBug("Erreur validation IBAN", "Le champ IBAN accepte des valeurs invalides.",
                BugSeverity.HIGH, BugPriority.HIGH, BugStatus.OPEN,
                tc1.getId(), ex1.getId(), c1.getId(), s1.getId(), t1.getId(), mgr1.getId());
        saveBug("Virement double débit", "Le solde est débité deux fois.",
                BugSeverity.CRITICAL, BugPriority.URGENT, BugStatus.IN_PROGRESS,
                tc2.getId(), ex2.getId(), c1.getId(), s2.getId(), t2.getId(), mgr1.getId());
        saveBug("Panier vide après connexion", "Les articles disparaissent.",
                BugSeverity.MEDIUM, BugPriority.MEDIUM, BugStatus.OPEN,
                tc3.getId(), ex3.getId(), c2.getId(), s3.getId(), t3.getId(), mgr1.getId());
        saveBug("Email confirmation RDV manquant", "Pas d'email envoyé.",
                BugSeverity.LOW, BugPriority.LOW, BugStatus.RESOLVED,
                tc4.getId(), ex4.getId(), null, s4.getId(), t4.getId(), mgr2.getId());
        saveBug("Export PDF corrompu", "Fichier illisible.",
                BugSeverity.HIGH, BugPriority.MEDIUM, BugStatus.OPEN,
                null, null, null, sPending.getId(), t1.getId(), mgr1.getId());
    }

    private User saveUser(String name, String email, String pwd, Role role, boolean active, LocalDateTime verified) {
        return userRepository.save(User.builder()
                .name(name)
                .email(email)
                .password(pwd)
                .role(role)
                .isActive(active)
                .emailVerifiedAt(verified)
                .build());
    }

    private Project saveProject(String name, String desc, Long createdBy, ProjectStatus status,
                                String version, LocalDate start, LocalDate end) {
        return projectRepository.save(Project.builder()
                .name(name)
                .description(desc)
                .createdBy(createdBy)
                .status(status)
                .version(version)
                .startDate(start)
                .endDate(end)
                .build());
    }

    private void assignTesters(Project project, User... testers) {
        Set<User> set = new HashSet<>(project.getTesters());
        set.addAll(List.of(testers));
        project.setTesters(set);
        projectRepository.save(project);
    }

    private com.qa.scenariohub.entity.Module saveModule(String name, Long projectId) {
        return moduleRepository.save(com.qa.scenariohub.entity.Module.builder().name(name).projectId(projectId).build());
    }

    private TestScenario saveScenario(String title, String desc, Long projectId, Long moduleId,
                                      Long createdBy, ValidationStatus status, Long validatedBy) {
        return testScenarioRepository.save(TestScenario.builder()
                .title(title)
                .description(desc)
                .projectId(projectId)
                .moduleId(moduleId)
                .createdBy(createdBy)
                .validationStatus(status)
                .validatedBy(validatedBy)
                .validatedAt(validatedBy != null ? LocalDateTime.now().minusDays(3) : null)
                .rejectionReason(status == ValidationStatus.REJECTED ? "Manque de détails sur les critères." : null)
                .build());
    }

    private TestCase saveTestCase(String title, Long scenarioId, Long createdBy,
                                  String preconditions, String expected) {
        return testCaseRepository.save(TestCase.builder()
                .title(title)
                .testScenarioId(scenarioId)
                .createdBy(createdBy)
                .preconditions(preconditions)
                .expectedResult(expected)
                .build());
    }

    private void saveStep(Long testCaseId, int num, String action, String expected) {
        testStepRepository.save(TestStep.builder()
                .testCaseId(testCaseId)
                .stepNumber(num)
                .action(action)
                .expectedResult(expected)
                .build());
    }

    private TestCampaign saveCampaign(String name, Long projectId, Long createdBy,
                                      CampaignStatus status, LocalDate start, LocalDate end) {
        TestCampaign c = TestCampaign.builder()
                .name(name)
                .projectId(projectId)
                .createdBy(createdBy)
                .status(status)
                .startDate(start)
                .endDate(end)
                .build();
        if (status == CampaignStatus.IN_PROGRESS) {
            c.setStartedAt(LocalDateTime.now().minusDays(7));
        }
        if (status == CampaignStatus.COMPLETED) {
            c.setStartedAt(LocalDateTime.now().minusDays(60));
            c.setCompletedAt(LocalDateTime.now().minusDays(5));
        }
        return testCampaignRepository.save(c);
    }

    private void linkCampaignCases(TestCampaign campaign, TestCase... cases) {
        Set<TestCase> set = new HashSet<>(campaign.getTestCases());
        set.addAll(List.of(cases));
        campaign.setTestCases(set);
        testCampaignRepository.save(campaign);
    }

    private void assignCampaignTesters(TestCampaign campaign, User... testers) {
        Set<User> set = new HashSet<>(campaign.getTesters());
        set.addAll(List.of(testers));
        campaign.setTesters(set);
        testCampaignRepository.save(campaign);
    }

    private TestExecution saveExecution(Long testCaseId, Long campaignId, Long executedBy,
                                        ExecutionStatus status, LocalDateTime executedAt) {
        return testExecutionRepository.save(TestExecution.builder()
                .testCaseId(testCaseId)
                .campaignId(campaignId)
                .executedBy(executedBy)
                .executedAt(executedAt)
                .status(status)
                .notes("Exécution de démo")
                .executionTime(120)
                .environmentInfo("Chrome 120 / Windows 10")
                .build());
    }

    private void saveBug(String title, String desc, BugSeverity severity, BugPriority priority,
                         BugStatus status, Long testCaseId, Long executionId, Long campaignId,
                         Long scenarioId, Long reportedBy, Long assignedTo) {
        bugRepository.save(Bug.builder()
                .title(title)
                .description(desc)
                .severity(severity)
                .priority(priority)
                .status(status)
                .testCaseId(testCaseId)
                .testExecutionId(executionId)
                .campaignId(campaignId)
                .scenarioId(scenarioId)
                .reportedBy(reportedBy)
                .assignedTo(assignedTo)
                .build());
    }
}
