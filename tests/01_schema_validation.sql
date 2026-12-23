USE job_portal;
CALL assert_true((SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='job_portal') >= 35, 'Expected core module tables');
CALL assert_true(EXISTS(SELECT 1 FROM information_schema.table_constraints WHERE table_schema='job_portal' AND constraint_type='PRIMARY KEY'), 'Primary keys missing');
CALL assert_true(EXISTS(SELECT 1 FROM information_schema.table_constraints WHERE table_schema='job_portal' AND constraint_type='FOREIGN KEY'), 'Foreign keys missing');
CALL assert_true(EXISTS(SELECT 1 FROM information_schema.statistics WHERE table_schema='job_portal' AND index_name='idx_applications_job_status'), 'Application status index missing');
SELECT '01_schema_validation: PASS' AS test_result;
