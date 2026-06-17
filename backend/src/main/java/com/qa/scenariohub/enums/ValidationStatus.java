package com.qa.scenariohub.enums;

public enum ValidationStatus {
    PENDING,
    VALIDATED,
    REJECTED;

    public String getDisplayName() {
        return switch (this) {
            case PENDING -> "En attente";
            case VALIDATED -> "Validé";
            case REJECTED -> "Rejeté";
        };
    }
}
