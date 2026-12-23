USE job_portal;
CALL assert_true((SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='job_portal') >= 50, 'Required tables missing');
CALL assert_true(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='job_portal' AND table_name='candidates' AND column_name='candidate_status'), 'Candidate status missing');
CALL assert_true(EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='job_portal' AND table_name='login_sessions' AND column_name='expires_at'), 'Session expiry missing');
SELECT 'CYCLE 02 Schema Validation: PASS' AS cycle_result;
