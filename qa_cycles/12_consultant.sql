USE job_portal;
CALL assert_true((SELECT COUNT(*) FROM sourcing_requests sr JOIN consultant_assignments ca ON ca.sourcing_id=sr.sourcing_id)>=1,'Consultant assignment missing');
CALL assert_true((SELECT COUNT(*) FROM consultant_shortlists)>=1,'Consultant shortlist missing');
SELECT 'CYCLE 12 Consultant Sourcing Testing: PASS' AS cycle_result;
