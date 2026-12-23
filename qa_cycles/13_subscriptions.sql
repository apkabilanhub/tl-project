USE job_portal;
CALL assert_true((SELECT COUNT(*) FROM subscription_plans)>=1,'Plan missing');
CALL assert_true((SELECT COUNT(*) FROM subscription_licences l JOIN licence_assignments a ON a.licence_id=l.licence_id)>=1,'Licence allocation missing');
CALL assert_true((SELECT COUNT(*) FROM subscription_licences WHERE end_date<start_date)=0,'Invalid licence period exists');
SELECT 'CYCLE 13 Subscription Testing: PASS' AS cycle_result;
