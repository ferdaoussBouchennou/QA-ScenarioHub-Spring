package com.qa.scenariohub.service;

import com.qa.scenariohub.dto.request.LoginRequest;
import com.qa.scenariohub.dto.request.RegisterRequest;
import com.qa.scenariohub.dto.response.AuthResponse;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.enums.Role;
import com.qa.scenariohub.exception.AccessDeniedException;
import com.qa.scenariohub.repository.UserRepository;
import com.qa.scenariohub.security.JwtTokenProvider;
import com.qa.scenariohub.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final AuthenticationManager authenticationManager;

    public User register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new IllegalArgumentException("Un utilisateur avec cet e-mail existe déjà.");
        }

        User user = User.builder()
                .name(request.getName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(request.getRole() != null ? request.getRole() : Role.TESTEUR_JUNIOR)
                .isActive(true)
                .build();

        return userRepository.save(user);
    }

    public AuthResponse login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail(),
                        request.getPassword()
                )
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = tokenProvider.generateToken(authentication);

        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        User user = userRepository.findByEmail(principal.getEmail())
                .orElseThrow(() -> new IllegalArgumentException("Utilisateur introuvable après authentification"));

        if (!user.getIsActive()) {
            throw new AccessDeniedException("Votre compte a été désactivé.");
        }

        return new AuthResponse(
                jwt,
                user.getEmail(),
                user.getName(),
                user.getRole().name()
        );
    }
    public boolean confirmPassword(Long userId, String password) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("Utilisateur introuvable"));
        return passwordEncoder.matches(password, user.getPassword());
    }
}
