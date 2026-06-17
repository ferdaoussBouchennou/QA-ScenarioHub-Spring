package com.qa.scenariohub.enums;

public enum BugPriority {
    LOW,
    MEDIUM,
    HIGH,
    URGENT;

    public String getDisplayName() {
        return switch (this) {
            case LOW -> "Basse";
            case MEDIUM -> "Moyenne";
            case HIGH -> "Haute";
            case URGENT -> "Urgente";
        };
    }
}
