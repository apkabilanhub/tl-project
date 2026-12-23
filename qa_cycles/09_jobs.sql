USE job_portal;
CALL assert_true((SELECT COUNT(*) FROM job_postings WHERE availability_status='OPEN')>=1,'Open job missing');
CALL assert_true((SELECT COUNT(*) FROM job_skills js JOIN skills s ON s.skill_id=js.skill_id)>=1,'Job skill missing');
SELECT 'CYCLE 09 Job Management Testing: PASS' AS cycle_result;
