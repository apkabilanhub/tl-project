USE job_portal;
CALL assert_true((SELECT COUNT(*) FROM subscription_licences)=1,'Licence missing');
CALL assert_true((SELECT COUNT(*) FROM licence_assignments la JOIN users u ON u.user_id=la.user_id)=1,'Licence assignment missing');
CALL assert_true((SELECT end_date>=start_date FROM subscription_licences WHERE licence_id=1),'Invalid licence period');
SELECT p.plan_name,l.licence_key,l.start_date,l.end_date FROM subscription_plans p JOIN subscription_licences l ON l.plan_id=p.plan_id;
SELECT '08_subscription_test: PASS' AS test_result;
