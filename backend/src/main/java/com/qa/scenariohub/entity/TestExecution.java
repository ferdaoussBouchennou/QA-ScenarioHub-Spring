package com.qa.scenariohub.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.qa.scenariohub.converter.ExecutionStatusAttributeConverter;
import com.qa.scenariohub.enums.ExecutionStatus;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Entity
@Table(name = "test_executions")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestExecution {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "test_case_id", nullable = false)
    private Long testCaseId;

    @Column(name = "campaign_id")
    private Long campaignId;

    @Column(name = "executed_by", nullable = false)
    private Long executedBy;

    @Column(name = "executed_at")
    private LocalDateTime executedAt;

    @Convert(converter = ExecutionStatusAttributeConverter.class)
    @Column(nullable = false)
    private ExecutionStatus status;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "execution_time")
    private Integer executionTime; // en secondes

    @Column(name = "environment_info", columnDefinition = "TEXT")
    private String environmentInfo;

    @Column(name = "is_favorite")
    @Builder.Default
    private Boolean isFavorite = false;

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
    @JoinColumn(name = "campaign_id", insertable = false, updatable = false)
    private TestCampaign campaign;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "executed_by", insertable = false, updatable = false)
    private User executor;

    @OneToMany(mappedBy = "testExecution", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("stepNumber ASC")
    @Builder.Default
    private List<TestStepExecution> stepExecutions = new ArrayList<>();

    @JsonIgnore
    @OneToMany(mappedBy = "testExecution")
    @Builder.Default
    private Set<Bug> bugs = new HashSet<>();

    // ─── Méthodes utilitaires ─────────────────────────────────
    public boolean isSuccessful() { return this.status == ExecutionStatus.PASSED; }
    public boolean isFailed() { return this.status == ExecutionStatus.FAILED; }
    public boolean isBlocked() { return this.status == ExecutionStatus.BLOCKED; }
    public boolean isSkipped() { return this.status == ExecutionStatus.SKIPPED; }

    public String getExecutionTimeFormatted() {
        if (executionTime == null) return "N/A";
        if (executionTime < 60) return executionTime + "s";
        long minutes = executionTime / 60;
        long seconds = executionTime % 60;
        return minutes + "m " + seconds + "s";
    }

    /**
     * Calcule le statut global basé sur les étapes exécutées
     */
    public ExecutionStatus calculateOverallStatus() {
        if (stepExecutions.isEmpty()) return ExecutionStatus.SKIPPED;

        boolean hasFailed = stepExecutions.stream()
                .anyMatch(s -> s.getStatus() == ExecutionStatus.FAILED);
        if (hasFailed) return ExecutionStatus.FAILED;

        boolean hasBlocked = stepExecutions.stream()
                .anyMatch(s -> s.getStatus() == ExecutionStatus.BLOCKED);
        if (hasBlocked) return ExecutionStatus.BLOCKED;

        boolean allPassed = stepExecutions.stream()
                .allMatch(s -> s.getStatus() == ExecutionStatus.PASSED);
        if (allPassed) return ExecutionStatus.PASSED;

        return ExecutionStatus.PASSED;
    }
}
