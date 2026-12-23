USE job_portal;
CALL assert_true((SELECT COUNT(*) FROM login_sessions WHERE user_id=1 AND revoked_at IS NULL)=2,'Active session count incorrect');
UPDATE login_sessions SET revoked_at=CURRENT_TIMESTAMP WHERE session_id=1;
CALL assert_true((SELECT COUNT(*) FROM login_sessions WHERE user_id=1 AND revoked_at IS NULL)=1,'Session revoke failed');
INSERT INTO login_sessions(user_id, device_id) VALUES (1,1);
CALL assert_true((SELECT COUNT(*) FROM login_sessions WHERE user_id=1 AND revoked_at IS NULL)=2,'New session after revoke failed');
SELECT '09_device_session_test: PASS' AS test_result;
