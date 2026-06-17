package com.qa.scenariohub.entity;

import com.qa.scenariohub.converter.ExecutionStatusAttributeConverter;
import com.qa.scenariohub.enums.ExecutionStatus;
import jakarta.persistence.*;
import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

import java.time.LocalDateTime;

@Entity
@Table(name = "test_step_executions")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestStepExecution {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "test_execution_id", nullable = false)
    private Long testExecutionId;

    @Column(name = "test_step_id")
    private Long testStepId;

    @Column(name = "step_number", nullable = false)
    private Integer stepNumber;

    @Convert(converter = ExecutionStatusAttributeConverter.class)
    @Column(nullable = false)
    private ExecutionStatus status;

    @Column(name = "actual_result", columnDefinition = "TEXT")
    private String actualResult;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "executed_at")
    private LocalDateTime executedAt;

    @CreatedDate
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @LastModifiedDate
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // ─── Relations ───────────────────────────────────────────
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "test_execution_id", insertable = false, updatable = false)
    private TestExecution testExecution;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "test_step_id", insertable = false, updatable = false)
    private TestStep testStep;
}
