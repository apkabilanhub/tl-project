USE job_portal;
CALL assert_true((SELECT COUNT(*) FROM users) >= 5, 'Users seed missing');
CALL assert_true((SELECT COUNT(*) FROM skills) >= 3, 'Skills seed missing');
CALL assert_true((SELECT COUNT(*) FROM companies) >= 1, 'Companies seed missing');
SELECT '02_master_data_test: PASS' AS test_result;
