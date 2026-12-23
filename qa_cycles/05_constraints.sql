USE job_portal;
CALL assert_true(EXISTS(SELECT 1 FROM information_schema.table_constraints WHERE table_schema='job_portal' AND constraint_name='chk_wallet_balance'), 'Wallet check missing');
CALL assert_true(EXISTS(SELECT 1 FROM information_schema.table_constraints WHERE table_schema='job_portal' AND constraint_name='chk_rating'), 'Rating check missing');
CALL assert_true((SELECT COUNT(*) FROM users WHERE email IS NULL)=0, 'NOT NULL email violation');
SELECT 'CYCLE 05 Constraint Validation: PASS' AS cycle_result;
