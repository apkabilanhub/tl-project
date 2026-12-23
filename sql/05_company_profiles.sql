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
