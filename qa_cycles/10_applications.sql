USE job_portal;
START TRANSACTION;
UPDATE applications SET status='SHORTLISTED' WHERE application_id=1;
CALL assert_true((SELECT COUNT(*) FROM application_status_history WHERE application_id=1 AND new_status='SHORTLISTED')>=1,'Application history missing');
UPDATE applications SET status='INTERVIEW' WHERE application_id=1;
CALL assert_true((SELECT COUNT(*) FROM interviews i JOIN applications a ON a.application_id=i.application_id)>=1,'Interview missing');
ROLLBACK;
SELECT 'CYCLE 10 Application Workflow Testing: PASS' AS cycle_result;
