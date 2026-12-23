USE job_portal;

INSERT INTO users(email, full_name, role_name, password_hash) VALUES
('candidate1@example.com','Asha Kumar','CANDIDATE','$2b$10$SZGRSsNgIHIQIkB407d2b.plEYRgj6/0bzrhHaIcZnWPyndWIyi52'),
('employer1@example.com','Acme Employer','EMPLOYER','$2b$10$SZGRSsNgIHIQIkB407d2b.plEYRgj6/0bzrhHaIcZnWPyndWIyi52'),
('recruiter1@example.com','Acme Recruiter','RECRUITER','$2b$10$SZGRSsNgIHIQIkB407d2b.plEYRgj6/0bzrhHaIcZnWPyndWIyi52'),
('worker1@example.com','Demo Gig Worker','GIG_WORKER','$2b$10$SZGRSsNgIHIQIkB407d2b.plEYRgj6/0bzrhHaIcZnWPyndWIyi52'),
('consultant1@example.com','Demo Consultant','CONSULTANT','$2b$10$SZGRSsNgIHIQIkB407d2b.plEYRgj6/0bzrhHaIcZnWPyndWIyi52'),
('candidate2@example.com','Arjun Mehta','CANDIDATE','$2b$10$SZGRSsNgIHIQIkB407d2b.plEYRgj6/0bzrhHaIcZnWPyndWIyi52'),
('candidate3@example.com','Priya Sharma','CANDIDATE','$2b$10$SZGRSsNgIHIQIkB407d2b.plEYRgj6/0bzrhHaIcZnWPyndWIyi52'),
('employer2@example.com','Nova Employer','EMPLOYER','$2b$10$SZGRSsNgIHIQIkB407d2b.plEYRgj6/0bzrhHaIcZnWPyndWIyi52'),
('recruiter2@example.com','Nova Recruiter','RECRUITER','$2b$10$SZGRSsNgIHIQIkB407d2b.plEYRgj6/0bzrhHaIcZnWPyndWIyi52'),
('employer3@example.com','PeopleFirst Employer','EMPLOYER','$2b$10$SZGRSsNgIHIQIkB407d2b.plEYRgj6/0bzrhHaIcZnWPyndWIyi52');
INSERT INTO users(email, full_name, role_name, password_hash)
VALUES ('admin1@example.com','Job Portal Admin','ADMIN','$2b$10$SZGRSsNgIHIQIkB407d2b.plEYRgj6/0bzrhHaIcZnWPyndWIyi52');

INSERT INTO country_lookup(country_code, country_name) VALUES
('IN','India'),('US','United States');
INSERT INTO industry_lookup(industry_name) VALUES
('Analytics'),('Information Technology'),('Human Resources');
INSERT INTO location_lookup(country_id, city, state) VALUES
(1,'Chennai','Tamil Nadu'),(1,'Bengaluru','Karnataka');

INSERT INTO notification_types(type_name) VALUES
('APPLICATION_STATUS'),('JOB_ALERT'),('PAYMENT'),('SESSION');
INSERT INTO user_preferences(user_id, email_notifications, push_notifications, job_alerts) VALUES
(1,TRUE,TRUE,TRUE),(2,TRUE,FALSE,TRUE);
INSERT INTO job_alerts(user_id, keyword, location, category_name, enabled) VALUES
(1,'Data Analyst','Chennai','Data Science',TRUE);
INSERT INTO notifications(user_id, notification_type_id, title, message)
VALUES (1,1,'Application updated','Your application status changed to SHORTLISTED');

INSERT INTO candidates(user_id, first_name, last_name, gender, city, registration_date)
VALUES
(1,'Asha','Kumar','female','Chennai','2026-01-10'),
(6,'Arjun','Mehta','male','Bengaluru','2026-01-18'),
(7,'Priya','Sharma','female','Chennai','2026-02-02');
INSERT INTO candidate_profiles(candidate_id, highest_qualification, total_experience, current_job_title, expected_salary, resume_link)
VALUES
(1,'M.Sc Data Science',3.0,'Data Analyst',900000,'resume_demo.pdf'),
(2,'B.Tech Computer Science',4.0,'Full Stack Developer',1400000,'arjun_resume.pdf'),
(3,'MBA Human Resources',5.0,'HR Manager',1200000,'priya_resume.pdf');
INSERT INTO candidate_education(candidate_id, qualification, institution, completion_year)
VALUES
(1,'M.Sc Data Science','Demo University',2023),
(2,'B.Tech Computer Science','Indian Institute of Technology',2022),
(3,'MBA Human Resources','Chennai Business School',2021);

INSERT INTO skills(skill_name) VALUES
('SQL'),('Python'),('Power BI'),('JavaScript'),('React'),('Node.js'),
('Java'),('AWS'),('Communication'),('Recruiting'),('Excel'),('Figma');
INSERT INTO candidate_skills(candidate_id, skill_id, proficiency_level) VALUES
(1,1,'Advanced'),(1,2,'Advanced'),(1,3,'Intermediate'),
(2,4,'Advanced'),(2,5,'Advanced'),(2,6,'Advanced'),(2,8,'Intermediate'),
(3,9,'Advanced'),(3,10,'Advanced'),(3,11,'Advanced');

INSERT INTO employers(user_id, company_name) VALUES (2,'Acme Analytics');
INSERT INTO employers(user_id, company_name) VALUES
(8,'Nova Systems'),
(10,'PeopleFirst');
INSERT INTO organisations(employer_id, organisation_name, registration_number) VALUES (1,'Acme Analytics India','REG-001');
INSERT INTO organisations(employer_id, organisation_name, registration_number) VALUES (2,'Nova Systems India','REG-002');
INSERT INTO organisation_recruiters(organisation_id, recruiter_user_id) VALUES (1,3);
INSERT INTO organisation_recruiters(organisation_id, recruiter_user_id) VALUES (2,9);
INSERT INTO recruiters(organisation_id, user_id, recruiter_name, email, phone) VALUES (1,3,'Acme Recruiter','recruiter1@example.com','555-0100');
INSERT INTO recruiters(organisation_id, user_id, recruiter_name, email, phone) VALUES (2,9,'Nova Recruiter','recruiter2@example.com','555-0200');
INSERT INTO companies(company_name, industry, founded_year, website) VALUES ('Acme Analytics','Analytics',2018,NULL);
INSERT INTO companies(company_name, industry, founded_year, website) VALUES
('Nova Systems','Information Technology',2012,NULL),
('PeopleFirst','Human Resources',2016,NULL),
('CloudNine Labs','Information Technology',2019,NULL),
('BrightBridge Finance','Financial Services',2014,NULL),
('PixelCraft Studio','Design',2020,NULL),
('GreenLeaf Logistics','Logistics',2015,NULL),
('MedixCare','Healthcare',2013,NULL),
('EduNova','Education',2017,NULL),
('Vertex Engineering','Engineering',2011,NULL),
('UrbanNest Realty','Real Estate',2018,NULL),
('Northstar Works','Professional Services',2016,NULL);
INSERT INTO company_locations(company_id, city, state, country) VALUES
(1,'Chennai','Tamil Nadu','India'),
(2,'Bengaluru','Karnataka','India'),
(3,'Chennai','Tamil Nadu','India'),
(4,'Hyderabad','Telangana','India'),
(5,'Mumbai','Maharashtra','India'),
(6,'Bengaluru','Karnataka','India'),
(7,'Chennai','Tamil Nadu','India'),
(8,'Chennai','Tamil Nadu','India'),
(9,'Hyderabad','Telangana','India'),
(10,'Pune','Maharashtra','India'),
(11,'Mumbai','Maharashtra','India'),
(12,'Bengaluru','Karnataka','India');
INSERT INTO job_categories(category_name) VALUES
('Data Science'),('Software Development'),('Human Resources'),('Design'),('Cloud Engineering');
INSERT INTO job_postings(organisation_id, company_id, recruiter_id, category_id, job_title, job_type, experience_required, salary_min, salary_max, posted_date, consultant_allowed)
VALUES
(1,1,1,1,'Data Analyst','Full-time',2,700000,1000000,'2026-01-15',TRUE),
(2,2,2,2,'Full Stack Developer','Full-time',3,1200000,1800000,'2026-02-10',TRUE),
(2,2,2,5,'Cloud Engineer','Full-time',4,1600000,2200000,'2026-02-12',TRUE),
(2,3,2,3,'Talent Acquisition Lead','Full-time',5,1000000,1500000,'2026-02-14',TRUE),
(1,1,1,1,'Business Intelligence Analyst','Hybrid',2,800000,1200000,'2026-02-16',TRUE),
(1,1,1,4,'Product Designer','Remote',3,900000,1400000,'2026-02-18',TRUE),
(2,4,2,5,'Cloud Platform Engineer','Full-time',4,1700000,2500000,'2026-02-20',TRUE),
(1,5,1,2,'Financial Analyst','Full-time',2,900000,1300000,'2026-02-21',TRUE),
(1,6,1,4,'UX Designer','Hybrid',3,1000000,1500000,'2026-02-22',TRUE),
(2,7,2,2,'Backend Java Developer','Full-time',4,1400000,2000000,'2026-02-23',TRUE),
(1,8,1,2,'Data Engineer','Full-time',3,1300000,1900000,'2026-02-24',TRUE),
(1,3,1,3,'HR Operations Specialist','Full-time',2,700000,1000000,'2026-02-25',TRUE),
(2,2,2,2,'React Developer','Remote',2,1000000,1600000,'2026-02-26',TRUE),
(2,4,2,5,'DevOps Engineer','Full-time',4,1600000,2300000,'2026-02-27',TRUE),
(1,9,1,1,'Healthcare Data Analyst','Full-time',3,900000,1400000,'2026-02-28',TRUE),
(1,10,1,2,'Python Automation Engineer','Hybrid',3,1200000,1700000,'2026-03-01',TRUE),
(1,11,1,4,'UI/Graphic Designer','Full-time',2,800000,1200000,'2026-03-02',TRUE),
(2,12,2,2,'Full Stack .NET Developer','Full-time',4,1500000,2100000,'2026-03-03',TRUE),
(1,5,1,2,'Risk and Compliance Analyst','Full-time',3,1100000,1600000,'2026-03-04',TRUE),
(2,7,2,2,'Mobile App Developer','Remote',3,1200000,1800000,'2026-03-05',TRUE),
(1,8,1,1,'SQL Reporting Analyst','Contract',2,700000,1100000,'2026-03-06',TRUE),
(1,3,1,3,'Campus Recruitment Coordinator','Contract',2,600000,900000,'2026-03-07',TRUE),
(2,9,2,5,'Solutions Architect','Full-time',7,2200000,3200000,'2026-03-08',TRUE),
(1,10,1,2,'QA Automation Engineer','Full-time',3,900000,1400000,'2026-03-09',TRUE),
(1,11,1,4,'Senior Product Designer','Full-time',5,1500000,2200000,'2026-03-10',TRUE),
(2,12,2,2,'Site Reliability Engineer','Full-time',5,1800000,2600000,'2026-03-11',TRUE),
(1,5,1,1,'Machine Learning Engineer','Full-time',4,1800000,2800000,'2026-03-12',TRUE),
(1,7,1,3,'Learning and Development Manager','Full-time',6,1200000,1800000,'2026-03-13',TRUE),
(2,2,2,2,'Frontend Engineer','Hybrid',3,1100000,1700000,'2026-03-14',TRUE),
(1,4,1,5,'Kubernetes Engineer','Full-time',5,1900000,2700000,'2026-03-15',TRUE),
(2,8,2,1,'Business Data Analyst','Remote',2,850000,1250000,'2026-03-16',TRUE),
(1,11,1,2,'Technical Program Manager','Full-time',7,2000000,3000000,'2026-03-17',TRUE);
INSERT INTO job_skills(job_id, skill_id) VALUES
(1,1),(1,2),(1,3),
(2,4),(2,5),(2,6),(2,8),
(3,8),(3,6),(3,1),
(4,10),(4,9),(4,11),
(5,1),(5,3),(5,2),
(6,12),(6,4),(6,9),
(7,8),(7,1),(7,6),
(8,1),(8,11),(8,3),
(9,12),(9,4),
(10,7),(10,6),(10,8),
(11,1),(11,2),(11,8),
(12,9),(12,10),(12,11),
(13,4),(13,5),(13,6),
(14,8),(14,6),(14,7),
(15,1),(15,2),(15,3),
(16,2),(16,8),(16,6),
(17,12),(17,4),
(18,7),(18,6),
(19,11),(19,1),
(20,4),(20,5),
(21,1),(21,3),
(22,9),(22,10),
(23,8),(23,7),
(24,6),(24,8),
(25,12),(25,4),
(26,8),(26,6),
(27,2),(27,8),
(28,9),(28,11),
(29,4),(29,5),
(30,8),(30,6),
(31,1),(31,2),
(32,9),(32,10);

DROP PROCEDURE IF EXISTS seed_demo_roles;
DELIMITER //
CREATE PROCEDURE seed_demo_roles()
BEGIN
    DECLARE role_number INT DEFAULT 33;
    WHILE role_number <= 200 DO
        INSERT INTO job_postings(
            organisation_id, company_id, recruiter_id, category_id,
            job_title, job_type, experience_required,
            salary_min, salary_max, posted_date, consultant_allowed
        )
        VALUES (
            IF(role_number MOD 2 = 0, 2, 1),
            ((role_number - 33) MOD 12) + 1,
            IF(role_number MOD 2 = 0, 2, 1),
            ((role_number - 33) MOD 5) + 1,
            CONCAT(
                ELT(((role_number - 33) MOD 12) + 1,
                    'Data','Software','Cloud','HR','Finance',
                    'Product','Operations','Quality','Security',
                    'Marketing','Design','Project'),
                ' ',
                ELT(((role_number - 33) MOD 8) + 1,
                    'Analyst','Engineer','Specialist','Coordinator',
                    'Manager','Developer','Consultant','Architect')
            ),
            ELT(((role_number - 33) MOD 4) + 1,
                'Full-time','Hybrid','Remote','Contract'),
            role_number MOD 8,
            600000 + ((role_number MOD 20) * 25000),
            1100000 + ((role_number MOD 24) * 50000),
            DATE_ADD('2026-03-18', INTERVAL (role_number - 33) DAY),
            role_number MOD 3 = 0
        );

        SET @generated_job_id = LAST_INSERT_ID();
        INSERT IGNORE INTO job_skills(job_id, skill_id)
        VALUES
            (@generated_job_id, ((role_number - 33) MOD 12) + 1),
            (@generated_job_id, ((role_number - 29) MOD 12) + 1);

        SET role_number = role_number + 1;
    END WHILE;
END//
DELIMITER ;

CALL seed_demo_roles();
DROP PROCEDURE seed_demo_roles;

INSERT INTO applications(candidate_id, job_id, status) VALUES (1,1,'APPLIED');
INSERT INTO application_status_history(application_id, old_status, new_status) VALUES (1,NULL,'APPLIED');
INSERT INTO interview_rounds(round_name) VALUES ('Technical'),('HR');
INSERT INTO interviews(application_id, round_id, interview_date, interviewer_name)
VALUES (1,1,'2026-02-10 10:00:00','Demo Interviewer');
INSERT INTO interview_feedback(interview_id, rating, comments, result)
VALUES (1,5,'Strong SQL and analytics skills','PASS');
UPDATE applications SET status='SHORTLISTED' WHERE application_id=1;
INSERT INTO offers(application_id, offered_salary, offer_date, offer_status) VALUES (1,950000,'2026-02-12','ISSUED');
INSERT INTO applications(candidate_id, job_id, status) VALUES
(2,2,'INTERVIEW'),
(2,3,'APPLIED'),
(3,4,'SELECTED'),
(1,5,'SHORTLISTED'),
(3,6,'REJECTED');
INSERT INTO application_status_history(application_id, old_status, new_status)
VALUES
(2,NULL,'APPLIED'),(2,'APPLIED','INTERVIEW'),
(3,NULL,'APPLIED'),(4,NULL,'APPLIED'),(4,'APPLIED','SELECTED'),
(5,NULL,'APPLIED'),(5,'APPLIED','SHORTLISTED'),(6,NULL,'APPLIED'),(6,'APPLIED','REJECTED');

INSERT INTO gig_requests(worker_user_id, title, start_at, end_at, status)
VALUES (4,'SQL Data Cleanup','2026-03-01 09:00:00','2026-03-01 17:00:00','OPEN');
INSERT INTO gig_applications(gig_request_id, applicant_user_id, application_status) VALUES (1,1,'ACCEPTED');
INSERT INTO gig_assignments(gig_request_id, gig_application_id, external_handoff_reference)
VALUES (1,1,'EXT-HANDOFF-001');
INSERT INTO gig_ratings(assignment_id, rating, comments) VALUES (1,5,'Excellent delivery');

INSERT INTO subscription_plans(plan_name, credit_limit, monthly_price) VALUES ('Standard',100,999.00);
INSERT INTO subscription_licences(plan_id, licence_key, start_date, end_date) VALUES (1,'LIC-001','2026-01-01','2026-12-31');
INSERT INTO licence_assignments(licence_id, user_id) VALUES (1,1);
INSERT INTO wallets(user_id, balance) VALUES (1,1000.00);
INSERT INTO wallet_transactions(wallet_id, transaction_type, amount) VALUES (1,'RECHARGE',500.00);
INSERT INTO wallet_ledger(wallet_id, entry_type, amount, reference_type) VALUES (1,'CREDIT',500.00,'RECHARGE');
INSERT INTO wallet_transactions(wallet_id, transaction_type, amount) VALUES (1,'CONSUME',200.00);
INSERT INTO wallet_ledger(wallet_id, entry_type, amount, reference_type) VALUES (1,'DEBIT',200.00,'ACTIVITY');
INSERT INTO payment_transactions(wallet_id, amount, payment_reference, payment_status) VALUES (1,500.00,'PAY-001','COMPLETED');

INSERT INTO devices(user_id, device_name, device_fingerprint) VALUES
(1,'Laptop','DEV-LAPTOP-001'),(1,'Phone','DEV-PHONE-001');
INSERT INTO login_sessions(user_id, device_id) VALUES (1,1),(1,2);

INSERT INTO sourcing_requests(job_id, consultant_user_id, request_status) VALUES (1,5,'PENDING');
INSERT INTO consultant_assignments(sourcing_id, consultant_user_id) VALUES (1,5);
INSERT INTO consultant_shortlists(sourcing_id, candidate_id, decision) VALUES (1,1,'PENDING');

CALL refresh_candidate_job_matches();

INSERT INTO role_permissions(role_name, permission_name, allowed) VALUES
('CANDIDATE','candidate.view',TRUE),
('RECRUITER','candidate.view',TRUE),
('RECRUITER','candidate.block',FALSE),
('EMPLOYER','candidate.view',TRUE),
('CONSULTANT','closed_requirement.view',FALSE);
INSERT INTO audit_log(actor_user_id, action_name, entity_type, entity_id, details)
VALUES (1,'candidate.registered','candidate',1,'{"source":"seed"}');

-- Populate role-specific details for the demo listings.
-- Updates missing descriptions for the demonstration companies only.
USE job_portal;
UPDATE companies SET website = NULL WHERE company_name IN ('Acme Analytics','Nova Systems','PeopleFirst','CloudNine Labs','BrightBridge Finance','PixelCraft Studio','GreenLeaf Logistics','MedixCare','EduNova','Vertex Engineering','UrbanNest Realty','Northstar Works') AND website LIKE 'https://example.com/%';
UPDATE job_postings j JOIN companies c ON c.company_id = j.company_id
SET j.job_description = COALESCE(NULLIF(TRIM(j.job_description), ''), CASE WHEN LOWER(j.job_title) LIKE '%data%' OR LOWER(j.job_title) LIKE '%analyst%' THEN 'Analyze operational data and turn findings into actionable reports.' WHEN LOWER(j.job_title) LIKE '%cloud%' OR LOWER(j.job_title) LIKE '%platform%' OR LOWER(j.job_title) LIKE '%devops%' THEN 'Help maintain cloud platforms and improve service reliability.' WHEN LOWER(j.job_title) LIKE '%developer%' OR LOWER(j.job_title) LIKE '%software%' OR LOWER(j.job_title) LIKE '%python%' OR LOWER(j.job_title) LIKE '%stack%' OR LOWER(j.job_title) LIKE '%react%' OR LOWER(j.job_title) LIKE '%java%' THEN 'Build and maintain applications for business users.' WHEN LOWER(j.job_title) LIKE '%hr%' OR LOWER(j.job_title) LIKE '%talent%' OR LOWER(j.job_title) LIKE '%people%' THEN 'Support recruitment and employee operations.' WHEN LOWER(j.job_title) LIKE '%finance%' OR LOWER(j.job_title) LIKE '%financial%' THEN 'Support financial planning and reporting.' WHEN LOWER(j.job_title) LIKE '%design%' OR LOWER(j.job_title) LIKE '%ux%' OR LOWER(j.job_title) LIKE '%product%' THEN 'Design usable experiences around customer needs.' WHEN LOWER(j.job_title) LIKE '%operations%' OR LOWER(j.job_title) LIKE '%logistics%' THEN 'Improve day-to-day operational processes.' WHEN LOWER(j.job_title) LIKE '%quality%' THEN 'Improve quality processes and track defects.' WHEN LOWER(j.job_title) LIKE '%marketing%' THEN 'Plan campaigns and measure audience engagement.' WHEN LOWER(j.job_title) LIKE '%project%' OR LOWER(j.job_title) LIKE '%architect%' OR LOWER(j.job_title) LIKE '%manager%' THEN 'Coordinate delivery and manage project priorities.' ELSE 'Support the team in delivering work specific to this role.' END),
    j.responsibilities = COALESCE(NULLIF(TRIM(j.responsibilities), ''), CASE WHEN LOWER(j.job_title) LIKE '%data%' OR LOWER(j.job_title) LIKE '%analyst%' THEN 'Prepare dashboards, validate datasets and present trends to stakeholders.' WHEN LOWER(j.job_title) LIKE '%cloud%' OR LOWER(j.job_title) LIKE '%platform%' OR LOWER(j.job_title) LIKE '%devops%' THEN 'Coordinate deployments, monitor service health and document platform changes.' WHEN LOWER(j.job_title) LIKE '%developer%' OR LOWER(j.job_title) LIKE '%software%' OR LOWER(j.job_title) LIKE '%python%' OR LOWER(j.job_title) LIKE '%stack%' OR LOWER(j.job_title) LIKE '%react%' OR LOWER(j.job_title) LIKE '%java%' THEN 'Implement features, review changes and write automated tests.' WHEN LOWER(j.job_title) LIKE '%hr%' OR LOWER(j.job_title) LIKE '%talent%' OR LOWER(j.job_title) LIKE '%people%' THEN 'Coordinate hiring activities, maintain records and improve onboarding.' WHEN LOWER(j.job_title) LIKE '%finance%' OR LOWER(j.job_title) LIKE '%financial%' THEN 'Prepare forecasts, review financial results and explain variances.' WHEN LOWER(j.job_title) LIKE '%design%' OR LOWER(j.job_title) LIKE '%ux%' OR LOWER(j.job_title) LIKE '%product%' THEN 'Conduct research, develop prototypes and collaborate with product teams.' WHEN LOWER(j.job_title) LIKE '%operations%' OR LOWER(j.job_title) LIKE '%logistics%' THEN 'Track performance, coordinate deliveries and resolve process delays.' WHEN LOWER(j.job_title) LIKE '%quality%' THEN 'Plan checks, document findings and follow up on corrective actions.' WHEN LOWER(j.job_title) LIKE '%marketing%' THEN 'Coordinate campaign schedules, review results and prepare performance reports.' WHEN LOWER(j.job_title) LIKE '%project%' OR LOWER(j.job_title) LIKE '%architect%' OR LOWER(j.job_title) LIKE '%manager%' THEN 'Define milestones, track dependencies and communicate progress.' ELSE 'Plan assignments, document outcomes and coordinate with the team.' END),
    j.requirements = COALESCE(NULLIF(TRIM(j.requirements), ''), CASE WHEN LOWER(j.job_title) LIKE '%data%' OR LOWER(j.job_title) LIKE '%analyst%' THEN 'Experience with spreadsheets, statistics and data visualization.' WHEN LOWER(j.job_title) LIKE '%cloud%' OR LOWER(j.job_title) LIKE '%platform%' OR LOWER(j.job_title) LIKE '%devops%' THEN 'Experience with cloud platforms, automation and operational monitoring.' WHEN LOWER(j.job_title) LIKE '%developer%' OR LOWER(j.job_title) LIKE '%software%' OR LOWER(j.job_title) LIKE '%python%' OR LOWER(j.job_title) LIKE '%stack%' OR LOWER(j.job_title) LIKE '%react%' OR LOWER(j.job_title) LIKE '%java%' THEN 'Experience developing applications and collaborating on software projects.' WHEN LOWER(j.job_title) LIKE '%hr%' OR LOWER(j.job_title) LIKE '%talent%' OR LOWER(j.job_title) LIKE '%people%' THEN 'Experience in HR operations, communication and process coordination.' WHEN LOWER(j.job_title) LIKE '%finance%' OR LOWER(j.job_title) LIKE '%financial%' THEN 'Experience with financial analysis and spreadsheet modelling.' WHEN LOWER(j.job_title) LIKE '%design%' OR LOWER(j.job_title) LIKE '%ux%' OR LOWER(j.job_title) LIKE '%product%' THEN 'Experience in user research, prototyping and design documentation.' WHEN LOWER(j.job_title) LIKE '%operations%' OR LOWER(j.job_title) LIKE '%logistics%' THEN 'Experience with operational planning and performance reporting.' WHEN LOWER(j.job_title) LIKE '%quality%' THEN 'Experience in quality assurance and clear issue documentation.' WHEN LOWER(j.job_title) LIKE '%marketing%' THEN 'Experience with campaign planning and analytics.' WHEN LOWER(j.job_title) LIKE '%project%' OR LOWER(j.job_title) LIKE '%architect%' OR LOWER(j.job_title) LIKE '%manager%' THEN 'Experience with project planning and stakeholder coordination.' ELSE 'Relevant experience in the advertised role and clear communication.' END)
WHERE c.company_name IN ('Acme Analytics','Nova Systems','PeopleFirst','CloudNine Labs','BrightBridge Finance','PixelCraft Studio','GreenLeaf Logistics','MedixCare','EduNova','Vertex Engineering','UrbanNest Realty','Northstar Works');
-- Add overview text to demo companies without replacing existing descriptions.
USE job_portal;
UPDATE companies SET company_description = CASE company_name
  WHEN 'Acme Analytics' THEN 'An analytics-focused team that builds reporting and decision-support tools for business clients.'
  WHEN 'Nova Systems' THEN 'A technology services company working on software delivery and cloud platforms.'
  WHEN 'PeopleFirst' THEN 'A people operations company focused on recruitment, onboarding and employee development.'
  WHEN 'CloudNine Labs' THEN 'A cloud engineering studio that builds and operates hosted applications.'
  WHEN 'BrightBridge Finance' THEN 'A financial services team supporting financial planning, reporting and risk analysis.'
  WHEN 'PixelCraft Studio' THEN 'A design studio creating digital products and customer experiences.'
  WHEN 'GreenLeaf Logistics' THEN 'A logistics company coordinating distribution, inventory and delivery operations.'
  WHEN 'MedixCare' THEN 'A healthcare services organisation supporting patient operations and administrative teams.'
  WHEN 'EduNova' THEN 'An education provider developing learning programmes and digital learning services.'
  WHEN 'Vertex Engineering' THEN 'An engineering firm coordinating technical projects and infrastructure delivery.'
  WHEN 'UrbanNest Realty' THEN 'A real estate company supporting property research, listings and customer services.'
  WHEN 'Northstar Works' THEN 'A professional services firm helping clients improve operations and project delivery.'
  ELSE company_description END
WHERE (company_description IS NULL OR TRIM(company_description) = '')
  AND company_name IN ('Acme Analytics', 'Nova Systems', 'PeopleFirst', 'CloudNine Labs', 'BrightBridge Finance', 'PixelCraft Studio', 'GreenLeaf Logistics', 'MedixCare', 'EduNova', 'Vertex Engineering', 'UrbanNest Realty', 'Northstar Works');
