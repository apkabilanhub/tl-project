CREATE DATABASE IF NOT EXISTS job_portal;
USE job_portal;

SET FOREIGN_KEY_CHECKS = 0;
DROP VIEW IF EXISTS analytics_application_summary, analytics_wallet_summary;
DROP TABLE IF EXISTS payment_idempotency, resume_parsed_data,
    recruiter_application_note, interview_schedule,
    password_reset_token, refresh_session, saved_job,
    candidate_job_matches,
    feature_flag, salary_benchmark, company_rating, social_share_event,
    integration_event, identity_verification, session_revocation, login_attempt,
    credential, consent_record, notification_delivery, job_questionnaire_answer,
    job_questionnaire, profile_download_history, candidate_activity_log,
    profile_view_history, course_enrollment, candidate_assessment,
    candidate_project, candidate_resume, candidate_language,
    candidate_work_experience, community_reaction, community_post,
    support_ticket, faq,
    audit_log, audit_events, role_permissions, blocked_entities,
    job_alerts, notifications, notification_types, user_preferences,
    country_lookup, industry_lookup,
    consultant_shortlists, consultant_assignments, sourcing_requests,
    gig_ratings, gig_assignments, gig_applications, gig_requests,
    session_devices, login_sessions, devices,
    wallet_transactions, wallet_ledger, wallets, payment_transactions,
    licence_assignments, subscription_licences, subscription_plans,
    interview_feedback, interviews, interview_rounds, offers, hires,
    job_applications, applications, application_status_history,
    job_skills, candidate_skills, candidate_certifications, candidate_profiles,
    job_postings, job_categories, recruiters, companies, company_locations,
    certifications, skills, candidate_education, candidates,
    organisation_recruiters, organisations, employers, users;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(150) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    role_name VARCHAR(30) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    blocked BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE country_lookup (
    country_id INT AUTO_INCREMENT PRIMARY KEY,
    country_code CHAR(2) NOT NULL UNIQUE,
    country_name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE industry_lookup (
    industry_id INT AUTO_INCREMENT PRIMARY KEY,
    industry_name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE location_lookup (
    location_id INT AUTO_INCREMENT PRIMARY KEY,
    country_id INT NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100),
    UNIQUE KEY uq_country_city_state (country_id, city, state),
    FOREIGN KEY (country_id) REFERENCES country_lookup(country_id)
);

CREATE TABLE notification_types (
    notification_type_id INT AUTO_INCREMENT PRIMARY KEY,
    type_name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE user_preferences (
    preference_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    email_notifications BOOLEAN NOT NULL DEFAULT TRUE,
    push_notifications BOOLEAN NOT NULL DEFAULT TRUE,
    job_alerts BOOLEAN NOT NULL DEFAULT TRUE,
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE TABLE notifications (
    notification_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    notification_type_id INT NOT NULL,
    title VARCHAR(150) NOT NULL,
    message VARCHAR(500) NOT NULL,
    read_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (notification_type_id) REFERENCES notification_types(notification_type_id)
);

CREATE TABLE job_alerts (
    job_alert_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    keyword VARCHAR(100),
    location VARCHAR(100),
    category_name VARCHAR(100),
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE TABLE employers (
    employer_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    company_name VARCHAR(150) NOT NULL UNIQUE,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE TABLE organisations (
    organisation_id INT AUTO_INCREMENT PRIMARY KEY,
    employer_id INT NOT NULL,
    organisation_name VARCHAR(150) NOT NULL,
    registration_number VARCHAR(50),
    FOREIGN KEY (employer_id) REFERENCES employers(employer_id)
);

CREATE TABLE organisation_recruiters (
    organisation_id INT NOT NULL,
    recruiter_user_id INT NOT NULL,
    role_name VARCHAR(50) NOT NULL DEFAULT 'RECRUITER',
    PRIMARY KEY (organisation_id, recruiter_user_id),
    FOREIGN KEY (organisation_id) REFERENCES organisations(organisation_id),
    FOREIGN KEY (recruiter_user_id) REFERENCES users(user_id)
);

CREATE TABLE candidates (
    candidate_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    gender VARCHAR(20),
    city VARCHAR(100),
    registration_date DATE NOT NULL,
    candidate_status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE TABLE candidate_education (
    education_id INT AUTO_INCREMENT PRIMARY KEY,
    candidate_id INT NOT NULL,
    qualification VARCHAR(150) NOT NULL,
    institution VARCHAR(150),
    completion_year INT,
    FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id)
);

CREATE TABLE candidate_profiles (
    profile_id INT AUTO_INCREMENT PRIMARY KEY,
    candidate_id INT NOT NULL UNIQUE,
    highest_qualification VARCHAR(100),
    total_experience DECIMAL(3,1) NOT NULL DEFAULT 0,
    current_job_title VARCHAR(100),
    current_company VARCHAR(100),
    expected_salary DECIMAL(12,2) NOT NULL DEFAULT 0,
    resume_link VARCHAR(255),
    FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id)
);

CREATE TABLE skills (
    skill_id INT AUTO_INCREMENT PRIMARY KEY,
    skill_name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE candidate_skills (
    candidate_skill_id INT AUTO_INCREMENT PRIMARY KEY,
    candidate_id INT NOT NULL,
    skill_id INT NOT NULL,
    proficiency_level VARCHAR(50),
    UNIQUE KEY uq_candidate_skill (candidate_id, skill_id),
    FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id),
    FOREIGN KEY (skill_id) REFERENCES skills(skill_id)
);

CREATE TABLE certifications (
    certification_id INT AUTO_INCREMENT PRIMARY KEY,
    certification_name VARCHAR(150) NOT NULL,
    provider VARCHAR(100)
);

CREATE TABLE candidate_certifications (
    candidate_certification_id INT AUTO_INCREMENT PRIMARY KEY,
    candidate_id INT NOT NULL,
    certification_id INT NOT NULL,
    completion_date DATE,
    UNIQUE KEY uq_candidate_certification (candidate_id, certification_id),
    FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id),
    FOREIGN KEY (certification_id) REFERENCES certifications(certification_id)
);

CREATE TABLE companies (
    company_id INT AUTO_INCREMENT PRIMARY KEY,
    company_name VARCHAR(150) NOT NULL,
    industry VARCHAR(100),
    founded_year INT,
    website VARCHAR(255),
    company_description TEXT
);

CREATE TABLE company_locations (
    location_id INT AUTO_INCREMENT PRIMARY KEY,
    company_id INT NOT NULL,
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100),
    FOREIGN KEY (company_id) REFERENCES companies(company_id)
);

CREATE TABLE recruiters (
    recruiter_id INT AUTO_INCREMENT PRIMARY KEY,
    organisation_id INT,
    user_id INT,
    company_id INT,
    recruiter_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    phone VARCHAR(20),
    FOREIGN KEY (organisation_id) REFERENCES organisations(organisation_id),
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (company_id) REFERENCES companies(company_id)
);

CREATE TABLE job_categories (
    category_id INT AUTO_INCREMENT PRIMARY KEY,
    category_name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE job_postings (
    job_id INT AUTO_INCREMENT PRIMARY KEY,
    organisation_id INT,
    company_id INT,
    recruiter_id INT,
    category_id INT,
    job_title VARCHAR(150) NOT NULL,
    job_type VARCHAR(50),
    experience_required INT NOT NULL DEFAULT 0,
    salary_min DECIMAL(12,2) NOT NULL,
    salary_max DECIMAL(12,2) NOT NULL,
    posted_date DATE NOT NULL,
    availability_status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    consultant_allowed BOOLEAN NOT NULL DEFAULT FALSE,
    job_description TEXT,
    responsibilities TEXT,
    requirements TEXT,
    benefits TEXT,
    FOREIGN KEY (organisation_id) REFERENCES organisations(organisation_id),
    FOREIGN KEY (company_id) REFERENCES companies(company_id),
    FOREIGN KEY (recruiter_id) REFERENCES recruiters(recruiter_id),
    FOREIGN KEY (category_id) REFERENCES job_categories(category_id),
    CONSTRAINT chk_salary_range CHECK (salary_min >= 0 AND salary_max >= salary_min)
);

CREATE TABLE job_skills (
    job_skill_id INT AUTO_INCREMENT PRIMARY KEY,
    job_id INT NOT NULL,
    skill_id INT NOT NULL,
    UNIQUE KEY uq_job_skill (job_id, skill_id),
    FOREIGN KEY (job_id) REFERENCES job_postings(job_id),
    FOREIGN KEY (skill_id) REFERENCES skills(skill_id)
);

CREATE TABLE applications (
    application_id INT AUTO_INCREMENT PRIMARY KEY,
    candidate_id INT NOT NULL,
    job_id INT NOT NULL,
    application_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(50) NOT NULL DEFAULT 'APPLIED',
    resume_url VARCHAR(255),
    cover_letter VARCHAR(3000),
    submitted_via VARCHAR(50) NOT NULL DEFAULT 'WEB',
    UNIQUE KEY uq_candidate_job_application (candidate_id, job_id),
    FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id),
    FOREIGN KEY (job_id) REFERENCES job_postings(job_id)
);

CREATE TABLE job_applications (
    application_id INT AUTO_INCREMENT PRIMARY KEY,
    candidate_id INT NOT NULL,
    job_id INT NOT NULL,
    application_date DATE NOT NULL,
    application_status VARCHAR(50) NOT NULL DEFAULT 'APPLIED',
    UNIQUE KEY uq_candidate_job_application_dup (candidate_id, job_id),
    FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id),
    FOREIGN KEY (job_id) REFERENCES job_postings(job_id)
);

CREATE TABLE application_status_history (
    history_id INT AUTO_INCREMENT PRIMARY KEY,
    application_id INT NOT NULL,
    old_status VARCHAR(50),
    new_status VARCHAR(50) NOT NULL,
    changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (application_id) REFERENCES applications(application_id)
);

CREATE TABLE interview_rounds (
    round_id INT AUTO_INCREMENT PRIMARY KEY,
    round_name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE interviews (
    interview_id INT AUTO_INCREMENT PRIMARY KEY,
    application_id INT NOT NULL,
    round_id INT NOT NULL,
    interview_date DATETIME NOT NULL,
    interviewer_name VARCHAR(100),
    FOREIGN KEY (application_id) REFERENCES applications(application_id),
    FOREIGN KEY (round_id) REFERENCES interview_rounds(round_id)
);

CREATE TABLE interview_feedback (
    feedback_id INT AUTO_INCREMENT PRIMARY KEY,
    interview_id INT NOT NULL,
    rating INT NOT NULL,
    comments VARCHAR(500),
    result VARCHAR(50),
    FOREIGN KEY (interview_id) REFERENCES interviews(interview_id),
    CONSTRAINT chk_rating CHECK (rating BETWEEN 1 AND 5)
);

CREATE TABLE interview_schedule (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    application_id INT NOT NULL,
    interviewer_user_id INT,
    scheduled_at TIMESTAMP NOT NULL,
    duration_minutes INT NOT NULL DEFAULT 60,
    meeting_url VARCHAR(2048),
    interview_status VARCHAR(50) NOT NULL DEFAULT 'SCHEDULED',
    notes VARCHAR(2000),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (application_id) REFERENCES applications(application_id),
    FOREIGN KEY (interviewer_user_id) REFERENCES users(user_id),
    CONSTRAINT chk_interview_duration CHECK (duration_minutes > 0)
);

CREATE TABLE recruiter_application_note (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    application_id INT NOT NULL,
    recruiter_user_id INT NOT NULL,
    note_text VARCHAR(3000) NOT NULL,
    is_private BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (application_id) REFERENCES applications(application_id),
    FOREIGN KEY (recruiter_user_id) REFERENCES users(user_id)
);

CREATE TABLE payment_idempotency (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    idempotency_key VARCHAR(150) NOT NULL,
    payment_provider VARCHAR(100) NOT NULL,
    request_hash CHAR(64) NOT NULL,
    provider_reference VARCHAR(255),
    response_payload JSON,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_payment_idempotency (idempotency_key, payment_provider)
);

CREATE TABLE offers (
    offer_id INT AUTO_INCREMENT PRIMARY KEY,
    application_id INT NOT NULL,
    offered_salary DECIMAL(12,2) NOT NULL,
    offer_date DATE NOT NULL,
    offer_status VARCHAR(50) NOT NULL DEFAULT 'ISSUED',
    FOREIGN KEY (application_id) REFERENCES applications(application_id),
    CONSTRAINT chk_offered_salary CHECK (offered_salary >= 0)
);

CREATE TABLE hires (
    hire_id INT AUTO_INCREMENT PRIMARY KEY,
    offer_id INT NOT NULL UNIQUE,
    joining_date DATE NOT NULL,
    employment_status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    FOREIGN KEY (offer_id) REFERENCES offers(offer_id)
);

CREATE TABLE gig_requests (
    gig_request_id INT AUTO_INCREMENT PRIMARY KEY,
    worker_user_id INT NOT NULL,
    title VARCHAR(150) NOT NULL,
    start_at DATETIME NOT NULL,
    end_at DATETIME NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    FOREIGN KEY (worker_user_id) REFERENCES users(user_id),
    CONSTRAINT chk_gig_window CHECK (end_at > start_at)
);

CREATE TABLE gig_applications (
    gig_application_id INT AUTO_INCREMENT PRIMARY KEY,
    gig_request_id INT NOT NULL,
    applicant_user_id INT NOT NULL,
    application_status VARCHAR(20) NOT NULL DEFAULT 'APPLIED',
    UNIQUE KEY uq_gig_application (gig_request_id, applicant_user_id),
    FOREIGN KEY (gig_request_id) REFERENCES gig_requests(gig_request_id),
    FOREIGN KEY (applicant_user_id) REFERENCES users(user_id)
);

CREATE TABLE gig_assignments (
    assignment_id INT AUTO_INCREMENT PRIMARY KEY,
    gig_request_id INT NOT NULL,
    gig_application_id INT NOT NULL,
    external_handoff_reference VARCHAR(150),
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    FOREIGN KEY (gig_request_id) REFERENCES gig_requests(gig_request_id),
    FOREIGN KEY (gig_application_id) REFERENCES gig_applications(gig_application_id)
);

CREATE TABLE gig_ratings (
    rating_id INT AUTO_INCREMENT PRIMARY KEY,
    assignment_id INT NOT NULL UNIQUE,
    rating INT NOT NULL,
    comments VARCHAR(500),
    FOREIGN KEY (assignment_id) REFERENCES gig_assignments(assignment_id),
    CONSTRAINT chk_gig_rating CHECK (rating BETWEEN 1 AND 5)
);

CREATE TABLE subscription_plans (
    plan_id INT AUTO_INCREMENT PRIMARY KEY,
    plan_name VARCHAR(100) NOT NULL UNIQUE,
    credit_limit INT NOT NULL,
    monthly_price DECIMAL(12,2) NOT NULL,
    CONSTRAINT chk_plan_limits CHECK (credit_limit >= 0 AND monthly_price >= 0)
);

CREATE TABLE subscription_licences (
    licence_id INT AUTO_INCREMENT PRIMARY KEY,
    plan_id INT NOT NULL,
    licence_key VARCHAR(150) NOT NULL UNIQUE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    FOREIGN KEY (plan_id) REFERENCES subscription_plans(plan_id),
    CONSTRAINT chk_subscription_period CHECK (end_date >= start_date)
);

CREATE TABLE licence_assignments (
    assignment_id INT AUTO_INCREMENT PRIMARY KEY,
    licence_id INT NOT NULL,
    user_id INT NOT NULL,
    assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (licence_id) REFERENCES subscription_licences(licence_id),
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE TABLE wallets (
    wallet_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    balance DECIMAL(12,2) NOT NULL DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    CONSTRAINT chk_wallet_balance CHECK (balance >= 0)
);

CREATE TABLE wallet_ledger (
    ledger_id INT AUTO_INCREMENT PRIMARY KEY,
    wallet_id INT NOT NULL,
    entry_type VARCHAR(20) NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    reference_type VARCHAR(50),
    reference_id INT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (wallet_id) REFERENCES wallets(wallet_id),
    CONSTRAINT chk_ledger_amount CHECK (amount >= 0)
);

CREATE TABLE wallet_transactions (
    transaction_id INT AUTO_INCREMENT PRIMARY KEY,
    wallet_id INT NOT NULL,
    transaction_type VARCHAR(20) NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (wallet_id) REFERENCES wallets(wallet_id),
    CONSTRAINT chk_transaction_amount CHECK (amount >= 0)
);

CREATE TABLE payment_transactions (
    payment_id INT AUTO_INCREMENT PRIMARY KEY,
    wallet_id INT NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    payment_reference VARCHAR(150) NOT NULL,
    payment_status VARCHAR(20) NOT NULL DEFAULT 'COMPLETED',
    paid_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_payment_reference (payment_reference),
    FOREIGN KEY (wallet_id) REFERENCES wallets(wallet_id),
    CONSTRAINT chk_payment_amount CHECK (amount > 0),
    CONSTRAINT chk_payment_reference CHECK (CHAR_LENGTH(TRIM(payment_reference)) > 0)
);

CREATE TABLE devices (
    device_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    device_name VARCHAR(150) NOT NULL,
    device_fingerprint VARCHAR(255) NOT NULL,
    UNIQUE KEY uq_user_device (user_id, device_fingerprint),
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE TABLE login_sessions (
    session_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    device_id INT NOT NULL,
    started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NULL,
    revoked_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (device_id) REFERENCES devices(device_id)
);

CREATE TABLE session_devices (
    session_id INT NOT NULL,
    device_id INT NOT NULL,
    PRIMARY KEY (session_id, device_id),
    FOREIGN KEY (session_id) REFERENCES login_sessions(session_id),
    FOREIGN KEY (device_id) REFERENCES devices(device_id)
);

CREATE TABLE sourcing_requests (
    sourcing_id INT AUTO_INCREMENT PRIMARY KEY,
    job_id INT NOT NULL,
    consultant_user_id INT NOT NULL,
    request_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (job_id) REFERENCES job_postings(job_id),
    FOREIGN KEY (consultant_user_id) REFERENCES users(user_id)
);

CREATE TABLE consultant_assignments (
    assignment_id INT AUTO_INCREMENT PRIMARY KEY,
    sourcing_id INT NOT NULL,
    consultant_user_id INT NOT NULL,
    assignment_status VARCHAR(20) NOT NULL DEFAULT 'ASSIGNED',
    FOREIGN KEY (sourcing_id) REFERENCES sourcing_requests(sourcing_id),
    FOREIGN KEY (consultant_user_id) REFERENCES users(user_id)
);

CREATE TABLE consultant_shortlists (
    shortlist_id INT AUTO_INCREMENT PRIMARY KEY,
    sourcing_id INT NOT NULL,
    candidate_id INT NOT NULL,
    decision VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    FOREIGN KEY (sourcing_id) REFERENCES sourcing_requests(sourcing_id),
    FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id)
);

CREATE TABLE blocked_entities (
    block_id INT AUTO_INCREMENT PRIMARY KEY,
    entity_type VARCHAR(30) NOT NULL,
    entity_id INT NOT NULL,
    blocked_by INT NOT NULL,
    reason VARCHAR(255),
    blocked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_block (entity_type, entity_id),
    FOREIGN KEY (blocked_by) REFERENCES users(user_id)
);

CREATE TABLE role_permissions (
    role_name VARCHAR(30) NOT NULL,
    permission_name VARCHAR(100) NOT NULL,
    allowed BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (role_name, permission_name)
);

CREATE TABLE audit_log (
    audit_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    actor_user_id INT,
    action_name VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id INT,
    details JSON,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (actor_user_id) REFERENCES users(user_id)
);

CREATE TABLE audit_events (
    event_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    actor_user_id INT,
    event_name VARCHAR(100) NOT NULL,
    event_payload JSON,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (actor_user_id) REFERENCES users(user_id)
);

CREATE TABLE credential (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    credential_version INT NOT NULL DEFAULT 1,
    last_rotated_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    UNIQUE KEY uq_credential_user (user_id),
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE TABLE refresh_session (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    refresh_token_hash CHAR(64) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    revoked_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_refresh_token_hash (refresh_token_hash),
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE TABLE password_reset_token (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    reset_token_hash CHAR(64) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    used_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_password_reset_hash (reset_token_hash),
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE TABLE consent_record (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    consent_type VARCHAR(100) NOT NULL,
    consent_version VARCHAR(20) NOT NULL,
    accepted_at TIMESTAMP NULL,
    withdrawn_at TIMESTAMP NULL,
    source VARCHAR(100) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    CONSTRAINT chk_consent_dates CHECK (withdrawn_at IS NULL OR accepted_at IS NULL OR withdrawn_at >= accepted_at)
);

CREATE TABLE candidate_work_experience (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    candidate_id INT NOT NULL,
    organisation_name VARCHAR(150) NOT NULL,
    job_title VARCHAR(150) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NULL,
    is_current BOOLEAN NOT NULL DEFAULT FALSE,
    currency_code CHAR(3),
    salary DECIMAL(12,2),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id),
    CONSTRAINT chk_work_experience_dates CHECK (end_date IS NULL OR end_date >= start_date),
    CONSTRAINT chk_work_experience_salary CHECK (salary IS NULL OR salary >= 0)
);

CREATE TABLE candidate_language (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    candidate_id INT NOT NULL,
    language_code CHAR(10) NOT NULL,
    proficiency VARCHAR(50) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    UNIQUE KEY uq_candidate_language (candidate_id, language_code),
    FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id)
);

CREATE TABLE candidate_resume (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    candidate_id INT NOT NULL,
    resume_language CHAR(10) NOT NULL,
    resume_title VARCHAR(150) NOT NULL,
    resume_body MEDIUMTEXT NULL,
    resume_url VARCHAR(255) NULL,
    version_number INT NOT NULL,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    UNIQUE KEY uq_candidate_resume_version (candidate_id, version_number),
    FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id),
    CONSTRAINT chk_resume_version_positive CHECK (version_number > 0)
);

CREATE TABLE resume_parsed_data (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    resume_id BIGINT NOT NULL,
    candidate_id INT NOT NULL,
    parsed_text MEDIUMTEXT,
    extracted_email VARCHAR(254),
    extracted_phone VARCHAR(30),
    extracted_skills JSON,
    parsing_status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    parse_error VARCHAR(500),
    parsed_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (resume_id) REFERENCES candidate_resume(id),
    FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id),
    UNIQUE KEY uq_resume_parsed (resume_id)
);

CREATE TABLE candidate_project (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    candidate_id INT NOT NULL,
    project_name VARCHAR(150) NOT NULL,
    project_role VARCHAR(150),
    start_date DATE,
    end_date DATE,
    outcome_text VARCHAR(500),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id),
    CONSTRAINT chk_candidate_project_dates CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

CREATE TABLE candidate_assessment (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    candidate_id INT NOT NULL,
    assessment_name VARCHAR(150) NOT NULL,
    score DECIMAL(6,2) NOT NULL,
    maximum_score DECIMAL(6,2) NOT NULL,
    assessed_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id),
    CONSTRAINT chk_assessment_score CHECK (score >= 0 AND maximum_score > 0 AND score <= maximum_score)
);

CREATE TABLE course_enrollment (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    candidate_id INT NOT NULL,
    course_name VARCHAR(150) NOT NULL,
    provider_name VARCHAR(150),
    enrollment_status VARCHAR(50) NOT NULL,
    completion_date DATE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id)
);

CREATE TABLE profile_view_history (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    actor_user_id INT NOT NULL,
    candidate_id INT NOT NULL,
    viewed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    credit_deduction DECIMAL(12,2) NOT NULL DEFAULT 0,
    source VARCHAR(100) NOT NULL,
    FOREIGN KEY (actor_user_id) REFERENCES users(user_id),
    FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id),
    CONSTRAINT chk_profile_view_credit CHECK (credit_deduction >= 0)
);

CREATE TABLE candidate_activity_log (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    candidate_id INT NOT NULL,
    activity_type VARCHAR(100) NOT NULL,
    activity_payload JSON,
    occurred_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id)
);

CREATE TABLE profile_download_history (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    actor_user_id INT NOT NULL,
    candidate_id INT NOT NULL,
    downloaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    currency_code CHAR(3),
    credit_deduction DECIMAL(12,2) NOT NULL DEFAULT 0,
    download_reference VARCHAR(150),
    FOREIGN KEY (actor_user_id) REFERENCES users(user_id),
    FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id),
    CONSTRAINT chk_profile_download_credit CHECK (credit_deduction >= 0)
);

CREATE TABLE job_questionnaire (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    job_id INT NOT NULL,
    title VARCHAR(150) NOT NULL,
    is_required BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (job_id) REFERENCES job_postings(job_id)
);

CREATE TABLE job_questionnaire_answer (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    application_id INT NOT NULL,
    questionnaire_id BIGINT NOT NULL,
    answer_text VARCHAR(2000) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    UNIQUE KEY uq_application_questionnaire (application_id, questionnaire_id),
    FOREIGN KEY (application_id) REFERENCES applications(application_id),
    FOREIGN KEY (questionnaire_id) REFERENCES job_questionnaire(id)
);

CREATE TABLE faq (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    language_code CHAR(10) NOT NULL,
    question_text VARCHAR(500) NOT NULL,
    answer_text VARCHAR(2000) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL
);

CREATE TABLE support_ticket (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    requester_user_id INT NOT NULL,
    subject VARCHAR(150) NOT NULL,
    description_text VARCHAR(2000) NOT NULL,
    status_code VARCHAR(50) NOT NULL,
    assigned_user_id INT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (requester_user_id) REFERENCES users(user_id),
    FOREIGN KEY (assigned_user_id) REFERENCES users(user_id)
);

CREATE TABLE community_post (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    author_user_id INT NOT NULL,
    post_language CHAR(10) NOT NULL,
    title VARCHAR(150),
    body_text VARCHAR(5000) NOT NULL,
    is_public BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (author_user_id) REFERENCES users(user_id)
);

CREATE TABLE community_reaction (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    post_id BIGINT NOT NULL,
    actor_user_id INT NOT NULL,
    reaction_type VARCHAR(50) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    UNIQUE KEY uq_post_reaction_actor (post_id, actor_user_id, reaction_type),
    FOREIGN KEY (post_id) REFERENCES community_post(id),
    FOREIGN KEY (actor_user_id) REFERENCES users(user_id)
);

CREATE TABLE notification_delivery (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    notification_id BIGINT NOT NULL,
    provider_name VARCHAR(100) NOT NULL,
    provider_message_id VARCHAR(150),
    delivery_status VARCHAR(50) NOT NULL,
    attempted_at TIMESTAMP NOT NULL,
    delivered_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (notification_id) REFERENCES notifications(notification_id)
);

CREATE TABLE identity_verification (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    provider_name VARCHAR(100) NOT NULL,
    verification_status VARCHAR(50) NOT NULL,
    verification_token VARCHAR(255),
    verified_at TIMESTAMP NULL,
    source_reference VARCHAR(150),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE TABLE login_attempt (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    login_identifier VARCHAR(254),
    attempted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    succeeded BOOLEAN NOT NULL,
    failure_reason VARCHAR(100),
    source_ip VARBINARY(16),
    device_fingerprint VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(user_id)
);

CREATE TABLE session_revocation (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    session_id INT NOT NULL,
    revoked_by_user_id INT NOT NULL,
    revoked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reason VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (session_id) REFERENCES login_sessions(session_id),
    FOREIGN KEY (revoked_by_user_id) REFERENCES users(user_id)
);

CREATE TABLE integration_event (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    boundary_name VARCHAR(100) NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    external_event_id VARCHAR(150) NOT NULL,
    payload JSON,
    processed_at TIMESTAMP NULL,
    processing_status VARCHAR(50) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    UNIQUE KEY uq_integration_external_event (boundary_name, external_event_id)
);

CREATE TABLE social_share_event (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    actor_user_id INT NOT NULL,
    target_type VARCHAR(50) NOT NULL,
    target_id BIGINT NOT NULL,
    platform_name VARCHAR(100) NOT NULL,
    outbound_url VARCHAR(2048) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (actor_user_id) REFERENCES users(user_id)
);

CREATE TABLE salary_benchmark (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    job_role VARCHAR(150) NOT NULL,
    city VARCHAR(100),
    experience_years INT NOT NULL,
    currency_code CHAR(3) NOT NULL,
    salary_min DECIMAL(12,2) NOT NULL,
    salary_median DECIMAL(12,2) NOT NULL,
    salary_max DECIMAL(12,2) NOT NULL,
    source_name VARCHAR(150) NOT NULL,
    refresh_date DATE NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    CONSTRAINT chk_salary_benchmark CHECK (salary_min >= 0 AND salary_median >= salary_min AND salary_max >= salary_median)
);

CREATE TABLE company_rating (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    company_id INT NOT NULL,
    rating DECIMAL(3,2) NOT NULL,
    review_count INT NOT NULL,
    source_name VARCHAR(150) NOT NULL,
    refresh_date DATE NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (company_id) REFERENCES companies(company_id),
    CONSTRAINT chk_company_rating CHECK (rating >= 0 AND rating <= 5 AND review_count >= 0)
);

CREATE TABLE feature_flag (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    flag_key VARCHAR(150) NOT NULL UNIQUE,
    flag_description VARCHAR(500),
    is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    rollout_percentage DECIMAL(5,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by BIGINT,
    deleted_at TIMESTAMP NULL,
    CONSTRAINT chk_feature_rollout CHECK (rollout_percentage >= 0 AND rollout_percentage <= 100)
);

DELIMITER //
CREATE PROCEDURE assert_true(IN condition_value BOOLEAN, IN message_text VARCHAR(255))
BEGIN
    IF NOT COALESCE(condition_value, FALSE) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = message_text;
    END IF;
END//
DELIMITER ;

CREATE INDEX idx_job_postings_status ON job_postings(availability_status);
CREATE INDEX idx_job_postings_title ON job_postings(job_title);
CREATE INDEX idx_applications_candidate ON applications(candidate_id);
CREATE INDEX idx_applications_job_status ON applications(job_id, status);
CREATE INDEX idx_wallet_ledger_wallet ON wallet_ledger(wallet_id);
CREATE INDEX idx_login_sessions_user_active ON login_sessions(user_id, revoked_at);
CREATE INDEX idx_sourcing_status ON sourcing_requests(request_status);
CREATE INDEX idx_audit_created ON audit_log(created_at);

CREATE VIEW analytics_application_summary AS
SELECT j.job_id, j.job_title, a.status, COUNT(*) AS application_count
FROM applications a
JOIN job_postings j ON j.job_id = a.job_id
GROUP BY j.job_id, j.job_title, a.status;

CREATE VIEW analytics_wallet_summary AS
SELECT u.user_id, u.full_name,
       w.balance,
       SUM(CASE WHEN l.entry_type = 'CREDIT' THEN l.amount ELSE 0 END) AS credited,
       SUM(CASE WHEN l.entry_type = 'DEBIT' THEN l.amount ELSE 0 END) AS debited
FROM users u
JOIN wallets w ON w.user_id = u.user_id
LEFT JOIN wallet_ledger l ON l.wallet_id = w.wallet_id
GROUP BY u.user_id, u.full_name, w.balance;

CREATE TABLE saved_job (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    candidate_id INT NOT NULL,
    job_id INT NOT NULL,
    saved_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_saved_job_candidate_job (candidate_id, job_id),
    FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id),
    FOREIGN KEY (job_id) REFERENCES job_postings(job_id)
);

CREATE TABLE candidate_job_matches (
    candidate_id INT NOT NULL,
    job_id INT NOT NULL,
    skill_match_score DECIMAL(5,2) NOT NULL DEFAULT 0,
    experience_score DECIMAL(5,2) NOT NULL DEFAULT 0,
    education_score DECIMAL(5,2) NOT NULL DEFAULT 0,
    location_score DECIMAL(5,2) NOT NULL DEFAULT 0,
    salary_score DECIMAL(5,2) NOT NULL DEFAULT 0,
    final_score DECIMAL(5,2) NOT NULL DEFAULT 0,
    candidate_rank INT NOT NULL,
    calculated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (candidate_id, job_id),
    FOREIGN KEY (candidate_id) REFERENCES candidates(candidate_id),
    FOREIGN KEY (job_id) REFERENCES job_postings(job_id)
);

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

DELIMITER //
CREATE TRIGGER trg_application_status_history
AFTER UPDATE ON applications
FOR EACH ROW
BEGIN
    IF OLD.status <> NEW.status THEN
        INSERT INTO application_status_history(application_id, old_status, new_status)
        VALUES (NEW.application_id, OLD.status, NEW.status);
    END IF;
END//

CREATE TRIGGER trg_application_status_validation
BEFORE UPDATE ON applications
FOR EACH ROW
BEGIN
    IF NEW.status NOT IN (
        'APPLIED','SHORTLISTED','INTERVIEW','OFFERED','SELECTED','REJECTED','WITHDRAWN','COMPLETED'
    ) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Invalid application status';
    END IF;
END//

CREATE TRIGGER trg_wallet_recharge
AFTER INSERT ON wallet_transactions
FOR EACH ROW
BEGIN
    IF NEW.transaction_type = 'RECHARGE' THEN
        UPDATE wallets SET balance = balance + NEW.amount WHERE wallet_id = NEW.wallet_id;
    ELSEIF NEW.transaction_type = 'CONSUME' THEN
        UPDATE wallets SET balance = balance - NEW.amount WHERE wallet_id = NEW.wallet_id;
    END IF;
END//

CREATE TRIGGER trg_devices_session_limit
BEFORE INSERT ON login_sessions
FOR EACH ROW
BEGIN
    IF (SELECT COUNT(*) FROM login_sessions
        WHERE user_id = NEW.user_id
          AND revoked_at IS NULL
          AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)) >= 3 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Maximum of 3 active devices exceeded';
    END IF;
END//

CREATE TRIGGER trg_gig_assignment_window
BEFORE INSERT ON gig_assignments
FOR EACH ROW
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM gig_applications ga
        JOIN gig_requests gr ON gr.gig_request_id = ga.gig_request_id
        WHERE ga.gig_application_id = NEW.gig_application_id
          AND ga.application_status = 'ACCEPTED'
          AND gr.status = 'OPEN'
    ) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Gig assignment requires an accepted application for an open gig';
    END IF;
END//

CREATE TRIGGER trg_audit_log_no_update
BEFORE UPDATE ON audit_log
FOR EACH ROW
BEGIN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Audit records cannot be updated';
END//

CREATE TRIGGER trg_audit_log_no_delete
BEFORE DELETE ON audit_log
FOR EACH ROW
BEGIN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Audit records cannot be deleted';
END//

CREATE TRIGGER trg_subscription_period_overlap
BEFORE INSERT ON subscription_licences
FOR EACH ROW
BEGIN
    IF NEW.end_date < CURRENT_DATE THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Subscription licence cannot start in an expired period';
    ELSEIF EXISTS (
        SELECT 1 FROM subscription_licences
        WHERE plan_id = NEW.plan_id
          AND NEW.start_date <= end_date
          AND start_date <= NEW.end_date
    ) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Duplicate or overlapping subscription period';
    END IF;
END//

CREATE TRIGGER trg_blocked_candidate_application
BEFORE INSERT ON applications
FOR EACH ROW
BEGIN
    IF EXISTS (
        SELECT 1 FROM job_postings
        WHERE job_id = NEW.job_id
          AND availability_status <> 'OPEN'
    ) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Applications are allowed only for open jobs';
    ELSEIF EXISTS (
        SELECT 1 FROM candidates
        WHERE candidate_id = NEW.candidate_id
          AND candidate_status = 'BLOCKED'
    ) OR EXISTS (
        SELECT 1 FROM blocked_entities
        WHERE entity_type = 'CANDIDATE'
          AND entity_id = NEW.candidate_id
    ) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Blocked candidate cannot apply';
    END IF;
END//
DELIMITER ;
