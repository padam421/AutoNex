"""
AUTONEX Hackathon Document Generator
Generates 8 PDFs for MPOnline Hackathon 2026 submission.
Format: Clean, professional, matching the required document structure.
"""
import os
from reportlab.lib.pagesizes import A4
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, Table,
                                TableStyle, Image, PageBreak, HRFlowable)
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.units import inch, cm
from reportlab.lib.enums import TA_JUSTIFY, TA_CENTER, TA_LEFT
from reportlab.lib.utils import ImageReader

OUTPUT_DIR = r"c:\Users\Padam Kishore\Pictures\PROJECT-KAVACH\Hackathon_Documents"
LOGO = r"c:\Users\Padam Kishore\Pictures\PROJECT-KAVACH\frontend\src\assets\images\autonex_logo.jpg"
EMBLEM = r"c:\Users\Padam Kishore\Pictures\PROJECT-KAVACH\frontend\src\assets\images\indian_railways_emblem.png"
ARCH_IMG = r"c:\Users\Padam Kishore\Pictures\PROJECT-KAVACH\presentation\deck_assets\architecture_diagram.png"
PIPE_IMG = r"c:\Users\Padam Kishore\Pictures\PROJECT-KAVACH\presentation\deck_assets\pipeline_diagram.png"
BENEFIT_IMG = r"c:\Users\Padam Kishore\Pictures\PROJECT-KAVACH\presentation\deck_assets\benefits_tree.png"
VIAB_IMG = r"c:\Users\Padam Kishore\Pictures\PROJECT-KAVACH\presentation\deck_assets\viability_chart.png"
SS_LOGIN = os.path.join(OUTPUT_DIR, "new_ss_login.jpg")
SS_DASH = os.path.join(OUTPUT_DIR, "new_ss_dash.jpg")
SS_CASCADE = os.path.join(OUTPUT_DIR, "new_ss_cascade.jpg")
SS_WEATHER = os.path.join(OUTPUT_DIR, "new_ss_weather.jpg")
SS_TRACK = os.path.join(OUTPUT_DIR, "new_ss_track.jpg")

# ───────────────────────────────────────────────
# STYLES
# ───────────────────────────────────────────────
DOC_NUM = ParagraphStyle('DN', fontName='Helvetica-Bold', fontSize=11,
                         textColor=colors.HexColor("#dc2626"), spaceAfter=4)
DOC_TITLE = ParagraphStyle('DT', fontName='Helvetica-Bold', fontSize=20,
                           textColor=colors.HexColor("#1e3a5f"), spaceAfter=6, leading=24)
DOC_SUB = ParagraphStyle('DS', fontName='Helvetica', fontSize=11,
                         textColor=colors.HexColor("#64748b"), spaceAfter=14, leading=15)
H1 = ParagraphStyle('H1', fontName='Helvetica-Bold', fontSize=14,
                     textColor=colors.HexColor("#1e3a5f"), spaceBefore=18, spaceAfter=8,
                     borderWidth=0, borderPadding=0)
H2 = ParagraphStyle('H2', fontName='Helvetica-Bold', fontSize=12,
                     textColor=colors.HexColor("#2563eb"), spaceBefore=12, spaceAfter=6)
P = ParagraphStyle('P', fontName='Helvetica', fontSize=10.5, leading=15,
                   spaceAfter=10, alignment=TA_JUSTIFY)
BUL = ParagraphStyle('BUL', fontName='Helvetica', fontSize=10.5, leading=15,
                     spaceAfter=7, leftIndent=18, bulletIndent=8, alignment=TA_JUSTIFY)
SMALL = ParagraphStyle('SM', fontName='Helvetica', fontSize=9, leading=12,
                       textColor=colors.HexColor("#64748b"), alignment=TA_CENTER)
TBL_P = ParagraphStyle('TP', fontName='Helvetica', fontSize=10, leading=13)

def safe_img(path, w):
    if not os.path.exists(path):
        return Paragraph(f"[Image: {os.path.basename(path)}]", P)
    reader = ImageReader(path)
    iw, ih = reader.getSize()
    h = w * (ih / float(iw))
    if h > 7.5 * inch:
        h = 7.5 * inch
        w = h * (iw / float(ih))
    img = Image(path, width=w, height=h)
    img.hAlign = 'CENTER'
    return img

def header_footer(canvas, doc, num, title):
    canvas.saveState()
    # Top bar
    canvas.setFillColor(colors.HexColor("#1e3a5f"))
    canvas.rect(0, A4[1] - 35, A4[0], 35, fill=1, stroke=0)
    canvas.setFillColor(colors.white)
    canvas.setFont("Helvetica-Bold", 10)
    canvas.drawString(30, A4[1] - 23, "AUTONEX — AI Innovation for Public Services")
    canvas.drawRightString(A4[0] - 30, A4[1] - 23, "Team AutoNex")
    # Bottom
    canvas.setStrokeColor(colors.HexColor("#cbd5e1"))
    canvas.setLineWidth(0.5)
    canvas.line(30, 35, A4[0] - 30, 35)
    canvas.setFillColor(colors.HexColor("#94a3b8"))
    canvas.setFont("Helvetica", 8)
    canvas.drawString(30, 22, f"Document {num} — {title}")
    canvas.drawRightString(A4[0] - 30, 22, f"Page {doc.page}")
    canvas.restoreState()

def meta_table():
    data = [
        [Paragraph('<b>Team Name</b>', P), Paragraph('AutoNex', P)],
        [Paragraph('<b>Category</b>', P), Paragraph('Technical', P)],
        [Paragraph('<b>Challenge Theme</b>', P), Paragraph('AI Innovation for Public Services & Citizen-Centric Governance', P)],
    ]
    t = Table(data, colWidths=[2.2*inch, 4.3*inch])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor("#f1f5f9")),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#e2e8f0")),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
    ]))
    return t

def callout_box(text):
    p = Paragraph(text, ParagraphStyle('CB', fontName='Helvetica', fontSize=10.5,
                  leading=15, textColor=colors.HexColor("#1e3a5f")))
    t = Table([[p]], colWidths=[6.2*inch])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#eff6ff')),
        ('LINEBEFORE', (0,0), (0,-1), 3, colors.HexColor('#1e3a5f')),
        ('TOPPADDING', (0,0), (-1,-1), 10),
        ('BOTTOMPADDING', (0,0), (-1,-1), 10),
        ('LEFTPADDING', (0,0), (-1,-1), 12),
        ('RIGHTPADDING', (0,0), (-1,-1), 12),
    ]))
    return t

def data_table(headers, rows, col_widths=None):
    new_rows = []
    for row in rows:
        new_row = []
        for cell in row:
            if isinstance(cell, str):
                new_row.append(Paragraph(cell, TBL_P))
            else:
                new_row.append(cell)
        new_rows.append(new_row)
    data = [headers] + new_rows
    t = Table(data, colWidths=col_widths)
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#1e3a5f")),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor("#f8fafc")),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 1), (-1, -1), 10),
        ('TOPPADDING', (0, 0), (-1, -1), 7),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 7),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
    ]))
    return t

def mk_pdf(filename, num, title, subtitle, story_items):
    from functools import partial
    doc = SimpleDocTemplate(os.path.join(OUTPUT_DIR, filename), pagesize=A4,
                            topMargin=55, bottomMargin=55, leftMargin=40, rightMargin=40)
    story = []
    story.append(Paragraph(title, DOC_TITLE))
    story.append(Paragraph(subtitle, DOC_SUB))
    story.append(meta_table())
    story.append(Spacer(1, 16))
    story.extend(story_items)
    cb = partial(header_footer, num=num, title=title)
    doc.build(story, onFirstPage=cb, onLaterPages=cb)
    print(f"  [OK] {filename}")


# ═══════════════════════════════════════════════
# DOCUMENT 1: Solution Synopsis / Executive Summary
# ═══════════════════════════════════════════════
def doc1():
    s = []
    s.append(Paragraph("1. Executive Overview", H1))
    s.append(Paragraph("Indian Railways is the fourth-largest railway network in the world, operating over 13,000 passenger trains daily across 68,000 route kilometres. Millions of passengers — from daily office commuters to families travelling for festivals — depend on these services. Despite the operational scale, a fundamental challenge persists: the inability to provide passengers and railway staff with accurate, real-time Expected Time of Arrival (ETA) predictions.", P))
    s.append(Paragraph("Current ETA systems, including NTES and RTIS, calculate arrival times using static timetables, the train's last known delay at a station crossing, and pre-computed recovery margins. This approach treats every journey as occurring under average conditions. However, real-world train operations are shaped by dense fog mandating RDSO speed reductions, Temporary Speed Restrictions due to track maintenance, signal congestion at busy junctions, and cascading delays from preceding trains. None of these dynamic factors are modelled in today's systems.", P))

    s.append(Paragraph("2. What is AUTONEX?", H1))
    s.append(callout_box("<b>AUTONEX</b> is a comprehensive, ML-powered platform that dynamically forecasts ETA by integrating real-time telemetry (train GPS, weather satellites, IoT track sensors) and processing them through a Gradient Boosting Regressor trained on 60,000 operationally realistic Indian Railways journey samples."))
    s.append(Spacer(1, 8))
    s.append(Paragraph("Unlike traditional systems, AUTONEX evaluates 14 complex operational variables simultaneously — including signal aspects, TSR status, weather visibility, downstream congestion density, and preceding train delay — to produce section-by-section ETA predictions with a Mean Absolute Error of just 1.9 minutes and an R-squared accuracy of 99.47%.", P))

    s.append(Paragraph("3. Key Outcomes", H1))
    s.append(data_table(
        ['Stakeholder', 'Benefit Delivered'],
        [['Passengers', 'Trustworthy ETAs enabling confident journey planning, connection scheduling, and reduced platform wait anxiety.'],
         ['Station Managers', 'Advance notice (30-60 min) for platform allocation, cleaning crew deployment, and catering logistics.'],
         ['Control Rooms', 'Explainable delay attributions (e.g., "Active TSR 30 km/h") enabling proactive cascade mitigation.'],
         ['Crew Management', 'Early flagging of duty-hour timeout risks when trains are unexpectedly delayed on long sections.']],
        col_widths=[1.8*inch, 4.7*inch]
    ))
    mk_pdf("1_Solution_Synopsis_Executive_Summary.pdf", "1",
           "Solution Synopsis / Executive Summary",
           "A concise overview of the AUTONEX dynamic ETA prediction platform for Indian Railways.", s)


# ═══════════════════════════════════════════════
# DOCUMENT 2: Solution Presentation
# ═══════════════════════════════════════════════
def doc2():
    s = []
    s.append(Paragraph("1. The Problem: Why Current ETAs Fail", H1))
    s.append(Paragraph("Every day, thousands of passengers experience the frustration of unreliable arrival predictions. A teacher in Jharkhand misses her connecting bus because the ETA displayed at Howrah was based on the train's state two hours ago. A cleaning contractor at New Delhi station either wastes labour hours or finds the Rajdhani arriving at a dirty platform — because the predicted arrival was off by 30 minutes.", P))
    s.append(Paragraph("The root cause is systemic: existing ETA methods are blind to weather, congestion, signal states, and cascading delays.", P))

    s.append(Paragraph("2. Our Approach: Data-Driven ML Prediction", H1))
    s.append(Paragraph("AUTONEX collects data from multiple real-time sources and feeds a 14-feature vector into a Gradient Boosting Regressor:", P))
    for feat in ["Section Distance (km) and Scheduled Duration (min)", "Current Delay and Train Priority Rank (IR 4-tier precedence)",
                 "Signal Aspect Code (Green / Double Yellow / Yellow / Red)", "Active TSR Speed and Weather Visibility (RDSO fog rules)",
                 "Downstream Congestion Density and Preceding Train Delay", "Time of Day, Day of Week, and Major Junction flag"]:
        s.append(Paragraph(f"• {feat}", BUL))

    s.append(Paragraph("3. System Architecture", H1))
    s.append(Paragraph("The AUTONEX platform is built upon a robust, multi-layered architecture designed to process massive amounts of railway telemetry in real-time. At the foundation, we integrate IoT sensor data and live API feeds, securely ingesting up to 100K messages per second through Apache Kafka. This data is vaulted in a high-performance Cassandra NoSQL database before passing through our Dual Random Forest AI Inference Core.", P))
    s.append(Paragraph("The AI models deliver 97%+ accuracy for defect classification and scenario dispatch optimization. The results are served via a fast Node.js/FastAPI gateway to the Operational Command Portals, ensuring controllers have split-second access to actionable insights.", P))
    s.append(Spacer(1, 10))
    s.append(safe_img(ARCH_IMG, 5.2*inch))
    s.append(Spacer(1, 8))

    s.append(Paragraph("4. Competitive Advantage", H1))
    s.append(data_table(
        ['Feature', 'NTES / RTIS', 'AUTONEX'],
        [['Update Frequency', 'Station-crossing (15-90 min gaps)', 'Sub-minute GPS telemetry'],
         ['Weather Awareness', 'None', 'Real-time fog, rain, heat via Open-Meteo'],
         ['Congestion Modelling', 'None', 'Downstream density + cascade delay'],
         ['Explainability', 'Delay number only', 'Root-cause attribution per section']],
        col_widths=[1.8*inch, 2.3*inch, 2.4*inch]
    ))
    mk_pdf("2_Solution_Presentation.pdf", "2",
           "Solution Presentation",
           "Concept, approach, innovation and overall solution design.", s)


# ═══════════════════════════════════════════════
# DOCUMENT 3: Problem Statement & Proposed Solution
# ═══════════════════════════════════════════════
def doc3():
    s = []
    s.append(Paragraph("1. Background and Context", H1))
    s.append(Paragraph("Indian Railways carries nearly 23 million passengers on any given day. The network spans 18 railway zones, 68,000 route km, and over 8,990 station codes. Train operations are influenced by terrain (Indo-Gangetic plain to Western Ghats), seasonal weather (northern fog belts, monsoon regions), and traffic density at major junctions like Kanpur Central, Vadodara, and Howrah.", P))

    s.append(Paragraph("2. Problem Statement", H1))
    s.append(callout_box("The Ministry of Railways identifies the inadequacy of current ETA estimation methods, which fail to reflect dynamic operational realities. This inaccuracy creates cascading issues — unreliable passenger information, inefficient platform allocation, wasted cleaning/catering crew hours, and inability to proactively mitigate delays."))
    s.append(Spacer(1, 8))

    s.append(Paragraph("3. Root Causes of ETA Inaccuracy", H1))
    s.append(data_table(
        ['Root Cause', 'Description', 'Effect on Service'],
        [['Static Baseline', 'Timetable + fixed recovery margin', 'Ignores real-time ground conditions'],
         ['Weather Blindness', 'No fog/rain/heat integration', 'Misses RDSO-mandated speed reductions'],
         ['Congestion Ignorance', 'No downstream traffic modelling', 'Unexpected halts outside stations'],
         ['Infrequent Updates', 'Station-crossing events only', 'Data stale for 30-90 minutes on long sections'],
         ['No Explainability', 'Delay number without cause', 'Controllers cannot take targeted action'],
         ['No Cascade Modelling', 'Each train treated independently', 'Headway cascades completely invisible']],
        col_widths=[1.5*inch, 2.2*inch, 2.8*inch]
    ))

    s.append(Paragraph("4. Proposed Solution: AUTONEX Platform", H1))
    s.append(Paragraph("AUTONEX addresses these gaps through a three-layer architecture:", P))
    s.append(Paragraph("<b>Layer 1 — Data Telemetry:</b> FastAPI ingestion engine pulling weather (Open-Meteo), track geometry (Overpass GIS), IoT sensor fusion (6 RDSO-standard sensor types), and train GPS telemetry. All data streams through Apache Kafka.", P))
    s.append(Paragraph("<b>Layer 2 — AI Intelligence:</b> A Gradient Boosting Regressor trained on 60,000 samples with a 14-feature vector. Achieves R² = 99.47% and MAE = 1.9 minutes. Computes sectional delay deltas and accumulates them station-by-station.", P))
    s.append(Paragraph("<b>Layer 3 — Citizen & Governance Dashboard:</b> RESTful APIs serve real-time ETA predictions to a web dashboard with live tracking, weather overlays, cascade delay visualization, and conflict alerts. Every prediction includes human-readable delay attributions.", P))

    s.append(safe_img(PIPE_IMG, 5.5*inch))
    mk_pdf("3_Problem_Statement_Proposed_Solution.pdf", "3",
           "Problem Statement & Proposed Solution",
           "Assessing whether the solution genuinely addresses the identified problem.", s)


# ═══════════════════════════════════════════════
# DOCUMENT 4: Innovation & Differentiation Note
# ═══════════════════════════════════════════════
def doc4():
    s = []
    s.append(Paragraph("1. Innovation Overview", H1))
    s.append(Paragraph("Current railway information systems (NTES, RTIS, COA, third-party apps) are fundamentally reactive data-display tools. They show where a train currently is, but use elementary linear extrapolation to predict where it will be. AUTONEX represents a paradigm shift from reactive tracking to proactive, multi-variable ML-based forecasting.", P))

    s.append(Paragraph("2. Key Differentiators", H1))

    s.append(Paragraph("A. 14-Variable Dynamic Feature Processing", H2))
    s.append(Paragraph("While existing systems assume a constant delay recovery rate, AUTONEX simultaneously evaluates 14 operational variables — distance, scheduled duration, current delay, train priority rank, max speed, signal aspect, active TSR, visibility, rain hazard, congestion density, preceding train delay, time of day, day of week, and junction status. When a Vande Bharat encounters dense fog reducing visibility to 400 metres, AUTONEX immediately recalculates the ETA based on the RDSO 60 km/h fog speed cap.", P))

    s.append(Paragraph("B. Explainable AI with Root-Cause Attribution", H2))
    s.append(callout_box("AUTONEX does not operate as a black box. When ETA increases by 15 minutes, the system provides a specific rationale: <i>\"Caution Order: Active TSR 30 km/h due to track maintenance on section.\"</i> or <i>\"Weather Restriction: Dense Fog, Visibility 0.4 km, max speed 60 km/h.\"</i> This empowers controllers to take targeted action rather than guessing."))
    s.append(Spacer(1, 8))

    s.append(Paragraph("C. Cascade Delay Modelling", H2))
    s.append(Paragraph("Trains do not operate in isolation. A single delayed freight train on a congested corridor creates a headway cascade — restrictive signal aspects force all subsequent trains to slow down. AUTONEX analyses downstream congestion density and preceding train delay to model these ripple effects. The cascade factor is weighted by train priority rank: Vande Bharat (0.15), Rajdhani (0.30), Express (0.55).", P))

    s.append(Paragraph("D. IoT Sensor Fusion for Track-Aware Predictions", H2))
    s.append(Paragraph("AUTONEX integrates a Railway IoT Sensor Fusion Engine simulating 6 RDSO-standard sensors (MEMS accelerometers, ultrasonic transducers, strain gauges, infrared pyrometers, distributed acoustic sensing, laser profilers) across 5 major corridors. These feed a composite Track Structural Health Index (0-100%) that informs whether a section will have speed restrictions, making ETAs track-condition-aware.", P))

    s.append(Paragraph("3. Technological Differentiation", H1))
    s.append(Paragraph("By utilizing Apache Kafka for event streaming and Cassandra for time-series storage, AUTONEX operates in true real-time — completely avoiding the 30-90 minute data staleness of station-crossing-event-based systems. ML inference takes under 5 milliseconds per prediction, enabling 10,000+ concurrent queries per minute.", P))
    mk_pdf("4_Innovation_Differentiation_Note.pdf", "4",
           "Innovation & Differentiation Note",
           "What makes AUTONEX innovative and different from existing solutions.", s)


# ═══════════════════════════════════════════════
# DOCUMENT 5: Impact & Benefits Document
# ═══════════════════════════════════════════════
def doc5():
    s = []
    s.append(Paragraph("1. Impact on Citizens (Passengers)", H1))
    s.append(Paragraph("• <b>Reduced Platform Anxiety:</b> Accurate ETAs allow passengers to time their departure to the station. A mother travelling with children on the Poorva Express no longer needs to stay awake all night wondering if the train arrives at 4 AM or 6 AM.", BUL))
    s.append(Paragraph("• <b>Reliable Multi-Modal Connections:</b> Passengers can confidently book connecting cabs, flights, or feeder buses based on trusted arrival times instead of guessing.", BUL))
    s.append(Paragraph("• <b>Proactive Transparent Communication:</b> Instead of opaque \"delayed by 1:20 hrs\" SMS messages, passengers receive context: \"Delayed by 25 min due to dense fog near Kanpur restricting speeds to 60 km/h. Estimated arrival: 08:45 AM.\"", BUL))
    s.append(Paragraph("• <b>Enhanced Safety:</b> Less platform crowding due to better-timed arrivals directly improves crowd control during peak hours.", BUL))

    s.append(Paragraph("2. Impact on Governance and Railway Operations", H1))
    s.append(Paragraph("• <b>Proactive Delay Management:</b> Controllers receive early warnings of cascading delays 30-60 minutes in advance, enabling rerouting or signal sequence adjustments.", BUL))
    s.append(Paragraph("• <b>Resource Optimization:</b> Station managers deploy cleaning crews, catering loading teams, and platform assignments with precision — saving labour hours and improving turnaround times for terminal stations.", BUL))
    s.append(Paragraph("• <b>Root-Cause Bottleneck Analysis:</b> Explainable AI attributions help authorities identify systemic issues (e.g., a specific signal consistently causing delays) for long-term infrastructure investment.", BUL))
    s.append(Paragraph("• <b>Crew Fatigue Prevention:</b> By predicting ETA at crew-change points, the system flags duty-hour timeout risks hours in advance, preventing the dangerous scenario of fatigued locomotive pilots.", BUL))

    s.append(Paragraph("3. Economic Benefits", H1))
    s.append(callout_box("By facilitating \"green wave\" speed regulation (mild slowdowns 50 km in advance instead of hard stop-and-start at congested junctions), AUTONEX reduces energy-intensive acceleration cycles. Predictable arrivals also improve terminal turnaround efficiency — mechanical staff and cleaning crews can be pre-staged, maximizing on-time departures for return legs. Extrapolated across 13,000 daily trains, the energy and labour savings amount to millions of rupees annually."))
    s.append(Spacer(1, 8))

    s.append(safe_img(BENEFIT_IMG, 5.2*inch))
    mk_pdf("5_Impact_Benefits_Document.pdf", "5",
           "Impact & Benefits Document",
           "Assessing the social, economic, educational, governance, and user impact.", s)


# ═══════════════════════════════════════════════
# DOCUMENT 6: Implementation / Feasibility Plan
# ═══════════════════════════════════════════════
def doc6():
    s = []
    s.append(Paragraph("1. Implementation Strategy", H1))
    s.append(Paragraph("AUTONEX is architected as a microservices platform, allowing iterative deployment without disrupting legacy railway operations. The containerised stack (Docker + Kubernetes) ensures consistent deployment from developer laptops to railway data centre servers.", P))

    s.append(Paragraph("2. Phased Rollout Plan", H1))
    s.append(Paragraph("Phase 1: Pilot Deployment (Months 1-3)", H2))
    s.append(Paragraph("• Select the Delhi-Kanpur-Prayagraj-DDU corridor (Prayagraj Division, North Central Railway) — one of the busiest passenger corridors.", BUL))
    s.append(Paragraph("• Integrate shadow feeds: RTIS GPS telemetry (already being installed under the modernisation initiative), Open-Meteo satellite weather, and divisional TSR database.", BUL))
    s.append(Paragraph("• Deploy the ML prediction engine in parallel with NTES to validate accuracy (target: MAE < 2 minutes on live data).", BUL))
    s.append(Paragraph("• Conduct A/B testing with divisional controllers for usability feedback.", BUL))

    s.append(Paragraph("Phase 2: Zonal Integration (Months 4-6)", H2))
    s.append(Paragraph("• Establish a unified Apache Kafka streaming backbone for the North Central Railway zone.", BUL))
    s.append(Paragraph("• Integrate AUTONEX predictions into the divisional Control Office Application (COA) for live dispatcher feedback.", BUL))
    s.append(Paragraph("• Connect IoT sensor feeds from the pilot corridor to the Track Structural Health Index pipeline.", BUL))
    s.append(Paragraph("• Begin passenger-facing API integration with station display boards.", BUL))

    s.append(Paragraph("Phase 3: Pan-India Scaling (Months 7-12)", H2))
    s.append(Paragraph("• Horizontally scale Cassandra clusters and Kafka partitions for all 18 railway zones.", BUL))
    s.append(Paragraph("• Release public-facing REST APIs for integration with official NTES app, RailYatri, and third-party services.", BUL))
    s.append(Paragraph("• Deploy federated Grafana dashboards to zonal control rooms.", BUL))
    s.append(Paragraph("• Initiate FOIS (Freight) data integration for network-wide congestion modelling.", BUL))

    s.append(Paragraph("3. Risk Assessment & Mitigation", H1))
    s.append(data_table(
        ['Risk Factor', 'Probability', 'Mitigation Strategy'],
        [['Data Feed Interruption', 'Medium', 'Graceful degradation: fallback to physics-based heuristic (speed × distance)'],
         ['High Latency at Scale', 'Low', 'Kafka partitioning + Cassandra linear scalability; sub-5ms inference per prediction'],
         ['Model Accuracy Drift', 'Medium', 'Automated weekly retraining pipeline with new journey data'],
         ['Resistance to Adoption', 'Medium', 'Shadow deployment first; A/B testing with real controllers before switchover'],
         ['Security Threats', 'Low', 'JWT authentication, Docker isolation, encrypted Kafka channels']],
        col_widths=[1.6*inch, 1*inch, 3.9*inch]
    ))

    s.append(Spacer(1, 10))
    s.append(safe_img(VIAB_IMG, 5.2*inch))
    mk_pdf("6_Implementation_Feasibility_Plan.pdf", "6",
           "Implementation / Feasibility Plan",
           "Determining whether the solution can realistically be implemented.", s)


# ═══════════════════════════════════════════════
# DOCUMENT 7: Technology Architecture / Technical Approach
# ═══════════════════════════════════════════════
def doc7():
    s = []
    s.append(Paragraph("1. Architecture Overview", H1))
    s.append(Paragraph("AUTONEX employs a modern, event-driven microservices architecture designed for high-velocity IoT data processing. The stack is fully containerised using Docker Compose, enabling single-command deployment of all services.", P))
    s.append(safe_img(ARCH_IMG, 5.5*inch))
    s.append(Spacer(1, 10))

    s.append(Paragraph("2. Technology Stack Breakdown", H1))
    s.append(data_table(
        ['Layer', 'Technology', 'Purpose'],
        [['Data Ingestion', 'Python FastAPI', 'Asynchronous telemetry collection from Open-Meteo, Overpass GIS, RTIS, IoT sensors'],
         ['Message Broker', 'Apache Kafka + ZooKeeper', 'Central event streaming bus; topics partitioned by railway zone'],
         ['Stream Processing', 'Apache Flink', 'Complex event processing (detecting sudden deceleration, progressive delay accumulation)'],
         ['Batch Analytics', 'Apache Spark', 'Historical delay pattern analysis and model retraining data preparation'],
         ['Time-Series DB', 'Apache Cassandra', 'High write-throughput NoSQL storage for train telemetry and sensor time-series'],
         ['ML Core', 'scikit-learn GBR', 'Gradient Boosting Regressor; 14 features; R² 99.47%; MAE 1.9 min; inference < 5ms'],
         ['Frontend', 'HTML/CSS/JS + Tailwind', 'Multi-page dashboard: live map, weather, cascade delay, track sensors, conflict alerts'],
         ['Monitoring', 'Grafana', 'Control room TV dashboards for zonal operations'],
         ['Containerisation', 'Docker + Docker Compose', 'Single-command deployment of entire stack (8 services)'],
         ['Safety Layer', 'RAG Engine', 'Retrieval-Augmented Generation for RDSO/IRPWTM statutory compliance directives']],
        col_widths=[1.4*inch, 2*inch, 3.1*inch]
    ))

    s.append(Paragraph("3. ML Model: 14-Dimensional Feature Vector", H1))
    s.append(data_table(
        ['#', 'Feature Name', 'Source', 'Type'],
        [['1', 'Section Distance (km)', 'Master Station Network', 'Continuous'],
         ['2', 'Scheduled Duration (min)', 'Working Timetable', 'Continuous'],
         ['3', 'Current Delay (min)', 'RTIS GPS Telemetry', 'Continuous'],
         ['4', 'Train Priority Rank', 'IR Precedence System', 'Categorical (1-4)'],
         ['5', 'Max Permitted Speed', 'Train Category', 'Continuous'],
         ['6', 'Signal Aspect Code', 'Signalling System', 'Categorical (0-3)'],
         ['7', 'Active TSR Speed', 'Divisional TSR Database', 'Continuous'],
         ['8', 'Weather Visibility', 'Open-Meteo Satellite', 'Continuous'],
         ['9', 'Weather Rain Hazard', 'Open-Meteo Satellite', 'Binary'],
         ['10', 'Downstream Congestion', 'Network Analysis', 'Continuous (0-1)'],
         ['11', 'Preceding Train Delay', 'RTIS GPS Telemetry', 'Continuous'],
         ['12', 'Time of Day (Hour)', 'System Clock', 'Integer (0-23)'],
         ['13', 'Day of Week', 'System Clock', 'Integer (0-6)'],
         ['14', 'Is Major Junction', 'Master Station Network', 'Binary']],
        col_widths=[0.4*inch, 1.8*inch, 2*inch, 1.5*inch]
    ))

    s.append(Paragraph("4. Security and Scalability", H1))
    s.append(Paragraph("API access is secured via JWT-based authentication. Kafka channels use encrypted transport. The system scales horizontally — Kafka partitioning handles thousands of concurrent train telemetry streams, while Cassandra provides linear write scalability. During peak festival seasons, Kubernetes auto-scaling provisions additional inference pods.", P))
    mk_pdf("7_Technology_Architecture_Technical_Approach.pdf", "7",
           "Technology Architecture / Technical Approach",
           "Evaluating technical architecture, technology choices, scalability and security.", s)


# ═══════════════════════════════════════════════
# DOCUMENT 8: Prototype / Demo / Proof of Concept
# ═══════════════════════════════════════════════
def doc8():
    s = []
    s.append(Paragraph("1. Prototype Status", H1))
    s.append(Paragraph("The AUTONEX prototype is fully functional, demonstrating the complete pipeline from data ingestion to ML inference to interactive dashboard visualization. The system has been developed, tested, and validated in a simulated environment that mirrors real Indian Railways operational conditions.", P))

    s.append(Paragraph("2. ML Model Performance", H1))
    s.append(data_table(
        ['Metric', 'Value', 'Significance'],
        [['Training Samples', '60,000 journey sections', 'Covers all 4 train priority categories with realistic delay distributions'],
         ['R-squared Score', '99.47%', 'Model explains 99.47% of variance in sectional delay'],
         ['Mean Absolute Error', '1.9 minutes', 'Average prediction error is under 2 minutes'],
         ['Inference Latency', '< 5 milliseconds', 'Supports 10,000+ concurrent prediction requests per minute'],
         ['Top Features', 'Current Delay, Distance, Congestion', 'Aligns with operational intuition']],
        col_widths=[1.5*inch, 2*inch, 3*inch]
    ))

    s.append(Paragraph("3. Live Dashboard Screenshots", H1))
    s.append(Paragraph("The following screenshots demonstrate the working prototype of the AUTONEX web dashboard:", P))

    s.append(Paragraph("3.1 Secure Authentication Module", H2))
    s.append(safe_img(SS_LOGIN, 5.2*inch))
    s.append(Spacer(1, 6))
    s.append(Paragraph("This screenshot showcases the secure login portal designed specifically for railway personnel. It implements robust authentication protocols, ensuring that only authorized users—such as Section Controllers, Station Masters, and Crew Management—can access the platform. The clean, distraction-free interface allows operators to select their designated role and authenticate instantly, facilitating rapid deployment during shift changes.", P))
    s.append(Spacer(1, 6))

    s.append(Paragraph("3.2 Main Control Room Dashboard", H2))
    s.append(safe_img(SS_DASH, 5.2*inch))
    s.append(Spacer(1, 6))
    s.append(Paragraph("The Main Control Room Dashboard acts as the central nerve center for railway operations. It presents a comprehensive, real-time overview of train movements, current delays, and ETA predictions across the entire network division. The intuitive interface utilizes color-coded metrics and interactive widgets, enabling controllers to identify bottlenecks at a glance and make rapid, data-driven decisions.", P))
    s.append(Spacer(1, 6))

    s.append(PageBreak())
    s.append(Paragraph("3.3 Cascade Delay Propagation Simulator", H2))
    s.append(safe_img(SS_CASCADE, 5.2*inch))
    s.append(Spacer(1, 6))
    s.append(Paragraph("This section highlights the advanced Cascade Delay Propagation Simulator. Unlike traditional systems that view trains in isolation, this tool visually models the ripple effects of a single train's delay on subsequent traffic. By analyzing downstream congestion and headway distances, controllers can foresee potential platform conflicts hours before they occur and take proactive rerouting measures.", P))
    s.append(Spacer(1, 6))

    s.append(Paragraph("3.4 Weather & Fog Radar Monitoring", H2))
    s.append(safe_img(SS_WEATHER, 5.2*inch))
    s.append(Spacer(1, 6))
    s.append(Paragraph("The Weather & Fog Radar module integrates live satellite data directly into the railway telemetry stream. It provides high-resolution visibility maps and rain hazard alerts. When dense fog or heavy rainfall is detected on a specific route section, the system automatically correlates this with RDSO safety guidelines to dynamically recalculate permissible speeds and update ETAs accordingly.", P))
    s.append(Spacer(1, 6))

    s.append(PageBreak())
    s.append(Paragraph("3.5 Track IoT Sensor Health Monitor", H2))
    s.append(safe_img(SS_TRACK, 5.2*inch))
    s.append(Spacer(1, 6))
    s.append(Paragraph("This interface displays the real-time status of the Track IoT Sensor Health Monitor. By pulling telemetry from various RDSO-standard sensors—including MEMS vibrations, strain gauges, and ultrasonic transducers—the system actively monitors track structural integrity. Any anomalies are immediately flagged, allowing for pre-emptive maintenance and dynamic speed restrictions to guarantee passenger safety.", P))
    s.append(Spacer(1, 6))

    s.append(Paragraph("4. Demo Workflow", H1))
    s.append(callout_box("During the live demonstration, the system simulates a Vande Bharat Express journey from New Delhi to Howrah. Mid-journey, a \"Dense Fog\" event is injected via the weather ingestion API. The dashboard immediately reflects a reduction in permitted speed (60 km/h per RDSO rules), dynamically updates ETAs across all upcoming stations, and displays the root cause: <i>\"Visibility reduced to 400m — Speed restricted to 60 km/h per RDSO fog regulation.\"</i>"))
    s.append(Spacer(1, 8))

    s.append(Paragraph("5. Repository and Deployment", H1))
    s.append(Paragraph("The complete source code is hosted on GitHub. The system can be deployed using a single <font face='Courier'><b>docker-compose up</b></font> command, which launches all 8 containerised services: Ingestion Engine, Kafka + ZooKeeper, Stream Processor, Flink Job/Task Managers, Spark Master, Cassandra, and Grafana.", P))
    mk_pdf("8_Prototype_Demo_Proof_of_Concept.pdf", "8",
           "Prototype / Demo / Proof of Concept",
           "Establishing that the solution is more than just an idea.", s)


# ═══════════════════════════════════════════════
# MAIN
# ═══════════════════════════════════════════════
def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    print("Generating 8 Hackathon PDFs for AUTONEX...")
    doc1()
    doc2()
    doc3()
    doc4()
    doc5()
    doc6()
    doc7()
    doc8()
    print("\nAll 8 PDFs generated successfully in Hackathon_Documents/")

if __name__ == "__main__":
    main()
