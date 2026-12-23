USE job_portal;

START TRANSACTION;
CALL refresh_candidate_job_matches();

CALL assert_true(
    (SELECT COUNT(*) FROM candidate_job_matches) >= 1,
    'Candidate-job matches are missing'
);
CALL assert_true(
    (SELECT COUNT(*) FROM candidate_job_matches
     WHERE candidate_id = 1 AND job_id = 1
       AND skill_match_score >= 90
       AND final_score >= 90) = 1,
    'Expected demonstration match score was not produced'
);
CALL assert_true(
    (SELECT COUNT(*) FROM candidate_job_matches
     WHERE candidate_rank = 1) >= 1,
    'Top-ranked job is missing'
);

SELECT candidate_id, job_id, skill_match_score, experience_score,
       education_score, location_score, salary_score,
       final_score, candidate_rank
FROM candidate_job_matches
ORDER BY candidate_id, candidate_rank;
ROLLBACK;

SELECT '16_candidate_job_matching_test: PASS' AS test_result;
