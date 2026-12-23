USE job_portal;

-- Optional scale dataset. This script is intentionally not part of the
-- demonstration test runner and should be executed only when scale testing is required.
DROP PROCEDURE IF EXISTS generate_scale_data;
DELIMITER //
CREATE PROCEDURE generate_scale_data(IN row_count INT)
BEGIN
    DECLARE i INT DEFAULT 1;
    WHILE i <= row_count DO
        INSERT IGNORE INTO users(email, full_name, role_name, password_hash)
        VALUES (CONCAT('scale', i, '@example.com'), CONCAT('Scale Candidate ', i), 'CANDIDATE', 'test-only');
        SET i=i+1;
    END WHILE;
END//
DELIMITER ;

CALL generate_scale_data(1000);
DROP PROCEDURE generate_scale_data;

CREATE INDEX IF NOT EXISTS idx_users_email_role ON users(email, role_name);
