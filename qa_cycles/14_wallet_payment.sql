USE job_portal;
CALL assert_true((SELECT balance=1300 FROM wallets WHERE wallet_id=1),'Wallet balance incorrect');
CALL assert_true((SELECT COUNT(*) FROM payment_transactions WHERE payment_reference='PAY-001')=1,'Payment reference missing');
CALL assert_true((SELECT COUNT(*) FROM wallet_ledger WHERE entry_type='CREDIT')>=1,'Ledger credit missing');
CALL assert_true((SELECT COUNT(*) FROM wallet_ledger WHERE entry_type='DEBIT')>=1,'Ledger debit missing');
SELECT 'CYCLE 14 Wallet and Payment Testing: PASS' AS cycle_result;
