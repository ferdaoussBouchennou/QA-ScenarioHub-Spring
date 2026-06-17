package com.qa.scenariohub.service;

import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.exception.ResourceNotFoundException;
import com.qa.scenariohub.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class EmailVerificationService {

    private static final Logger log = LoggerFactory.getLogger(EmailVerificationService.class);

    private final UserRepository userRepository;

    public void sendVerificationEmail(User user) {
        if (user.getEmailVerifiedAt() != null) {
            return;
        }
        String hash = UUID.randomUUID().toString();
        user.setRememberToken(hash);
        userRepository.save(user);
        log.info("Lien de vérification (dev) pour {} : /verify-email/{}/{}", user.getEmail(), user.getId(), hash);
    }

    public void verifyEmail(Long id, String hash) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur", "id", id.toString()));
        if (!hash.equals(user.getRememberToken())) {
            throw new IllegalArgumentException("Hash de vérification invalide.");
        }
        user.setEmailVerifiedAt(LocalDateTime.now());
        user.setRememberToken(null);
        userRepository.save(user);
    }
}
