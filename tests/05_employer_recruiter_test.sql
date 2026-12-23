USE job_portal;
CALL assert_true((SELECT COUNT(*) FROM organisations o JOIN organisation_recruiters r ON r.organisation_id=o.organisation_id JOIN users u ON u.user_id=r.recruiter_user_id)>=1,'Recruiter organisation mapping missing');
CALL assert_true((SELECT COUNT(*) FROM job_postings jp JOIN organisations o ON o.organisation_id=jp.organisation_id)>=1,'Employer job ownership missing');
CALL assert_true((SELECT allowed=FALSE FROM role_permissions WHERE role_name='RECRUITER' AND permission_name='candidate.block'),'Recruiter block permission should be denied');
SELECT o.organisation_name,u.full_name,j.job_title FROM organisations o JOIN organisation_recruiters r ON r.organisation_id=o.organisation_id JOIN users u ON u.user_id=r.recruiter_user_id JOIN job_postings j ON j.organisation_id=o.organisation_id;
SELECT '05_employer_recruiter_test: PASS' AS test_result;
