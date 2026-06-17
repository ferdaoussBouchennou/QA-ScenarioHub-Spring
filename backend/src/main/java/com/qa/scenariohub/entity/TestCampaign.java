package com.qa.scenariohub.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.qa.scenariohub.converter.CampaignStatusAttributeConverter;
import com.qa.scenariohub.enums.CampaignStatus;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.SQLDelete;
import org.hibernate.annotations.SQLRestriction;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "test_campaigns")
@EntityListeners(AuditingEntityListener.class)
@SQLDelete(sql = "UPDATE test_campaigns SET deleted_at = NOW() WHERE id = ?")
@SQLRestriction("deleted_at IS NULL")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestCampaign {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "project_id", nullable = false)
    private Long projectId;

    @Column(name = "created_by")
    private Long createdBy;

    @Convert(converter = CampaignStatusAttributeConverter.class)
    @Column(nullable = false)
    @Builder.Default
    private CampaignStatus status = CampaignStatus.PLANNED;

    @Column(name = "start_date")
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Column(name = "started_at")
    private LocalDateTime startedAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    @CreatedDate
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // ─── Relations (ignorées en JSON) ───────────────────────────
    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "project_id", insertable = false, updatable = false)
    private Project project;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by", insertable = false, updatable = false)
    private User creator;

    @JsonIgnore
    @ManyToMany
    @JoinTable(
        name = "campaign_test_cases",
        joinColumns = @JoinColumn(name = "test_campaign_id"),
        inverseJoinColumns = @JoinColumn(name = "test_case_id")
    )
    @Builder.Default
    private Set<TestCase> testCases = new HashSet<>();

    @JsonIgnore
    @ManyToMany
    @JoinTable(
        name = "campaign_testers",
        joinColumns = @JoinColumn(name = "test_campaign_id"),
        inverseJoinColumns = @JoinColumn(name = "user_id")
    )
    @Builder.Default
    private Set<User> testers = new HashSet<>();

    @JsonIgnore
    @OneToMany(mappedBy = "campaign", cascade = CascadeType.ALL)
    @Builder.Default
    private Set<TestExecution> executions = new HashSet<>();

    @JsonIgnore
    @OneToMany(mappedBy = "campaign", cascade = CascadeType.ALL)
    @Builder.Default
    private Set<Bug> bugs = new HashSet<>();

    @JsonIgnore
    @OneToMany(mappedBy = "campaign", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private Set<CampaignTestCaseAssignment> testCaseAssignments = new HashSet<>();

    // ─── Méthodes d'état ─────────────────────────────────────
    public boolean isPlanned() { return this.status == CampaignStatus.PLANNED; }
    public boolean isInProgress() { return this.status == CampaignStatus.IN_PROGRESS; }
    public boolean isCompleted() { return this.status == CampaignStatus.COMPLETED; }
    public boolean isCancelled() { return this.status == CampaignStatus.CANCELLED; }
    public boolean canBeStarted() { return isPlanned(); }
    public boolean canBeCompleted() { return isInProgress(); }
    public boolean canBeEdited() { return !isCompleted() && !isCancelled(); }

    // ─── Méthodes d'action ───────────────────────────────────
    public boolean start() {
        if (!canBeStarted()) return false;
        this.status = CampaignStatus.IN_PROGRESS;
        this.startedAt = LocalDateTime.now();
        return true;
    }

    public boolean complete() {
        if (!canBeCompleted()) return false;
        this.status = CampaignStatus.COMPLETED;
        this.completedAt = LocalDateTime.now();
        return true;
    }

    public boolean cancel() {
        if (isCompleted()) return false;
        this.status = CampaignStatus.CANCELLED;
        return true;
    }

    // ─── Statistiques ────────────────────────────────────────
    public Long getDuration() {
        if (startedAt == null) return null;
        LocalDateTime end = completedAt != null ? completedAt : LocalDateTime.now();
        return ChronoUnit.DAYS.between(startedAt, end);
    }
}
