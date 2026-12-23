USE job_portal;
START TRANSACTION;
UPDATE applications SET status='SHORTLISTED' WHERE application_id=1;
CALL assert_true((SELECT COUNT(*) FROM application_status_history WHERE application_id=1 AND new_status='SHORTLISTED')>=1,'Status history missing');
INSERT INTO offers(application_id, offered_salary, offer_date, offer_status) VALUES (1,960000,'2026-03-01','ISSUED');
CALL assert_true((SELECT COUNT(*) FROM offers WHERE application_id=1)>=1,'Offer missing');
SELECT a.application_id,a.status,j.job_title,o.offered_salary FROM applications a JOIN job_postings j ON j.job_id=a.job_id LEFT JOIN offers o ON o.application_id=a.application_id WHERE a.application_id=1;
ROLLBACK;
SELECT '04_job_application_test: PASS' AS test_result;
