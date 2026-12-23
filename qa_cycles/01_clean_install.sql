USE job_portal;
CALL assert_true((SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='job_portal') >= 50, 'Clean install table count too low');
SELECT 'CYCLE 01 Clean Database Installation: PASS' AS cycle_result;
