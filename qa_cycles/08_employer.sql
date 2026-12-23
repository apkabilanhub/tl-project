USE job_portal;
CALL assert_true((SELECT COUNT(*) FROM employers e JOIN organisations o ON o.employer_id=e.employer_id)>=1,'Employer organisation missing');
CALL assert_true((SELECT COUNT(*) FROM organisation_recruiters r JOIN organisations o ON o.organisation_id=r.organisation_id)>=1,'Recruiter assignment missing');
SELECT 'CYCLE 08 Employer and Organisation Testing: PASS' AS cycle_result;
