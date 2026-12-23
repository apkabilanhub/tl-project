USE job_portal;
CALL assert_true((SELECT COUNT(*) FROM gig_requests gr JOIN gig_applications ga ON ga.gig_request_id=gr.gig_request_id JOIN gig_assignments gass ON gass.gig_application_id=ga.gig_application_id)>=1,'Gig assignment missing');
CALL assert_true((SELECT COUNT(*) FROM gig_ratings)>=1,'Gig rating missing');
SELECT 'CYCLE 11 Gig Marketplace Testing: PASS' AS cycle_result;
