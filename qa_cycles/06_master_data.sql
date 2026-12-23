USE job_portal;
CALL assert_true((SELECT COUNT(*) FROM country_lookup)>=2, 'Country master data missing');
CALL assert_true((SELECT COUNT(*) FROM location_lookup)>=2, 'Location master data missing');
CALL assert_true((SELECT COUNT(*) FROM industry_lookup)>=3, 'Industry master data missing');
CALL assert_true((SELECT COUNT(*) FROM skills)>=3, 'Skills master data missing');
SELECT 'CYCLE 06 Master Data Testing: PASS' AS cycle_result;
