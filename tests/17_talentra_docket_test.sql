USE job_portal;

CALL assert_true(
    (SELECT COUNT(*) FROM information_schema.tables
     WHERE table_schema = 'job_portal'
       AND table_name IN (
         'candidate_work_experience','candidate_language','candidate_resume',
         'candidate_project','candidate_assessment','course_enrollment',
         'profile_view_history','candidate_activity_log',
         'profile_download_history','job_questionnaire','job_questionnaire_answer',
         'support_ticket','faq','community_post','community_reaction',
         'notification_delivery','consent_record','credential',
         'login_attempt','session_revocation','identity_verification',
         'integration_event','salary_benchmark','company_rating','feature_flag'
       )) = 25,
    'Required Talentra docket entities are missing'
);

CALL assert_true(
    (SELECT COUNT(*) FROM candidate_job_matches) >= 1,
    'Candidate-job matching data is missing'
);

SELECT '17_talentra_docket_test: PASS' AS test_result;
