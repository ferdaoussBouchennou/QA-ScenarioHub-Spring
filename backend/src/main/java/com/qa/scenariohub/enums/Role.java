package com.qa.scenariohub.enums;

public enum Role {
    ADMIN,
    MANAGER,
    TESTEUR_JUNIOR;

    public String getDisplayName() {
        return switch (this) {
            case ADMIN -> "Administrateur";
            case MANAGER -> "Manager";
            case TESTEUR_JUNIOR -> "Testeur Junior";
        };
    }
}
