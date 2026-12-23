USE job_portal;
EXPLAIN SELECT j.job_title,j.availability_status FROM job_postings j WHERE j.availability_status='OPEN';
EXPLAIN SELECT a.application_id,a.status,c.first_name,j.job_title
FROM applications a
JOIN candidates c ON c.candidate_id=a.candidate_id
JOIN job_postings j ON j.job_id=a.job_id
WHERE a.job_id=1 AND a.status='APPLIED';
EXPLAIN SELECT * FROM login_sessions WHERE user_id=1 AND revoked_at IS NULL;
SELECT '15_performance_tests: EXECUTED ON DEMONSTRATION DATA' AS test_result;
