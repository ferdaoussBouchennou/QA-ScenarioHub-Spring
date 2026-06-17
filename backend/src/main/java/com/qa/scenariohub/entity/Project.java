package com.qa.scenariohub.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.qa.scenariohub.enums.ProjectStatus;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;
import java.util.stream.Collectors;

@Entity
@Table(name = "projects")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Project {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "created_by")
    private Long createdBy;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "enum('active','inactive','archived')")
    @Builder.Default
    private ProjectStatus status = ProjectStatus.active;

    private String version;

    @Column(name = "start_date")
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @CreatedDate
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // ─── Relations ───────────────────────────────────────────
    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by", insertable = false, updatable = false)
    private User creator;

    @OneToMany(mappedBy = "project", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private Set<ProjectUser> projectUsers = new HashSet<>();

    @JsonIgnore
    @OneToMany(mappedBy = "project", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private Set<TestScenario> testScenarios = new HashSet<>();

    @JsonIgnore
    @OneToMany(mappedBy = "project", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private Set<TestCampaign> campaigns = new HashSet<>();

    @JsonIgnore
    @OneToMany(mappedBy = "project", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private Set<Module> modules = new HashSet<>();

    // ─── Compatibility Methods ──────────────────────────────
    public Set<User> getTesters() {
        return this.projectUsers.stream()
                .filter(pu -> "testeur_junior".equals(pu.getRole()))
                .map(ProjectUser::getUser)
                .collect(Collectors.toSet());
    }

    public void setTesters(Set<User> testers) {
        // Remove existing testers
        this.projectUsers.removeIf(pu -> "testeur_junior".equals(pu.getRole()));
        // Add new testers
        if (testers != null) {
            for (User tester : testers) {
                ProjectUser pu = ProjectUser.builder()
                        .project(this)
                        .projectId(this.id)
                        .user(tester)
                        .userId(tester.getId())
                        .role("testeur_junior")
                        .build();
                this.projectUsers.add(pu);
            }
        }
    }

    public User getManager() {
        return this.projectUsers.stream()
                .filter(pu -> "manager".equals(pu.getRole()))
                .map(ProjectUser::getUser)
                .findFirst()
                .orElse(null);
    }

    public void setManager(User manager) {
        // Remove existing manager
        this.projectUsers.removeIf(pu -> "manager".equals(pu.getRole()));
        // Add new manager if present
        if (manager != null) {
            ProjectUser pu = ProjectUser.builder()
                    .project(this)
                    .projectId(this.id)
                    .user(manager)
                    .userId(manager.getId())
                    .role("manager")
                    .build();
            this.projectUsers.add(pu);
        }
    }
}
