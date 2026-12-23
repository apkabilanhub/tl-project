USE job_portal;
CALL assert_true((SELECT COUNT(*) FROM sourcing_requests sr JOIN consultant_assignments ca ON ca.sourcing_id=sr.sourcing_id)=1,'Consultant assignment missing');
CALL assert_true((SELECT COUNT(*) FROM consultant_shortlists cs JOIN sourcing_requests sr ON sr.sourcing_id=cs.sourcing_id)=1,'Shortlist missing');
CALL assert_true((SELECT allowed=FALSE FROM role_permissions WHERE role_name='CONSULTANT' AND permission_name='closed_requirement.view'),'Closed requirement access should be denied');
SELECT sr.sourcing_id,j.job_title,sr.request_status,cs.decision FROM sourcing_requests sr JOIN job_postings j ON j.job_id=sr.job_id JOIN consultant_shortlists cs ON cs.sourcing_id=sr.sourcing_id;
SELECT '10_consultant_sourcing_test: PASS' AS test_result;
