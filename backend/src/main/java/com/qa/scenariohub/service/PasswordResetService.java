package com.qa.scenariohub.service;

import com.qa.scenariohub.dto.request.ForgotPasswordRequest;
import com.qa.scenariohub.dto.request.ResetPasswordRequest;
import com.qa.scenariohub.entity.PasswordResetToken;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.repository.PasswordResetTokenRepository;
import com.qa.scenariohub.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class PasswordResetService {

    private static final int TOKEN_VALIDITY_MINUTES = 60;

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    @Value("${app.frontend.url:http://localhost:5173}")
    private String frontendUrl;

    public void requestReset(ForgotPasswordRequest request) {
        Optional<User> userOpt = userRepository.findByEmail(request.getEmail().toLowerCase().trim());
        if (userOpt.isEmpty()) {
            return;
        }

        User user = userOpt.get();
        String plainToken = UUID.randomUUID().toString();
        String hashedToken = passwordEncoder.encode(plainToken);

        PasswordResetToken resetToken = PasswordResetToken.builder()
                .email(user.getEmail())
                .token(hashedToken)
                .createdAt(LocalDateTime.now())
                .build();

        tokenRepository.save(resetToken);

        String resetUrl = frontendUrl + "/reset-password?token=" + plainToken + "&email=" + user.getEmail();
        emailService.sendPasswordResetEmail(user.getEmail(), resetUrl);
    }

    public void resetPassword(ResetPasswordRequest request) {
        if (!request.getPassword().equals(request.getPasswordConfirmation())) {
            throw new IllegalArgumentException("Les mots de passe ne correspondent pas.");
        }

        String email = request.getEmail().toLowerCase().trim();
        PasswordResetToken stored = tokenRepository.findById(email)
                .orElseThrow(() -> new IllegalArgumentException("Jeton de réinitialisation invalide ou expiré."));

        if (stored.getCreatedAt() == null
                || stored.getCreatedAt().isBefore(LocalDateTime.now().minusMinutes(TOKEN_VALIDITY_MINUTES))) {
            tokenRepository.delete(stored);
            throw new IllegalArgumentException("Jeton de réinitialisation expiré.");
        }

        if (!passwordEncoder.matches(request.getToken(), stored.getToken())) {
            throw new IllegalArgumentException("Jeton de réinitialisation invalide.");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Utilisateur introuvable."));

        user.setPassword(passwordEncoder.encode(request.getPassword()));
        userRepository.save(user);
        tokenRepository.delete(stored);
    }
}
