package com.qa.scenariohub.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.qa.scenariohub.converter.RoleAttributeConverter;
import com.qa.scenariohub.enums.Role;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "users")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String email;

    @JsonIgnore
    @Column(nullable = false)
    private String password;

    @Convert(converter = RoleAttributeConverter.class)
    @Column(nullable = false)
    @Builder.Default
    private Role role = Role.TESTEUR_JUNIOR;

    @Column(name = "is_active")
    @Builder.Default
    private Boolean isActive = true;

    @Column(name = "email_verified_at")
    private LocalDateTime emailVerifiedAt;

    @Column(name = "remember_token")
    private String rememberToken;

    @CreatedDate
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // ─── Relations (ignorées en JSON pour éviter les références circulaires) ───
    @JsonIgnore
    @ManyToMany
    @JoinTable(
        name = "project_user",
        joinColumns = @JoinColumn(name = "user_id"),
        inverseJoinColumns = @JoinColumn(name = "project_id")
    )
    @Builder.Default
    private Set<Project> projects = new HashSet<>();

    @JsonIgnore
    @OneToMany(mappedBy = "creator", cascade = CascadeType.ALL, orphanRemoval = false)
    @Builder.Default
    private Set<Project> ownedProjects = new HashSet<>();

    @JsonIgnore
    @OneToMany(mappedBy = "executor")
    @Builder.Default
    private Set<TestExecution> executedTests = new HashSet<>();

    @JsonIgnore
    @OneToMany(mappedBy = "reporter")
    @Builder.Default
    private Set<Bug> reportedBugs = new HashSet<>();

    @JsonIgnore
    @OneToMany(mappedBy = "assignee")
    @Builder.Default
    private Set<Bug> assignedBugs = new HashSet<>();

    @JsonIgnore
    @OneToMany(mappedBy = "resolver")
    @Builder.Default
    private Set<Bug> resolvedBugs = new HashSet<>();

    @JsonIgnore
    @ManyToMany(mappedBy = "testers")
    @Builder.Default
    private Set<TestCampaign> assignedCampaigns = new HashSet<>();

    // ─── Méthodes utilitaires ─────────────────────────────────
    public boolean isAdmin() {
        return this.role == Role.ADMIN;
    }

    public boolean isManager() {
        return this.role == Role.MANAGER;
    }

    public boolean isTesteurJunior() {
        return this.role == Role.TESTEUR_JUNIOR;
    }

    public boolean hasPermissionOn(Project project) {
        if (isAdmin()) return true;
        if (isManager()) return project.getCreatedBy() != null && project.getCreatedBy().equals(this.id);
        return false;
    }

    public boolean canManageProject(Project project) {
        if (isAdmin()) return true;
        if (isManager()) return project.getCreatedBy() != null && project.getCreatedBy().equals(this.id);
        return false;
    }

    public String getFullName() {
        return this.name;
    }
}
