USE job_portal;
CALL assert_true(NOT EXISTS(SELECT 1 FROM applications a LEFT JOIN candidates c ON c.candidate_id=a.candidate_id LEFT JOIN job_postings j ON j.job_id=a.job_id WHERE c.candidate_id IS NULL OR j.job_id IS NULL),'Orphan applications exist');
CALL assert_true(NOT EXISTS(SELECT candidate_id,job_id,COUNT(*) FROM applications GROUP BY candidate_id,job_id HAVING COUNT(*)>1),'Duplicate applications exist');
CALL assert_true(NOT EXISTS(SELECT 1 FROM wallets w LEFT JOIN users u ON u.user_id=w.user_id WHERE u.user_id IS NULL OR w.balance<0),'Wallet integrity violation');
CALL assert_true(NOT EXISTS(SELECT 1 FROM gig_assignments ga LEFT JOIN gig_applications gapp ON gapp.gig_application_id=ga.gig_application_id WHERE gapp.gig_application_id IS NULL),'Orphan gig assignments exist');
CALL assert_true(NOT EXISTS(SELECT 1 FROM application_status_history h LEFT JOIN applications a ON a.application_id=h.application_id WHERE a.application_id IS NULL),'Orphan status history exist');
SELECT '12_data_integrity_test: PASS' AS test_result;
