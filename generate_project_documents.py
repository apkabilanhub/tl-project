from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.style import WD_STYLE_TYPE
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from pptx import Presentation
from pptx.util import Inches as PInches, Pt as PPt
from pptx.enum.text import PP_ALIGN
from pptx.dml.color import RGBColor as PRGB
from pptx.enum.shapes import MSO_SHAPE
import matplotlib.pyplot as plt
import matplotlib.patches as patches

ROOT = Path("/Users/kabilan/Downloads/Job-Portal-and-Recruitment-Analysis-main")
OUT = ROOT / "project-deliverables"
OUT.mkdir(exist_ok=True)

GREEN = "18372B"
LIGHT_GREEN = "DFE9C5"
PALE = "F4F7F5"
CHARCOAL = "17231E"
ORANGE = "B7791F"
WHITE = "FFFFFF"


def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:fill"), fill)
    tc_pr.append(shd)


def add_doc_heading(doc, text, level=1):
    return doc.add_heading(text, level=level)


def create_er_image():
    path = OUT / "Job_Portal_ER_Diagram.png"
    fig, ax = plt.subplots(figsize=(15, 9))
    ax.set_xlim(0, 15)
    ax.set_ylim(0, 9)
    ax.axis("off")
    modules = [
        ("Users & Roles", 0.6, 7.4, 2.5, 0.9),
        ("Candidates", 4.1, 7.4, 2.5, 0.9),
        ("Profiles & Resume", 7.6, 7.4, 2.5, 0.9),
        ("Companies", 11.1, 7.4, 2.5, 0.9),
        ("Jobs", 4.1, 5.4, 2.5, 0.9),
        ("Applications", 7.6, 5.4, 2.5, 0.9),
        ("Interviews & Offers", 11.1, 5.4, 2.5, 0.9),
        ("Sourcing", 0.6, 3.4, 2.5, 0.9),
        ("Gigs", 4.1, 3.4, 2.5, 0.9),
        ("Wallet & Payments", 7.6, 3.4, 2.5, 0.9),
        ("Subscriptions", 11.1, 3.4, 2.5, 0.9),
        ("Devices & Sessions", 0.6, 1.4, 2.5, 0.9),
        ("Notifications", 4.1, 1.4, 2.5, 0.9),
        ("Audit & Security", 7.6, 1.4, 2.5, 0.9),
        ("Analytics", 11.1, 1.4, 2.5, 0.9),
    ]
    for title, x, y, w, h in modules:
        rect = patches.FancyBboxPatch((x, y), w, h,
                                      boxstyle="round,pad=0.04,rounding_size=0.08",
                                      facecolor="#DFE9C5", edgecolor="#18372B", linewidth=1.5)
        ax.add_patch(rect)
        ax.text(x + w / 2, y + h / 2, title, ha="center", va="center",
                fontsize=10, fontweight="bold", color="#18372B")

    arrows = [
        ((3.1, 7.85), (4.1, 7.85)),
        ((6.6, 7.85), (7.6, 7.85)),
        ((10.1, 7.85), (11.1, 7.85)),
        ((5.35, 7.4), (5.35, 6.3)),
        ((6.6, 5.85), (7.6, 5.85)),
        ((10.1, 5.85), (11.1, 5.85)),
        ((5.35, 5.4), (5.35, 4.3)),
        ((5.35, 3.4), (5.35, 2.3)),
        ((8.85, 5.4), (8.85, 4.3)),
        ((12.35, 5.4), (12.35, 4.3)),
        ((3.1, 3.85), (4.1, 3.85)),
        ((6.6, 3.85), (7.6, 3.85)),
        ((10.1, 3.85), (11.1, 3.85)),
        ((1.85, 3.4), (1.85, 2.3)),
        ((5.35, 1.4), (5.35, 0.0)),
        ((8.85, 1.4), (8.85, 0.0)),
        ((12.35, 1.4), (12.35, 0.0)),
    ]
    for start, end in arrows:
        ax.annotate("", xy=end, xytext=start,
                    arrowprops=dict(arrowstyle="-|>", color="#708078", lw=1.2))

    ax.text(7.5, 8.75, "JOB PORTAL - SIMPLIFIED ENTITY RELATIONSHIP VIEW",
            ha="center", fontsize=16, fontweight="bold", color="#18372B")
    ax.text(7.5, 0.25, "Primary relationships are enforced with MySQL foreign keys.",
            ha="center", fontsize=9, color="#4F5F57")
    plt.tight_layout()
    fig.savefig(path, dpi=200, bbox_inches="tight", facecolor="white")
    plt.close(fig)
    return path


def create_architecture_image():
    path = OUT / "Job_Portal_Architecture.png"
    fig, ax = plt.subplots(figsize=(14, 7))
    ax.set_xlim(0, 14)
    ax.set_ylim(0, 7)
    ax.axis("off")
    boxes = [
        ("User / Browser", 0.5, 2.8, 2.3, 1.4, "#DDE5E0"),
        ("React Frontend", 3.5, 2.8, 2.3, 1.4, "#DFE9C5"),
        ("Express API", 6.5, 2.8, 2.3, 1.4, "#C8D6CB"),
        ("MySQL Database", 9.5, 2.8, 2.3, 1.4, "#F1E8CF"),
        ("Redis Cache", 9.5, 5.0, 2.3, 1.0, "#E8E8E8"),
        ("Elasticsearch", 6.5, 5.0, 2.3, 1.0, "#E8E8E8"),
        ("Socket.IO", 3.5, 5.0, 2.3, 1.0, "#E8E8E8"),
        ("Resume Storage", 9.5, 0.7, 2.3, 1.0, "#E8E8E8"),
        ("Payment Provider", 6.5, 0.7, 2.3, 1.0, "#E8E8E8"),
    ]
    for title, x, y, w, h, color in boxes:
        rect = patches.FancyBboxPatch((x, y), w, h,
                                      boxstyle="round,pad=0.05,rounding_size=0.08",
                                      facecolor=color, edgecolor="#18372B", linewidth=1.5)
        ax.add_patch(rect)
        ax.text(x + w / 2, y + h / 2, title, ha="center", va="center",
                fontsize=11, fontweight="bold", color="#18372B")

    pairs = [((2.8, 3.5), (3.5, 3.5)), ((5.8, 3.5), (6.5, 3.5)),
             ((8.8, 3.5), (9.5, 3.5)), ((7.65, 4.2), (7.65, 5.0)),
             ((10.65, 4.2), (10.65, 5.0)), ((4.65, 4.2), (4.65, 5.0)),
             ((10.65, 2.8), (10.65, 1.7)), ((7.65, 2.8), (7.65, 1.7))]
    for start, end in pairs:
        ax.annotate("", xy=end, xytext=start,
                    arrowprops=dict(arrowstyle="<->", color="#708078", lw=1.5))

    ax.text(7, 6.7, "JOB PORTAL - SYSTEM ARCHITECTURE",
            ha="center", fontsize=16, fontweight="bold", color="#18372B")
    plt.tight_layout()
    fig.savefig(path, dpi=200, bbox_inches="tight", facecolor="white")
    plt.close(fig)
    return path


def create_document(er_path, arch_path):
    doc = Document()
    section = doc.sections[0]
    section.top_margin = Inches(0.7)
    section.bottom_margin = Inches(0.7)
    section.left_margin = Inches(0.75)
    section.right_margin = Inches(0.75)

    styles = doc.styles
    styles["Normal"].font.name = "Aptos"
    styles["Normal"].font.size = Pt(10)
    styles["Normal"].font.color.rgb = RGBColor.from_string(CHARCOAL)
    for name, size in [("Title", 28), ("Heading 1", 20), ("Heading 2", 15), ("Heading 3", 12)]:
        styles[name].font.name = "Aptos Display"
        styles[name].font.color.rgb = RGBColor.from_string(GREEN)
        styles[name].font.size = Pt(size)

    title = doc.add_paragraph()
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = title.add_run("JOB PORTAL")
    r.bold = True
    r.font.size = Pt(32)
    r.font.color.rgb = RGBColor.from_string(GREEN)
    sub = doc.add_paragraph()
    sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = sub.add_run("Database Design and Full-Stack Implementation")
    r.font.size = Pt(16)
    r.font.color.rgb = RGBColor.from_string("4F5F57")
    doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run("Simple Technical Document").bold = True
    p.add_run("\nReact • MySQL • Express • Security • Matching • Analytics")

    doc.add_page_break()

    add_doc_heading(doc, "1. Project in Simple Words", 1)
    doc.add_paragraph(
        "The Job Portal is a complete recruitment system. It helps candidates find jobs, apply, "
        "store resumes, save jobs, and track application status. It also helps employers and recruiters "
        "publish jobs, review candidates, schedule interviews, and update applications."
    )

    add_doc_heading(doc, "2. Main Users and Roles", 2)
    table = doc.add_table(rows=1, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.style = "Table Grid"
    table.rows[0].cells[0].text = "Role"
    table.rows[0].cells[1].text = "Main Actions"
    for c in table.rows[0].cells:
        set_cell_shading(c, GREEN)
        for run in c.paragraphs[0].runs:
            run.font.color.rgb = RGBColor(255, 255, 255)
            run.bold = True
    for role, actions in [
        ("Candidate", "Search jobs, save jobs, create profile, upload resume, apply, track status."),
        ("Employer", "Manage company jobs and view candidates."),
        ("Recruiter", "Manage applications, add notes, schedule interviews, update status."),
        ("Consultant", "Handle sourcing requests and candidate shortlists."),
        ("Gig Worker", "View gig requests and participate in gig applications."),
        ("Admin", "View system totals and manage role-based operations."),
    ]:
        cells = table.add_row().cells
        cells[0].text = role
        cells[1].text = actions

    add_doc_heading(doc, "3. Technologies Used", 1)
    tech_table = doc.add_table(rows=1, cols=3)
    tech_table.style = "Table Grid"
    tech_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, text in enumerate(["Area", "Technology", "Purpose"]):
        tech_table.rows[0].cells[i].text = text
        set_cell_shading(tech_table.rows[0].cells[i], GREEN)
        for run in tech_table.rows[0].cells[i].paragraphs[0].runs:
            run.font.color.rgb = RGBColor(255, 255, 255)
            run.bold = True
    technologies = [
        ("Frontend", "React 19, JavaScript, CSS and Vite", "Responsive portal, company profiles and career views"),
        ("Backend", "Node.js and Express", "Authentication, validation and REST API"),
        ("Database", "MySQL 9", "Users, jobs, applications and all major records"),
        ("Authentication", "JWT and bcrypt", "Login sessions and password hashing"),
        ("Cache", "Redis plus direct-MySQL fallback", "Faster repeated queries"),
        ("Search", "MySQL fallback; Elasticsearch optional", "Job search and future full-text scaling"),
        ("Realtime", "Socket.IO", "Live notifications"),
        ("Files", "Multer and resume parsing", "Upload PDF, DOC, DOCX and extract text"),
        ("Payment", "Payment foundation plus Stripe package", "Payment orders, webhooks and idempotency"),
        ("Logging", "Pino", "Structured API request and error logs"),
        ("API Documentation", "Swagger UI", "REST API reference"),
        ("Deployment", "Docker Compose and GitHub Actions", "Containers and automated validation"),
        ("Testing", "Vitest, React Testing Library, Supertest, Oxlint and SQL tests", "Frontend, API and database validation"),
        ("Career tools", "React and Express with MySQL", "Application timelines, recruiter dashboard and skill-gap roadmaps"),
    ]
    for row in technologies:
        cells = tech_table.add_row().cells
        for i, value in enumerate(row):
            cells[i].text = value

    add_doc_heading(doc, "4. System Architecture", 1)
    doc.add_picture(str(arch_path), width=Inches(6.8))
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run("Figure 1: Browser to API to database architecture").italic = True
    doc.add_paragraph(
        "The React frontend sends HTTP requests to the Express API. The API checks authentication "
        "and permissions, then reads or writes MySQL data. Redis may cache repeated job searches. "
        "Elasticsearch is optional for larger search workloads. Resume files are stored by the API "
        "and parsed for text and skills."
    )

    add_doc_heading(doc, "5. Database Design", 1)
    doc.add_paragraph(
        "MySQL is the main system of record. It stores business data in separate tables and connects "
        "those tables using primary keys and foreign keys. Core tables include users, candidates, "
        "employers, organisations, recruiters, jobs, applications, interviews, offers, wallets, "
        "subscriptions, gigs, notifications and audit logs."
    )
    doc.add_picture(str(er_path), width=Inches(6.8))
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run("Figure 2: Simplified entity relationship model").italic = True

    add_doc_heading(doc, "6. Important Database Groups", 2)
    groups = [
        ("Identity", "users, credential, refresh_session, login_attempt, consent_record"),
        ("Candidate Profile", "candidates, candidate_profile, education, skills, languages, resume and projects"),
        ("Organisation", "employers, organisations, companies, locations and recruiters"),
        ("Jobs", "job_posting, job_category, job_skill and job questionnaire"),
        ("Applications", "application, status history, interview, feedback, offer and hire"),
        ("Sourcing", "sourcing_request, consultant_assignment and candidate shortlist"),
        ("Money", "wallet, wallet ledger, payment, subscription and licence"),
        ("Security", "blocked_entity, role_permission, audit_log and integration events"),
        ("Gigs", "gig_request, gig_application, gig_assignment and rating"),
        ("Reporting", "application summary and wallet summary views"),
    ]
    table = doc.add_table(rows=1, cols=2)
    table.style = "Table Grid"
    table.rows[0].cells[0].text = "Group"
    table.rows[0].cells[1].text = "Tables"
    for i in range(2):
        set_cell_shading(table.rows[0].cells[i], GREEN)
        for run in table.rows[0].cells[i].paragraphs[0].runs:
            run.bold = True
            run.font.color.rgb = RGBColor(255, 255, 255)
    for group, tables in groups:
        cells = table.add_row().cells
        cells[0].text = group
        cells[1].text = tables

    add_doc_heading(doc, "7. Main Workflows", 1)
    doc.add_heading("Candidate Workflow", 2)
    for text in [
        "Register or sign in.",
        "Complete profile and resume information.",
        "Search jobs and save useful roles.",
        "Open a job and submit an application.",
        "View the dated application timeline.",
        "Choose a target job and build a career roadmap from listed skills.",
    ]:
        doc.add_paragraph(text, style="List Number")

    doc.add_heading("Recruiter Workflow", 2)
    for text in [
        "Sign in as employer or recruiter.",
        "Open the recruiter dashboard to review assigned jobs and application stages.",
        "Open the recruiter dashboard for stage counts and assigned jobs.",
        "Open the application pipeline.",
        "Review candidate profile and resume.",
        "Add private notes.",
        "Schedule an interview.",
        "Change status or process an offer.",
    ]:
        doc.add_paragraph(text, style="List Number")

    add_doc_heading(doc, "8. Candidate-Job Matching", 1)
    doc.add_paragraph(
        "The system calculates a match for each candidate and open job. It uses a simple weighted model:"
    )
    formula_table = doc.add_table(rows=1, cols=2)
    formula_table.style = "Table Grid"
    formula_table.rows[0].cells[0].text = "Component"
    formula_table.rows[0].cells[1].text = "Weight"
    for i in range(2):
        set_cell_shading(formula_table.rows[0].cells[i], GREEN)
        for run in formula_table.rows[0].cells[i].paragraphs[0].runs:
            run.bold = True
            run.font.color.rgb = RGBColor(255, 255, 255)
    for component, weight in [
        ("Skill similarity", "40%"),
        ("Experience", "25%"),
        ("Education", "15%"),
        ("Location", "10%"),
        ("Salary", "10%"),
    ]:
        cells = formula_table.add_row().cells
        cells[0].text = component
        cells[1].text = weight
    doc.add_paragraph(
        "Skill similarity uses TF-IDF and cosine similarity. This means a job and a candidate are "
        "compared using required and owned skills. The final score is the weighted sum of all components."
    )

    add_doc_heading(doc, "9. Search and Advanced Features", 1)
    for text in [
        "Search by title, skill, company, location, work type, experience and salary.",
        "View company profiles, office locations and open roles by type.",
        "Save and remove jobs.",
        "View and edit candidate profile.",
        "Upload, save and manage resume versions.",
        "Apply with a resume link, cover note and consent.",
        "Schedule interviews and add recruiter notes.",
        "Receive real-time notifications through Socket.IO.",
        "Create payment orders with idempotency support.",
        "Use Redis caching when available.",
        "Use Elasticsearch when enabled and MySQL when unavailable.",
    ]:
        doc.add_paragraph(text, style="List Bullet")

    add_doc_heading(doc, "10. Security", 1)
    for text in [
        "Passwords are stored as bcrypt hashes.",
        "JWT access tokens are short-lived.",
        "Refresh sessions are stored and can be revoked.",
        "Login and API requests are limited with rate limiting.",
        "Helmet adds browser security headers.",
        "CORS allows only configured frontend origins.",
        "Resume uploads are limited to allowed document types and 5 MB.",
        "Sensitive actions are recorded in audit and integration records.",
        "Role checks restrict candidate, recruiter, employer and admin actions.",
        "Production secrets must be replaced with environment variables.",
    ]:
        doc.add_paragraph(text, style="List Bullet")

    add_doc_heading(doc, "11. Testing and Performance", 1)
    doc.add_paragraph(
        "The project has numbered SQL tests, 20-cycle QA tests, negative tests, frontend Vitest tests, "
        "API Supertest tests, a React build, lint validation and EXPLAIN query checks."
    )
    test_table = doc.add_table(rows=1, cols=2)
    test_table.style = "Table Grid"
    test_table.rows[0].cells[0].text = "Validation"
    test_table.rows[0].cells[1].text = "What It Checks"
    for i in range(2):
        set_cell_shading(test_table.rows[0].cells[i], GREEN)
        for run in test_table.rows[0].cells[i].paragraphs[0].runs:
            run.bold = True
            run.font.color.rgb = RGBColor(255, 255, 255)
    for validation, purpose in [
        ("Schema tests", "Tables, keys, constraints and modules"),
        ("Workflow tests", "Candidate, employer, application and gig workflows"),
        ("Negative tests", "Invalid statuses, blocked users and duplicate operations"),
        ("Frontend tests", "Page rendering and search/authentication behavior"),
        ("API tests", "Health, login, invalid credentials and protected routes"),
        ("Performance tests", "MySQL EXPLAIN plans and demonstration-scale data"),
        ("20-cycle QA", "Clean install and end-to-end module validation"),
    ]:
        cells = test_table.add_row().cells
        cells[0].text = validation
        cells[1].text = purpose

    add_doc_heading(doc, "12. Setup and Demo Accounts", 1)
    code = doc.add_paragraph()
    code.style = "No Spacing"
    code.add_run(
        "mysql < sql/01_schema.sql\n"
        "mysql < sql/02_seed.sql\n"
        "cd frontend\n"
        "npm run server\n"
        "npm run dev"
    ).font.name = "Consolas"

    account_table = doc.add_table(rows=1, cols=2)
    account_table.style = "Table Grid"
    account_table.rows[0].cells[0].text = "Role"
    account_table.rows[0].cells[1].text = "Demo Email"
    for i in range(2):
        set_cell_shading(account_table.rows[0].cells[i], GREEN)
        for run in account_table.rows[0].cells[i].paragraphs[0].runs:
            run.bold = True
            run.font.color.rgb = RGBColor(255, 255, 255)
    for role, email in [
        ("Candidate", "candidate1@example.com"),
        ("Employer", "employer1@example.com"),
        ("Recruiter", "recruiter1@example.com"),
        ("Admin", "admin1@example.com"),
    ]:
        cells = account_table.add_row().cells
        cells[0].text = role
        cells[1].text = email
    doc.add_paragraph("Demo password: Talentra123!")

    add_doc_heading(doc, "13. Strengths and Future Improvements", 1)
    for text in [
        "Strong relational data model and clear table relationships.",
        "Separate role-based portal views.",
        "Explainable candidate ranking instead of a hidden-only result.",
        "MySQL fallback keeps the project usable without external services.",
        "Docker, Redis, Elasticsearch and payment packages provide upgrade paths.",
        "Next step: real email/SMS providers, MFA, file malware scanning and cloud deployment.",
        "Next step: Playwright browser tests and PostgreSQL migration review.",
        "Next step: real Elasticsearch indexing and payment webhook signatures.",
    ]:
        doc.add_paragraph(text, style="List Bullet")

    add_doc_heading(doc, "14. Short Project Summary", 1)
    doc.add_paragraph(
        "Job Portal is a MySQL-first recruitment platform with a React interface and Express API. "
        "It covers candidate profiles, resume management, job discovery, company browsing, applications, "
        "employer and recruiter workflows, payments, gigs, analytics, security and role-based administration. "
        "The implementation is suitable for a database and full-stack project demonstration and can be "
        "extended with external search, cache and payment systems."
    )

    path = OUT / "Job_Portal_Project_Document.docx"
    doc.save(path)
    return path


def create_presentation(er_path, arch_path):
    prs = Presentation()
    prs.slide_width = PInches(13.333)
    prs.slide_height = PInches(7.5)

    def add_slide(title, subtitle=None, dark=False):
        slide = prs.slides.add_slide(prs.slide_layouts[6])
        bg = slide.background.fill
        bg.solid()
        bg.fore_color.rgb = PRGB.from_string(GREEN if dark else PALE)
        if title:
            box = slide.shapes.add_textbox(PInches(0.7), PInches(0.45), PInches(12), PInches(0.7))
            tf = box.text_frame
            p = tf.paragraphs[0]
            p.text = title
            p.font.name = "Aptos Display"
            p.font.size = PPt(26)
            p.font.bold = True
            p.font.color.rgb = PRGB.from_string(WHITE if dark else GREEN)
        if subtitle:
            box = slide.shapes.add_textbox(PInches(0.7), PInches(1.15), PInches(12), PInches(0.5))
            p = box.text_frame.paragraphs[0]
            p.text = subtitle
            p.font.size = PPt(13)
            p.font.color.rgb = PRGB.from_string(LIGHT_GREEN if dark else "4F5F57")
        return slide

    def add_bullets(slide, bullets, x=0.8, y=1.75, w=11.7, h=4.8, size=20):
        box = slide.shapes.add_textbox(PInches(x), PInches(y), PInches(w), PInches(h))
        tf = box.text_frame
        tf.clear()
        for i, bullet in enumerate(bullets):
            p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
            p.text = bullet
            p.level = 0
            p.font.name = "Aptos"
            p.font.size = PPt(size)
            p.font.color.rgb = PRGB.from_string(CHARCOAL)
            p.space_after = PPt(12)
        return box

    def add_cards(slide, cards, y=1.8, w=3.85, h=4.3):
        start_x = 0.7
        gap = 0.25
        for i, (heading, body) in enumerate(cards):
            x = start_x + i * (w + gap)
            shape = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE,
                                           PInches(x), PInches(y), PInches(w), PInches(h))
            shape.fill.solid()
            shape.fill.fore_color.rgb = PRGB.from_string(WHITE)
            shape.line.color.rgb = PRGB.from_string("DDE5E0")
            tf = shape.text_frame
            tf.clear()
            p = tf.paragraphs[0]
            p.text = heading
            p.font.size = PPt(18)
            p.font.bold = True
            p.font.color.rgb = PRGB.from_string(GREEN)
            p.space_after = PPt(12)
            p = tf.add_paragraph()
            p.text = body
            p.font.size = PPt(13)
            p.font.color.rgb = PRGB.from_string(CHARCOAL)

    slide = prs.slides.add_slide(prs.slide_layouts[6])
    slide.background.fill.solid()
    slide.background.fill.fore_color.rgb = PRGB.from_string(GREEN)
    title = slide.shapes.add_textbox(PInches(0.9), PInches(1.7), PInches(11.5), PInches(1.2))
    p = title.text_frame.paragraphs[0]
    p.text = "JOB PORTAL"
    p.font.size = PPt(38)
    p.font.bold = True
    p.font.color.rgb = PRGB.from_string(WHITE)
    sub = slide.shapes.add_textbox(PInches(0.9), PInches(3.05), PInches(11), PInches(1))
    p = sub.text_frame.paragraphs[0]
    p.text = "Database Design and Full-Stack Implementation"
    p.font.size = PPt(22)
    p.font.color.rgb = PRGB.from_string(LIGHT_GREEN)

    slide = add_slide("1. Project Overview",
                      "One portal for candidates, recruiters, employers and administrators")
    add_cards(slide, [
        ("Problem", "Recruitment data is spread across people, jobs, applications and payments."),
        ("Solution", "A connected MySQL database with a React interface and Express API."),
        ("Result", "A complete workflow from profile creation to application and hiring."),
    ])

    slide = add_slide("2. Main Users")
    add_bullets(slide, [
        "Candidate: search jobs, save roles, create resume, apply and track status.",
        "Employer: manage companies and available roles.",
        "Recruiter: review candidates, add notes and schedule interviews.",
        "Consultant: source candidates for open requirements.",
        "Gig Worker: apply for short-term project work.",
        "Admin: review totals, roles and system operations.",
    ])

    slide = add_slide("3. Technology Stack")
    add_cards(slide, [
        ("Frontend", "React 19\nJavaScript and CSS\nVite"),
        ("Backend", "Node.js\nExpress\nJWT\nbcrypt"),
        ("Database", "MySQL 9\nForeign keys\nTriggers\nViews\nIndexes"),
    ], y=1.7)
    add_cards(slide, [
        ("Search", "MySQL fallback\nElasticsearch optional"),
        ("Advanced", "Redis\nSocket.IO\nPino\nSwagger"),
        ("Files & Payments", "Multer\nResume parsing\nPayment idempotency"),
    ], y=4.25, h=2.1)

    slide = add_slide("4. System Architecture")
    slide.shapes.add_picture(str(arch_path), PInches(1.0), PInches(1.45), width=PInches(11.4))

    slide = add_slide("5. Database Model")
    slide.shapes.add_picture(str(er_path), PInches(0.55), PInches(1.35), width=PInches(12.2))

    slide = add_slide("6. Candidate Workflow")
    add_bullets(slide, [
        "Register or sign in.",
        "Complete the profile.",
        "Upload or link a resume.",
        "Search jobs and save suitable roles.",
        "Submit an application with a cover note.",
        "View the dated application timeline.",
        "Build a career roadmap for a target job.",
    ])

    slide = add_slide("7. Recruiter Workflow")
    add_bullets(slide, [
        "Sign in as employer or recruiter.",
        "Open the recruiter dashboard to review assigned jobs and application stages.",
        "Open the recruiter dashboard for stage counts and assigned jobs.",
        "Open the application pipeline.",
        "Review candidate profile and resume.",
        "Add private recruiter notes.",
        "Schedule interviews.",
        "Change application status or offer outcome.",
    ])

    slide = add_slide("8. Candidate-Job Matching")
    add_cards(slide, [
        ("Skill Match - 40%", "TF-IDF and cosine similarity compare candidate and job skills."),
        ("Experience - 25%", "Candidate experience is compared with the required experience."),
        ("Other Factors - 35%", "Education 15%, location 10%, and salary 10%"),
    ])

    slide = add_slide("9. Advanced Features")
    add_bullets(slide, [
        "Company profiles with offices, job types and open roles.",
        "Application timelines and recruiter dashboard.",
        "Career roadmaps with skill gaps and learning steps.",
        "Saved jobs and resume versions.",
        "Advanced search by salary, experience, company and location.",
        "Resume parsing for PDF, DOC and DOCX files.",
        "Interview scheduling and private recruiter notes.",
        "Bulk status updates and payment idempotency.",
    ])

    slide = add_slide("10. Security")
    add_cards(slide, [
        ("Authentication", "bcrypt passwords\n15-minute JWT access\n7-day refresh sessions"),
        ("API Protection", "Role checks\nRate limits\nHelmet headers\nCORS allowlist"),
        ("Data Protection", "Resume limits\nAudit records\nConsent\nRevoked sessions"),
    ])

    slide = add_slide("11. Testing and Validation")
    add_bullets(slide, [
        "Numbered SQL schema and module tests.",
        "20-cycle database QA suite.",
        "Negative and duplicate-operation tests.",
        "Vitest for React and Supertest for API.",
        "Frontend build and lint validation.",
        "MySQL EXPLAIN query checks.",
    ])

    slide = add_slide("12. Scaling and Deployment")
    add_cards(slide, [
        ("Local", "MySQL\nExpress\nReact\nRedis fallback"),
        ("External Search", "Elasticsearch or OpenSearch"),
        ("Deployment", "Docker Compose\nGitHub Actions\nCloud database and storage"),
    ])

    slide = add_slide("13. Demo")
    add_bullets(slide, [
        "Frontend: http://127.0.0.1:5173",
        "API: http://127.0.0.1:4000",
        "Swagger: http://127.0.0.1:4000/api/docs/",
        "Candidate: candidate1@example.com",
        "Recruiter: recruiter1@example.com",
        "Admin: admin1@example.com",
        "Demo password: Talentra123!",
    ])

    slide = add_slide("14. Summary", dark=True)
    box = slide.shapes.add_textbox(PInches(1.0), PInches(2.0), PInches(11), PInches(3.8))
    tf = box.text_frame
    p = tf.paragraphs[0]
    p.text = "A complete, relational, role-based recruitment platform."
    p.font.size = PPt(30)
    p.font.bold = True
    p.font.color.rgb = PRGB.from_string(WHITE)
    p = tf.add_paragraph()
    p.text = "\nReact + Express + MySQL + Redis + Elasticsearch + Socket.IO"
    p.font.size = PPt(18)
    p.font.color.rgb = PRGB.from_string(LIGHT_GREEN)

    path = OUT / "Job_Portal_Project_Presentation.pptx"
    prs.save(path)
    return path


if __name__ == "__main__":
    er_path = create_er_image()
    arch_path = create_architecture_image()
    doc_path = create_document(er_path, arch_path)
    ppt_path = create_presentation(er_path, arch_path)
    print(doc_path)
    print(ppt_path)
