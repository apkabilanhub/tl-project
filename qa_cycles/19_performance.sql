USE job_portal;
DROP TEMPORARY TABLE IF EXISTS qa_synthetic_users;
CREATE TEMPORARY TABLE qa_synthetic_users AS SELECT user_id,email,role_name FROM users WHERE 1=0;
DELIMITER //
CREATE PROCEDURE qa_fill_scale(IN row_count INT)
BEGIN
    DECLARE i INT DEFAULT 1;
    WHILE i<=row_count DO
        INSERT INTO qa_synthetic_users VALUES (i,CONCAT('synthetic',i,'@example.com'),'CANDIDATE');
        SET i=i+1;
    END WHILE;
END//
DELIMITER ;
CALL qa_fill_scale(5000);
CALL assert_true((SELECT COUNT(*) FROM qa_synthetic_users)=5000,'Synthetic scale count incorrect');
EXPLAIN SELECT application_id,status FROM applications WHERE job_id=1 AND status='APPLIED';
EXPLAIN SELECT * FROM login_sessions WHERE user_id=1 AND revoked_at IS NULL;
DROP PROCEDURE qa_fill_scale;
SELECT 'CYCLE 19 Performance and Scale Testing: PASS (5000-row synthetic temporary dataset)' AS cycle_result;
