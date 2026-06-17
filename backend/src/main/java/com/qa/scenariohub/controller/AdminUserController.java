package com.qa.scenariohub.controller;

import com.qa.scenariohub.dto.request.AdminUserRequest;
import com.qa.scenariohub.dto.response.ApiResponse;
import com.qa.scenariohub.dto.response.UserResponse;
import com.qa.scenariohub.entity.User;
import com.qa.scenariohub.enums.Role;
import com.qa.scenariohub.security.UserPrincipal;
import com.qa.scenariohub.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminUserController {

    private final UserService userService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<UserResponse>>> listUsers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) Boolean active) {
        List<UserResponse> users = userService.findAllFiltered(search, role, active).stream()
                .map(UserResponse::from)
                .toList();
        return ResponseEntity.ok(new ApiResponse<>(true, "Utilisateurs récupérés avec succès", users));
    }

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<Map<String, Object>>> userStats() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("totalUsers", userService.findAll().size());
        stats.put("managerCount", userService.findAll().stream().filter(u -> u.getRole() == Role.MANAGER).count());
        stats.put("testerCount", userService.findAll().stream().filter(u -> u.getRole() == Role.TESTEUR_JUNIOR).count());
        stats.put("adminCount", userService.findAll().stream().filter(u -> u.getRole() == Role.ADMIN).count());
        java.time.LocalDateTime monthStart = java.time.LocalDateTime.now().withDayOfMonth(1).withHour(0).withMinute(0).withSecond(0).withNano(0);
        stats.put("newUsersThisMonth", userService.findAll().stream()
                .filter(u -> u.getCreatedAt() != null && !u.getCreatedAt().isBefore(monthStart))
                .count());
        return ResponseEntity.ok(new ApiResponse<>(true, "Statistiques utilisateurs", stats));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UserResponse>> getUser(@PathVariable Long id) {
        User user = userService.findById(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Utilisateur trouvé", UserResponse.from(user)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<UserResponse>> createUser(@Valid @RequestBody AdminUserRequest request) {
        User created = userService.createByAdmin(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new ApiResponse<>(true, "Utilisateur créé avec succès", UserResponse.from(created)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<UserResponse>> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody AdminUserRequest request,
            @AuthenticationPrincipal UserPrincipal principal) {
        User updated = userService.updateByAdmin(id, request, principal.getId());
        return ResponseEntity.ok(new ApiResponse<>(true, "Utilisateur mis à jour avec succès", UserResponse.from(updated)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteUser(
            @PathVariable Long id,
            @AuthenticationPrincipal UserPrincipal principal) {
        userService.deleteByAdmin(id, principal.getId());
        return ResponseEntity.ok(new ApiResponse<>(true, "Utilisateur supprimé avec succès"));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<UserResponse>> toggleStatus(
            @PathVariable Long id,
            @RequestParam boolean active,
            @AuthenticationPrincipal UserPrincipal principal) {
        User updated = userService.updateStatus(id, active, principal.getId());
        String msg = active ? "Utilisateur activé avec succès" : "Utilisateur désactivé avec succès";
        return ResponseEntity.ok(new ApiResponse<>(true, msg, UserResponse.from(updated)));
    }
}
