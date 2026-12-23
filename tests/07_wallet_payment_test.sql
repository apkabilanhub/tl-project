USE job_portal;
CALL assert_true((SELECT balance=1300.00 FROM wallets WHERE wallet_id=1),'Wallet balance should be 1300');
CALL assert_true((SELECT COUNT(*) FROM wallet_ledger WHERE wallet_id=1)=2,'Wallet ledger should have 2 entries');
CALL assert_true((SELECT COALESCE(SUM(CASE WHEN entry_type='CREDIT' THEN amount ELSE -amount END),0) FROM wallet_ledger WHERE wallet_id=1)=300.00,'Ledger net mismatch');
SELECT w.balance,(SELECT SUM(CASE WHEN entry_type='CREDIT' THEN amount ELSE -amount END) FROM wallet_ledger l WHERE l.wallet_id=w.wallet_id) AS ledger_net FROM wallets w;
SELECT '07_wallet_payment_test: PASS' AS test_result;
