package com.qa.scenariohub.controller;

import com.qa.scenariohub.dto.request.ForgotPasswordRequest;
import com.qa.scenariohub.dto.request.LoginRequest;
import com.qa.scenariohub.dto.request.RegisterRequest;
import com.qa.scenariohub.dto.request.ResetPasswordRequest;
import com.qa.scenariohub.dto.request.ConfirmPasswordRequest;
import com.qa.scenariohub.dto.response.ApiResponse;
import com.qa.scenariohub.dto.response.AuthResponse;
import com.qa.scenariohub.dto.response.UserResponse;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.security.UserPrincipal;
import com.qa.scenariohub.service.AuthService;
import com.qa.scenariohub.service.EmailVerificationService;
import com.qa.scenariohub.service.PasswordResetService;
import com.qa.scenariohub.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final UserService userService;
    private final PasswordResetService passwordResetService;
    private final EmailVerificationService emailVerificationService;

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<UserResponse>> register(@Valid @RequestBody RegisterRequest request) {
        User user = authService.register(request);
        emailVerificationService.sendVerificationEmail(user);
        return ResponseEntity.ok(new ApiResponse<>(true, "Utilisateur créé avec succès !", UserResponse.from(user)));
    }

    @PostMapping("/email/verification-notification")
    public ResponseEntity<ApiResponse<Void>> resendVerification(
            @AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        emailVerificationService.sendVerificationEmail(user);
        return ResponseEntity.ok(new ApiResponse<>(true, "Lien de vérification envoyé."));
    }

    @GetMapping("/verify-email/{id}/{hash}")
    public ResponseEntity<ApiResponse<Void>> verifyEmail(@PathVariable Long id, @PathVariable String hash) {
        emailVerificationService.verifyEmail(id, hash);
        return ResponseEntity.ok(new ApiResponse<>(true, "Adresse e-mail vérifiée avec succès."));
    }

    @PostMapping("/confirm-password")
    public ResponseEntity<ApiResponse<Void>> confirmPassword(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ConfirmPasswordRequest request) {
        boolean isValid = authService.confirmPassword(principal.getId(), request.getPassword());
        if (!isValid) {
            return ResponseEntity.badRequest().body(new ApiResponse<>(false, "Mot de passe incorrect."));
        }
        return ResponseEntity.ok(new ApiResponse<>(true, "Mot de passe confirmé."));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse authResponse = authService.login(request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Connexion réussie !", authResponse));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserResponse>> getCurrentUser(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal == null) {
            return ResponseEntity.badRequest().body(new ApiResponse<>(false, "Non authentifié"));
        }
        User user = userService.findById(principal.getId());
        return ResponseEntity.ok(new ApiResponse<>(true, "Profil récupéré !", UserResponse.from(user)));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<ApiResponse<Void>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        passwordResetService.requestReset(request);
        return ResponseEntity.ok(new ApiResponse<>(
                true,
                "Si cette adresse existe, un e-mail de réinitialisation a été envoyé."
        ));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        passwordResetService.resetPassword(request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Mot de passe réinitialisé avec succès."));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout() {
        // En JWT stateless, la vraie déconnexion se fait côté client en supprimant le token.
        // Si on a une blacklist, on l'invalide ici. Pour l'équivalence avec Laravel,
        // nous renvoyons simplement un OK.
        return ResponseEntity.ok(new ApiResponse<>(true, "Déconnexion réussie."));
    }
}
