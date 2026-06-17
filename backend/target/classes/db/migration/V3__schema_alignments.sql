-- Alignement schéma JPA / Laravel — idempotent (base Laravel ou fresh install)

-- test_cases.module_id
SET @col_exists := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'test_cases'
      AND COLUMN_NAME = 'module_id'
);
SET @ddl := IF(@col_exists = 0,
    'ALTER TABLE test_cases ADD COLUMN module_id BIGINT NULL',
    'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Contrainte FK module_id (si absente)
SET @fk_exists := (
    SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'test_cases'
      AND CONSTRAINT_NAME = 'fk_test_cases_module'
);
SET @ddl := IF(@fk_exists = 0,
    'ALTER TABLE test_cases ADD CONSTRAINT fk_test_cases_module FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE SET NULL',
    'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- test_executions.is_favorite
SET @col_exists := (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'test_executions'
      AND COLUMN_NAME = 'is_favorite'
);
SET @ddl := IF(@col_exists = 0,
    'ALTER TABLE test_executions ADD COLUMN is_favorite BOOLEAN NOT NULL DEFAULT FALSE',
    'SELECT 1');
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
