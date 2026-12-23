USE job_portal;
CALL assert_true((SELECT COUNT(*) FROM candidate_profiles cp JOIN candidate_education ce ON ce.candidate_id=cp.candidate_id JOIN candidate_skills cs ON cs.candidate_id=cp.candidate_id JOIN applications a ON a.candidate_id=cp.candidate_id JOIN interviews i ON i.application_id=a.application_id JOIN offers o ON o.application_id=a.application_id)>=1,'Candidate workflow incomplete');
CALL assert_true((SELECT COUNT(*) FROM organisations o JOIN organisation_recruiters r ON r.organisation_id=o.organisation_id JOIN job_postings j ON j.organisation_id=o.organisation_id)>=1,'Employer workflow incomplete');
CALL assert_true((SELECT COUNT(*) FROM gig_requests gr JOIN gig_assignments ga ON ga.gig_request_id=gr.gig_request_id)>=1,'Gig workflow incomplete');
CALL assert_true((SELECT COUNT(*) FROM subscription_licences l JOIN licence_assignments la ON la.licence_id=l.licence_id JOIN wallets w ON w.user_id=la.user_id)>=1,'Subscription/wallet workflow incomplete');
CALL assert_true((SELECT COUNT(*) FROM sourcing_requests sr JOIN consultant_assignments ca ON ca.sourcing_id=sr.sourcing_id)>=1,'Consultant workflow incomplete');
SELECT '13_end_to_end_workflows: PASS' AS test_result;
