USE job_portal;

DROP PROCEDURE IF EXISTS test_duplicate_email;
DELIMITER //
CREATE PROCEDURE test_duplicate_email()
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK TO negative_savepoint; SET @negative_duplicate_email=1; END;
  START TRANSACTION;
  SAVEPOINT negative_savepoint;
  INSERT INTO users(email,full_name,role_name,password_hash) VALUES ('candidate1@example.com','Duplicate','CANDIDATE','test');
  SET @negative_duplicate_email=0;
END//

CREATE PROCEDURE test_duplicate_subscription_period()
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK TO negative_savepoint; SET @negative_subscription=1; END;
  START TRANSACTION;
  SAVEPOINT negative_savepoint;
  INSERT INTO subscription_licences(plan_id,licence_key,start_date,end_date) VALUES (1,'LIC-DUP','2026-06-01','2026-06-30');
  SET @negative_subscription=0;
END//

CREATE PROCEDURE test_negative_wallet()
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK TO negative_savepoint; SET @negative_wallet=1; END;
  START TRANSACTION;
  SAVEPOINT negative_savepoint;
  UPDATE wallets SET balance=-1 WHERE wallet_id=1;
  SET @negative_wallet=0;
END//

CREATE PROCEDURE test_device_limit()
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK TO negative_savepoint; SET @negative_device=1; END;
  START TRANSACTION;
  SAVEPOINT negative_savepoint;
  INSERT INTO devices(user_id,device_name,device_fingerprint) VALUES (1,'Third','DEV-THIRD');
  INSERT INTO login_sessions(user_id,device_id) VALUES (1,3);
  INSERT INTO login_sessions(user_id,device_id) VALUES (1,3);
  INSERT INTO login_sessions(user_id,device_id) VALUES (1,3);
  INSERT INTO login_sessions(user_id,device_id) VALUES (1,3);
  SET @negative_device=0;
END//

CREATE PROCEDURE test_invalid_payment_reference()
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK TO negative_savepoint; SET @negative_payment=1; END;
  START TRANSACTION;
  SAVEPOINT negative_savepoint;
  INSERT INTO payment_transactions(wallet_id,amount,payment_reference) VALUES (1,10,'');
  SET @negative_payment=0;
END//

CREATE PROCEDURE test_blocked_candidate()
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK TO negative_savepoint; SET @negative_blocked=1; END;
  START TRANSACTION;
  SAVEPOINT negative_savepoint;
  UPDATE candidates SET candidate_status='BLOCKED' WHERE candidate_id=1;
  INSERT INTO applications(candidate_id,job_id,status) VALUES (1,1,'APPLIED');
  SET @negative_blocked=0;
END//

CREATE PROCEDURE test_audit_update()
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK TO negative_savepoint; SET @negative_audit_update=1; END;
  START TRANSACTION;
  SAVEPOINT negative_savepoint;
  UPDATE audit_log SET action_name='tampered' WHERE audit_id=1;
  SET @negative_audit_update=0;
END//

CREATE PROCEDURE test_audit_delete()
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK TO negative_savepoint; SET @negative_audit_delete=1; END;
  START TRANSACTION;
  SAVEPOINT negative_savepoint;
  DELETE FROM audit_log WHERE audit_id=1;
  SET @negative_audit_delete=0;
END//

CREATE PROCEDURE test_closed_job_application()
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK TO negative_savepoint; SET @negative_closed_job=1; END;
  START TRANSACTION;
  SAVEPOINT negative_savepoint;
  UPDATE job_postings SET availability_status='CLOSED' WHERE job_id=1;
  INSERT INTO applications(candidate_id,job_id,status) VALUES (1,1,'APPLIED');
  SET @negative_closed_job=0;
END//

CREATE PROCEDURE test_duplicate_employer()
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK TO negative_savepoint; SET @negative_employer=1; END;
  START TRANSACTION;
  SAVEPOINT negative_savepoint;
  INSERT INTO users(email,full_name,role_name,password_hash) VALUES ('duplicate.employer@example.com','Duplicate Employer','EMPLOYER','test');
  SET @dupe_employer_user=(SELECT user_id FROM users WHERE email='duplicate.employer@example.com');
  INSERT INTO employers(user_id,company_name) VALUES (@dupe_employer_user,'Acme Analytics');
  SET @negative_employer=0;
END//

CREATE PROCEDURE test_expired_licence()
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK TO negative_savepoint; SET @negative_expired_licence=1; END;
  START TRANSACTION;
  SAVEPOINT negative_savepoint;
  INSERT INTO subscription_licences(plan_id,licence_key,start_date,end_date) VALUES (1,'LIC-EXPIRED','2025-01-01','2025-12-31');
  SET @negative_expired_licence=0;
END//

CREATE PROCEDURE test_duplicate_payment()
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK TO negative_savepoint; SET @negative_duplicate_payment=1; END;
  START TRANSACTION;
  SAVEPOINT negative_savepoint;
  INSERT INTO payment_transactions(wallet_id,amount,payment_reference) VALUES (1,10,'PAY-001');
  SET @negative_duplicate_payment=0;
END//

CREATE PROCEDURE test_invalid_status()
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK TO negative_savepoint; SET @negative_status=1; END;
  START TRANSACTION;
  SAVEPOINT negative_savepoint;
  UPDATE applications SET status='INVALID_STATUS' WHERE application_id=1;
  SET @negative_status=0;
END//
DELIMITER ;

SET @negative_duplicate_email=0; CALL test_duplicate_email(); CALL assert_true(@negative_duplicate_email=1,'Duplicate email should fail');
SET @negative_subscription=0; CALL test_duplicate_subscription_period(); CALL assert_true(@negative_subscription=1,'Duplicate subscription period should fail');
SET @negative_wallet=0; CALL test_negative_wallet(); CALL assert_true(@negative_wallet=1,'Negative wallet should fail');
SET @negative_device=0; CALL test_device_limit(); CALL assert_true(@negative_device=1,'Fourth active device should fail');
SET @negative_payment=0; CALL test_invalid_payment_reference(); CALL assert_true(@negative_payment=1,'Invalid payment reference should fail');
SET @negative_blocked=0; CALL test_blocked_candidate(); CALL assert_true(@negative_blocked=1,'Blocked candidate application should fail');
SET @negative_audit_update=0; CALL test_audit_update(); CALL assert_true(@negative_audit_update=1,'Audit update should fail');
SET @negative_audit_delete=0; CALL test_audit_delete(); CALL assert_true(@negative_audit_delete=1,'Audit delete should fail');
SET @negative_closed_job=0; CALL test_closed_job_application(); CALL assert_true(@negative_closed_job=1,'Closed job application should fail');
SET @negative_employer=0; CALL test_duplicate_employer(); CALL assert_true(@negative_employer=1,'Duplicate employer should fail');
SET @negative_expired_licence=0; CALL test_expired_licence(); CALL assert_true(@negative_expired_licence=1,'Expired licence should fail');
SET @negative_duplicate_payment=0; CALL test_duplicate_payment(); CALL assert_true(@negative_duplicate_payment=1,'Duplicate payment reference should fail');
SET @negative_status=0; CALL test_invalid_status(); CALL assert_true(@negative_status=1,'Invalid application status should fail');

SELECT '14_negative_tests: PASS' AS test_result;
