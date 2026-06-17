package com.qa.scenariohub.enums;

public enum BugSeverity {
    LOW,
    MEDIUM,
    HIGH,
    CRITICAL;

    public String getDisplayName() {
        return switch (this) {
            case LOW -> "Faible";
            case MEDIUM -> "Moyenne";
            case HIGH -> "Élevée";
            case CRITICAL -> "Critique";
        };
    }
}
