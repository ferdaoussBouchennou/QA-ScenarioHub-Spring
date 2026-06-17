package com.qa.scenariohub.service;

import com.qa.scenariohub.dto.request.AdminUserRequest;
import com.qa.scenariohub.dto.request.ChangePasswordRequest;
import com.qa.scenariohub.dto.request.ProfileUpdateRequest;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.enums.Role;
import com.qa.scenariohub.exception.AccessDeniedException;
import com.qa.scenariohub.exception.ResourceNotFoundException;
import com.qa.scenariohub.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public User findById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
    }

    @Transactional(readOnly = true)
    public User findByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));
    }

    @Transactional(readOnly = true)
    public List<User> findAll() {
        return userRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<User> findAllFiltered(String search, Role role, Boolean active) {
        return userRepository.findAll().stream()
                .filter(u -> search == null || search.isBlank()
                        || u.getName().toLowerCase().contains(search.toLowerCase())
                        || u.getEmail().toLowerCase().contains(search.toLowerCase()))
                .filter(u -> role == null || u.getRole() == role)
                .filter(u -> active == null || u.getIsActive().equals(active))
                .sorted(Comparator.comparing(User::getName))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<User> findActiveUsers() {
        return userRepository.findByIsActiveTrue();
    }

    public User createByAdmin(AdminUserRequest request) {
        validatePasswordConfirmation(request.getPassword(), request.getPasswordConfirmation(), true);
        if (userRepository.existsByEmail(request.getEmail().toLowerCase().trim())) {
            throw new IllegalArgumentException("Un utilisateur avec cet e-mail existe déjà.");
        }

        User user = User.builder()
                .name(request.getName())
                .email(request.getEmail().toLowerCase().trim())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(request.getRole())
                .isActive(request.getIsActive() != null ? request.getIsActive() : true)
                .build();

        return userRepository.save(user);
    }

    public User updateByAdmin(Long id, AdminUserRequest request, Long currentUserId) {
        User user = findById(id);

        if (userRepository.existsByEmail(request.getEmail().toLowerCase().trim())
                && !user.getEmail().equalsIgnoreCase(request.getEmail().trim())) {
            throw new IllegalArgumentException("Un utilisateur avec cet e-mail existe déjà.");
        }

        user.setName(request.getName());
        user.setEmail(request.getEmail().toLowerCase().trim());
        user.setRole(request.getRole());
        if (request.getIsActive() != null) {
            if (id.equals(currentUserId) && !request.getIsActive()) {
                throw new IllegalArgumentException("Vous ne pouvez pas désactiver votre propre compte.");
            }
            user.setIsActive(request.getIsActive());
        }

        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            validatePasswordConfirmation(request.getPassword(), request.getPasswordConfirmation(), false);
            user.setPassword(passwordEncoder.encode(request.getPassword()));
        }

        return userRepository.save(user);
    }

    public void deleteByAdmin(Long id, Long currentUserId) {
        User user = findById(id);

        if (id.equals(currentUserId)) {
            throw new IllegalArgumentException("Vous ne pouvez pas supprimer votre propre compte.");
        }

        if (user.getRole() == Role.ADMIN && userRepository.countByRole(Role.ADMIN) <= 1) {
            throw new IllegalArgumentException("Impossible de supprimer le dernier administrateur.");
        }

        userRepository.delete(user);
    }

    public User updateStatus(Long id, boolean active, Long currentUserId) {
        if (id.equals(currentUserId) && !active) {
            throw new IllegalArgumentException("Vous ne pouvez pas modifier le statut de votre propre compte.");
        }
        User user = findById(id);
        user.setIsActive(active);
        return userRepository.save(user);
    }

    public User updateProfile(Long userId, ProfileUpdateRequest request) {
        User user = findById(userId);

        if (userRepository.existsByEmail(request.getEmail().toLowerCase().trim())
                && !user.getEmail().equalsIgnoreCase(request.getEmail().trim())) {
            throw new IllegalArgumentException("Un utilisateur avec cet e-mail existe déjà.");
        }

        user.setName(request.getName());
        if (!user.getEmail().equalsIgnoreCase(request.getEmail().trim())) {
            user.setEmail(request.getEmail().toLowerCase().trim());
            user.setEmailVerifiedAt(null);
        }

        return userRepository.save(user);
    }

    public void changePassword(Long userId, ChangePasswordRequest request) {
        if (!request.getPassword().equals(request.getPasswordConfirmation())) {
            throw new IllegalArgumentException("Les mots de passe ne correspondent pas.");
        }

        User user = findById(userId);
        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new AccessDeniedException("Le mot de passe actuel est incorrect.");
        }

        user.setPassword(passwordEncoder.encode(request.getPassword()));
        userRepository.save(user);
    }

    public void deleteAccount(Long userId, String password) {
        User user = findById(userId);

        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new AccessDeniedException("Mot de passe incorrect.");
        }

        if (user.getRole() == Role.ADMIN && userRepository.countByRole(Role.ADMIN) <= 1) {
            throw new IllegalArgumentException("Impossible de supprimer le dernier administrateur.");
        }

        userRepository.delete(user);
    }

    private void validatePasswordConfirmation(String password, String confirmation, boolean required) {
        if (required && (password == null || password.isBlank())) {
            throw new IllegalArgumentException("Le mot de passe est obligatoire.");
        }
        if (password != null && !password.isBlank()) {
            if (confirmation == null || !password.equals(confirmation)) {
                throw new IllegalArgumentException("La confirmation du mot de passe ne correspond pas.");
            }
        }
    }
}
