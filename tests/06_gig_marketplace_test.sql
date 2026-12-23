USE job_portal;
START TRANSACTION;
CALL assert_true((SELECT COUNT(*) FROM gig_requests gr JOIN gig_applications ga ON ga.gig_request_id=gr.gig_request_id JOIN gig_assignments gass ON gass.gig_application_id=ga.gig_application_id)=1,'Gig assignment missing');
CALL assert_true((SELECT external_handoff_reference='EXT-HANDOFF-001' FROM gig_assignments WHERE assignment_id=1),'External handoff missing');
CALL assert_true((SELECT rating=5 FROM gig_ratings WHERE assignment_id=1),'Gig rating missing');
SELECT gr.title,ga.application_status,gass.external_handoff_reference,gr.status FROM gig_requests gr JOIN gig_applications ga ON ga.gig_request_id=gr.gig_request_id JOIN gig_assignments gass ON gass.gig_application_id=ga.gig_application_id;
ROLLBACK;
SELECT '06_gig_marketplace_test: PASS' AS test_result;
