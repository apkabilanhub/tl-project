USE job_portal;
CALL assert_true((SELECT COUNT(*) FROM devices WHERE user_id=1)=2,'Demo devices missing');
CALL assert_true((SELECT COUNT(*) FROM login_sessions WHERE user_id=1 AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at>CURRENT_TIMESTAMP))=2,'Active session count incorrect');
UPDATE login_sessions SET revoked_at=CURRENT_TIMESTAMP WHERE session_id=1;
CALL assert_true((SELECT COUNT(*) FROM login_sessions WHERE user_id=1 AND revoked_at IS NULL)=1,'Revocation failed');
UPDATE login_sessions SET revoked_at=NULL WHERE session_id=1;
SELECT 'CYCLE 15 Device and Session Testing: PASS' AS cycle_result;
