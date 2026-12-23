USE job_portal;
CALL assert_true((SELECT COUNT(*) FROM information_schema.table_constraints WHERE table_schema='job_portal' AND constraint_type='FOREIGN KEY') >= 50, 'Foreign keys missing');
CALL assert_true(NOT EXISTS(
SELECT 1 FROM applications a
LEFT JOIN candidates c ON c.candidate_id=a.candidate_id
LEFT JOIN job_postings j ON j.job_id=a.job_id
WHERE c.candidate_id IS NULL OR j.job_id IS NULL), 'Orphan application found');
SELECT 'CYCLE 04 Foreign Key Validation: PASS' AS cycle_result;
