-- Run against the existing job_portal database after deploying the updated schema code.
-- Replaces only the matching procedures. Existing tables and records are retained.
USE job_portal;
DROP PROCEDURE IF EXISTS refresh_candidate_job_matches;
DROP PROCEDURE IF EXISTS refresh_candidate_job_matches_for_candidate;
DELIMITER //
CREATE PROCEDURE refresh_candidate_job_matches_for_candidate(IN p_candidate_id INT)
BEGIN
    DELETE FROM candidate_job_matches
    WHERE p_candidate_id IS NULL OR candidate_id = p_candidate_id;

    INSERT INTO candidate_job_matches (
        candidate_id, job_id, skill_match_score, experience_score,
        education_score, location_score, salary_score, final_score, candidate_rank
    )
    WITH open_jobs AS (
        SELECT job_id, company_id, experience_required, salary_min, salary_max
        FROM job_postings
        WHERE availability_status = 'OPEN'
    ),
    job_document_count AS (
        SELECT COUNT(*) AS document_count FROM open_jobs
    ),
    job_skill_frequency AS (
        SELECT js.skill_id, COUNT(DISTINCT js.job_id) AS document_frequency
        FROM job_skills js
        JOIN open_jobs j ON j.job_id = js.job_id
        GROUP BY js.skill_id
    ),
    skill_idf AS (
        SELECT jsf.skill_id,
               LN((1 + jd.document_count) / (1 + jsf.document_frequency)) + 1 AS idf
        FROM job_skill_frequency jsf
        CROSS JOIN job_document_count jd
    ),
    candidate_norm AS (
        SELECT cs.candidate_id,
               SUM(si.idf * si.idf) AS norm_squared
        FROM candidate_skills cs
        JOIN skill_idf si ON si.skill_id = cs.skill_id
        WHERE p_candidate_id IS NULL OR cs.candidate_id = p_candidate_id
        GROUP BY cs.candidate_id
    ),
    job_norm AS (
        SELECT js.job_id,
               SUM(si.idf * si.idf) AS norm_squared
        FROM job_skills js
        JOIN skill_idf si ON si.skill_id = js.skill_id
        JOIN open_jobs j ON j.job_id = js.job_id
        GROUP BY js.job_id
    ),
    match_dot AS (
        SELECT cs.candidate_id, js.job_id,
               SUM(si.idf * si.idf) AS dot_product
        FROM candidate_skills cs
        JOIN job_skills js ON js.skill_id = cs.skill_id
        JOIN skill_idf si ON si.skill_id = cs.skill_id
        JOIN open_jobs j ON j.job_id = js.job_id
        WHERE p_candidate_id IS NULL OR cs.candidate_id = p_candidate_id
        GROUP BY cs.candidate_id, js.job_id
    ),
    pair_scores AS (
        SELECT c.candidate_id, j.job_id,
               CASE
                   WHEN COALESCE(cn.norm_squared, 0) = 0
                     OR COALESCE(jn.norm_squared, 0) = 0 THEN 0
                   ELSE LEAST(100,
                        COALESCE(md.dot_product, 0)
                        / (SQRT(cn.norm_squared) * SQRT(jn.norm_squared)) * 100)
               END AS skill_match_score,
               CASE
                   WHEN j.experience_required <= 0 THEN 100
                   ELSE LEAST(100,
                        COALESCE(cp.total_experience, 0) / j.experience_required * 100)
               END AS experience_score,
               CASE WHEN cp.highest_qualification IS NOT NULL THEN 100 ELSE 0 END AS education_score,
               CASE
                   WHEN NOT EXISTS (
                       SELECT 1 FROM company_locations cl
                       WHERE cl.company_id = j.company_id
                   ) THEN 100
                   WHEN EXISTS (
                       SELECT 1 FROM company_locations cl
                       WHERE cl.company_id = j.company_id
                         AND LOWER(COALESCE(cl.city, '')) = LOWER(COALESCE(c.city, ''))
                   ) THEN 100
                   ELSE 50
               END AS location_score,
               CASE
                   WHEN COALESCE(cp.expected_salary, 0) = 0 THEN 100
                   WHEN cp.expected_salary BETWEEN j.salary_min AND j.salary_max THEN 100
                   WHEN cp.expected_salary < j.salary_min THEN
                       GREATEST(0, 100 - ((j.salary_min - cp.expected_salary) / j.salary_min * 100))
                   ELSE
                       GREATEST(0, 100 - ((cp.expected_salary - j.salary_max) / j.salary_max * 100))
               END AS salary_score
        FROM candidates c
        JOIN candidate_profiles cp ON cp.candidate_id = c.candidate_id
        CROSS JOIN open_jobs j
        LEFT JOIN candidate_norm cn ON cn.candidate_id = c.candidate_id
        LEFT JOIN job_norm jn ON jn.job_id = j.job_id
        LEFT JOIN match_dot md ON md.candidate_id = c.candidate_id AND md.job_id = j.job_id
        WHERE p_candidate_id IS NULL OR c.candidate_id = p_candidate_id
    ),
    weighted_scores AS (
        SELECT candidate_id, job_id,
               skill_match_score, experience_score, education_score,
               location_score, salary_score,
               (skill_match_score * 0.40)
             + (experience_score * 0.25)
             + (education_score * 0.15)
             + (location_score * 0.10)
             + (salary_score * 0.10) AS final_score
        FROM pair_scores
    ),
    ranked_matches AS (
        SELECT *,
               RANK() OVER (
                   PARTITION BY candidate_id
                   ORDER BY final_score DESC, job_id ASC
               ) AS candidate_rank
        FROM weighted_scores
    )
    SELECT candidate_id, job_id, skill_match_score, experience_score,
           education_score, location_score, salary_score,
           ROUND(final_score, 2), candidate_rank
    FROM ranked_matches;
END//

CREATE PROCEDURE refresh_candidate_job_matches()
BEGIN
    CALL refresh_candidate_job_matches_for_candidate(NULL);
END//
DELIMITER ;
