USE job_portal;
CALL assert_true((SELECT COUNT(*) FROM role_permissions)>=5,'Role permissions missing');
CALL assert_true((SELECT COUNT(*) FROM audit_log)>=1,'Audit log missing');
CALL assert_true((SELECT allowed=FALSE FROM role_permissions WHERE role_name='RECRUITER' AND permission_name='candidate.block'),'Recruiter block should be denied');
SELECT 'CYCLE 16 Security and Audit Testing: PASS' AS cycle_result;
