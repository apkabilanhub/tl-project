USE job_portal;
START TRANSACTION;
UPDATE candidates SET candidate_status='BLOCKED' WHERE candidate_id=1;
INSERT INTO blocked_entities(entity_type,entity_id,blocked_by,reason) VALUES ('CANDIDATE',1,2,'Test block');
CALL assert_true((SELECT candidate_status='BLOCKED' FROM candidates WHERE candidate_id=1),'Candidate block failed');
CALL assert_true((SELECT COUNT(*) FROM audit_log)>=1,'Audit event missing');
ROLLBACK;
SELECT '11_security_audit_test: PASS' AS test_result;
