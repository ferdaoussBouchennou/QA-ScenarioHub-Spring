package com.qa.scenariohub.controller;

import com.qa.scenariohub.dto.request.ChangePasswordRequest;
import com.qa.scenariohub.dto.request.DeleteAccountRequest;
import com.qa.scenariohub.dto.request.ProfileUpdateRequest;
import com.qa.scenariohub.dto.response.ApiResponse;
import com.qa.scenariohub.dto.response.UserResponse;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.security.UserPrincipal;
import com.qa.scenariohub.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/profile")
@RequiredArgsConstructor
public class ProfileController {

    private final UserService userService;

    @GetMapping
    public ResponseEntity<ApiResponse<UserResponse>> getProfile(@AuthenticationPrincipal UserPrincipal principal) {
        User user = userService.findById(principal.getId());
        return ResponseEntity.ok(new ApiResponse<>(true, "Profil récupéré", UserResponse.from(user)));
    }

    @PutMapping
    public ResponseEntity<ApiResponse<UserResponse>> updateProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ProfileUpdateRequest request) {
        User updated = userService.updateProfile(principal.getId(), request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Profil mis à jour", UserResponse.from(updated)));
    }

    @PutMapping("/password")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ChangePasswordRequest request) {
        userService.changePassword(principal.getId(), request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Mot de passe mis à jour"));
    }

    @DeleteMapping
    public ResponseEntity<ApiResponse<Void>> deleteAccount(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody DeleteAccountRequest request) {
        userService.deleteAccount(principal.getId(), request.getPassword());
        return ResponseEntity.ok(new ApiResponse<>(true, "Compte supprimé avec succès"));
    }
}
