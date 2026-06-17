package com.qa.scenariohub.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.qa.scenariohub.converter.BugPriorityAttributeConverter;
import com.qa.scenariohub.converter.BugSeverityAttributeConverter;
import com.qa.scenariohub.converter.BugStatusAttributeConverter;
import com.qa.scenariohub.enums.BugPriority;
import com.qa.scenariohub.enums.BugSeverity;
import com.qa.scenariohub.enums.BugStatus;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "bugs")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Bug {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Convert(converter = BugSeverityAttributeConverter.class)
    @Column(nullable = false)
    private BugSeverity severity;

    @Convert(converter = BugPriorityAttributeConverter.class)
    @Column(nullable = false)
    private BugPriority priority;

    @Convert(converter = BugStatusAttributeConverter.class)
    @Column(nullable = false)
    @Builder.Default
    private BugStatus status = BugStatus.OPEN;

    @Column(name = "steps_to_reproduce", columnDefinition = "TEXT")
    private String stepsToReproduce;

    @Column(name = "expected_behavior", columnDefinition = "TEXT")
    private String expectedBehavior;

    @Column(name = "actual_behavior", columnDefinition = "TEXT")
    private String actualBehavior;

    @Column(name = "environment_info", columnDefinition = "TEXT")
    private String environmentInfo;

    @Column(columnDefinition = "JSON")
    private String attachments;

    @Column(name = "test_case_id")
    private Long testCaseId;

    @Column(name = "test_execution_id")
    private Long testExecutionId;

    @Column(name = "campaign_id")
    private Long campaignId;

    @Column(name = "scenario_id")
    private Long scenarioId;

    @Column(name = "reported_by", nullable = false)
    private Long reportedBy;

    @Column(name = "assigned_to")
    private Long assignedTo;

    @Column(name = "resolved_by")
    private Long resolvedBy;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;

    @CreatedDate
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // ─── Relations (ignorées en JSON) ───────────────────────────
    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "test_case_id", insertable = false, updatable = false)
    private TestCase testCase;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "test_execution_id", insertable = false, updatable = false)
    private TestExecution testExecution;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "campaign_id", insertable = false, updatable = false)
    private TestCampaign campaign;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "scenario_id", insertable = false, updatable = false)
    private TestScenario scenario;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reported_by", insertable = false, updatable = false)
    private User reporter;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_to", insertable = false, updatable = false)
    private User assignee;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resolved_by", insertable = false, updatable = false)
    private User resolver;

    // ─── Méthodes utilitaires ─────────────────────────────────
    public boolean isOpen() { return this.status == BugStatus.OPEN; }
    public boolean isInProgress() { return this.status == BugStatus.IN_PROGRESS; }
    public boolean isResolved() { return this.status == BugStatus.RESOLVED; }
    public boolean isClosed() { return this.status == BugStatus.CLOSED; }
    public boolean isCritical() { return this.severity == BugSeverity.CRITICAL; }
    public boolean isUrgent() { return this.priority == BugPriority.URGENT; }

    public Long getResolutionTimeHours() {
        if (resolvedAt == null || createdAt == null) return null;
        return ChronoUnit.HOURS.between(createdAt, resolvedAt);
    }

    public void markAsResolved(Long resolverId) {
        this.status = BugStatus.RESOLVED;
        this.resolvedBy = resolverId;
        this.resolvedAt = LocalDateTime.now();
    }

    public void reopen() {
        this.status = BugStatus.OPEN;
        this.resolvedBy = null;
        this.resolvedAt = null;
    }

    public void assignTo(Long userId) {
        this.assignedTo = userId;
        if (this.status == BugStatus.OPEN) {
            this.status = BugStatus.IN_PROGRESS;
        }
    }
}
