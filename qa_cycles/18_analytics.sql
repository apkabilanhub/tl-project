USE job_portal;
CALL assert_true((SELECT COUNT(*) FROM analytics_application_summary)>=1,'Application analytics view missing');
CALL assert_true((SELECT COUNT(*) FROM analytics_wallet_summary)>=1,'Wallet analytics view missing');
SELECT * FROM analytics_application_summary;
SELECT * FROM analytics_wallet_summary;
SELECT 'CYCLE 18 Analytics and Reporting Testing: PASS' AS cycle_result;
