package com.qa.scenariohub.enums;

public enum ExecutionStatus {
    PASSED,
    FAILED,
    BLOCKED,
    SKIPPED;

    public String getDisplayName() {
        return switch (this) {
            case PASSED -> "Réussi";
            case FAILED -> "Échoué";
            case BLOCKED -> "Bloqué";
            case SKIPPED -> "Ignoré";
        };
    }

    public String getColorClass() {
        return switch (this) {
            case PASSED -> "success";
            case FAILED -> "danger";
            case BLOCKED -> "warning";
            case SKIPPED -> "secondary";
        };
    }
}
