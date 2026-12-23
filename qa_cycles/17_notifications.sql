USE job_portal;
CALL assert_true((SELECT COUNT(*) FROM notifications)>=1,'Notifications missing');
CALL assert_true((SELECT COUNT(*) FROM user_preferences)>=1,'Preferences missing');
CALL assert_true((SELECT COUNT(*) FROM job_alerts)>=1,'Job alerts missing');
SELECT 'CYCLE 17 Notification Testing: PASS' AS cycle_result;
