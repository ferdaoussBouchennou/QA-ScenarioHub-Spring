package com.qa.scenariohub.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${app.mail.enabled:false}")
    private boolean mailEnabled;

    public void sendPasswordResetEmail(String to, String resetUrl) {
        if (!mailEnabled || mailUsername == null || mailUsername.isBlank() || mailUsername.contains("your-email")) {
            log.warn("Mail non configuré — lien de réinitialisation pour {} : {}", to, resetUrl);
            return;
        }

        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(to);
        message.setSubject("QA-ScenarioHub — Réinitialisation du mot de passe");
        message.setText(
                "Bonjour,\n\n"
                        + "Vous avez demandé une réinitialisation de mot de passe.\n"
                        + "Cliquez sur le lien suivant (valide 60 minutes) :\n\n"
                        + resetUrl
                        + "\n\n"
                        + "Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.\n"
        );
        mailSender.send(message);
    }
}
