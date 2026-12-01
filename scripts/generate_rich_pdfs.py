import os
from reportlab.lib.pagesizes import A4, landscape
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.units import inch
from functools import partial

# Constants
OUTPUT_DIR = r"c:\Users\Padam Kishore\Pictures\PROJECT-KAVACH\Hackathon_Documents"
IMG_HERO = r"c:\Users\Padam Kishore\Pictures\PROJECT-KAVACH\frontend\src\assets\images\train_hero.jpg"
IMG_ARCH = r"c:\Users\Padam Kishore\Pictures\PROJECT-KAVACH\presentation\deck_assets\architecture_diagram.png"
IMG_PIPE = r"c:\Users\Padam Kishore\Pictures\PROJECT-KAVACH\presentation\deck_assets\pipeline_diagram.png"
IMG_BENE = r"c:\Users\Padam Kishore\Pictures\PROJECT-KAVACH\presentation\deck_assets\benefits_tree.png"
IMG_VIAB = r"c:\Users\Padam Kishore\Pictures\PROJECT-KAVACH\presentation\deck_assets\viability_chart.png"
IMG_PROTO1 = r"c:\Users\Padam Kishore\Pictures\PROJECT-KAVACH\frontend\src\assets\images\login_reference_1.png"
IMG_PROTO2 = r"c:\Users\Padam Kishore\Pictures\PROJECT-KAVACH\frontend\src\assets\images\role_selection_reference_2.png"

styles = getSampleStyleSheet()

from reportlab.lib.utils import ImageReader

def safe_image(path, width, height=None):
    if os.path.exists(path):
        img_reader = ImageReader(path)
        iw, ih = img_reader.getSize()
        if height is None:
            height = width * (ih / float(iw))
        img = Image(path, width=width, height=height)
        img.hAlign = 'CENTER'
        return img
    return Paragraph(f"[Image Missing: {os.path.basename(path)}]", styles['Normal'])

# ==========================================
# DOC 1: SYNOPSIS (Clean Corporate Red/Gray)
# ==========================================
def header_doc1(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(colors.HexColor("#b91c1c")) # Deep Red
    canvas.rect(0, doc.pagesize[1] - 50, doc.pagesize[0], 50, fill=1, stroke=0)
    canvas.setFillColor(colors.white)
    canvas.setFont("Helvetica-Bold", 16)
    canvas.drawString(40, doc.pagesize[1] - 32, "PROJECT SYNOPSIS: AUTONEX")
    canvas.restoreState()

def build_doc1():
    doc = SimpleDocTemplate(os.path.join(OUTPUT_DIR, "1_Solution_Synopsis_Executive_Summary.pdf"), pagesize=A4, topMargin=70)
    story = []
    
    h1 = ParagraphStyle('H1', fontName='Helvetica-Bold', fontSize=18, textColor=colors.HexColor("#b91c1c"), spaceAfter=10)
    p = ParagraphStyle('P', fontName='Helvetica', fontSize=11, leading=16, spaceAfter=12)
    
    story.append(safe_image(IMG_HERO, 6*inch))
    story.append(Spacer(1, 20))
    story.append(Paragraph("1. Executive Summary", h1))
    story.append(Paragraph("Indian Railways operates over 13,000 passenger trains daily. Despite its immense scale, passengers and staff consistently face a core challenge: the lack of accurate, real-time Expected Time of Arrival (ETA).", p))
    story.append(Paragraph("AUTONEX is a next-generation, ML-powered platform that revolutionizes ETA forecasting. By abandoning static assumptions and embracing dynamic variables, AUTONEX predicts train arrivals with unprecedented accuracy.", p))
    
    story.append(Spacer(1, 15))
    story.append(Paragraph("2. Core Innovation", h1))
    
    box_style = TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#fef2f2')),
        ('LINEBEFORE', (0,0), (0,-1), 4, colors.HexColor('#b91c1c')),
        ('PADDING', (0,0), (-1,-1), 15)
    ])
    story.append(Table([[Paragraph("<b>Gradient Boosting Regressor:</b> Unlike NTES/RTIS that merely track position, AUTONEX evaluates 14 complex operational variables simultaneously.", p)]], style=box_style))
    
    doc.build(story, onFirstPage=header_doc1, onLaterPages=header_doc1)

# ==========================================
# DOC 2: PRESENTATION (Landscape Dark Mode)
# ==========================================
def header_doc2(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(colors.HexColor("#0f172a")) # Navy background
    canvas.rect(0, 0, doc.pagesize[0], doc.pagesize[1], fill=1, stroke=0)
    canvas.setFillColor(colors.HexColor("#94a3b8"))
    canvas.setFont("Helvetica-Bold", 12)
    canvas.drawString(40, doc.pagesize[1] - 40, "AUTONEX - SLIDE DECK")
    canvas.restoreState()

def build_doc2():
    doc = SimpleDocTemplate(os.path.join(OUTPUT_DIR, "2_Solution_Presentation.pdf"), pagesize=landscape(A4), topMargin=60)
    story = []
    
    title = ParagraphStyle('Title', fontName='Helvetica-Bold', fontSize=28, textColor=colors.HexColor("#38bdf8"), spaceAfter=20)
    p = ParagraphStyle('P', fontName='Helvetica', fontSize=16, leading=22, textColor=colors.HexColor("#f8fafc"), spaceAfter=15)
    
    story.append(Paragraph("1. The Problem with Static ETA", title))
    story.append(Paragraph("• Current ETAs on Indian Railways rely on static timetables and linear delay extrapolation.", p))
    story.append(Paragraph("• They fail to account for real-time, dynamic factors like sudden weather changes, fog, or active TSRs.", p))
    
    story.append(PageBreak())
    
    story.append(Paragraph("2. Our ML Architecture", title))
    story.append(safe_image(IMG_ARCH, 5.5*inch))
    
    doc.build(story, onFirstPage=header_doc2, onLaterPages=header_doc2)

# ==========================================
# DOC 3: PROBLEM/SOLUTION (Formal Blueprint)
# ==========================================
def header_doc3(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(colors.HexColor("#1d4ed8"))
    canvas.setLineWidth(3)
    canvas.rect(30, 30, doc.pagesize[0]-60, doc.pagesize[1]-60, fill=0, stroke=1)
    canvas.restoreState()

def build_doc3():
    doc = SimpleDocTemplate(os.path.join(OUTPUT_DIR, "3_Problem_Statement_Proposed_Solution.pdf"), pagesize=A4, topMargin=50, bottomMargin=50, leftMargin=50, rightMargin=50)
    story = []
    
    h1 = ParagraphStyle('H1', fontName='Helvetica-Bold', fontSize=22, textColor=colors.HexColor("#1e40af"), alignment=1, spaceAfter=20)
    h2 = ParagraphStyle('H2', fontName='Helvetica-Bold', fontSize=16, textColor=colors.HexColor("#1e40af"), spaceBefore=20, spaceAfter=10)
    p = ParagraphStyle('P', fontName='Helvetica', fontSize=11, leading=16, spaceAfter=10)
    
    story.append(Paragraph("PROBLEM STATEMENT & PROPOSED SOLUTION", h1))
    
    story.append(Paragraph("1. Background & Context", h2))
    story.append(Paragraph("Indian Railways is the lifeblood of the nation, but train operations are highly dynamic. Currently, predicting when a train will arrive (ETA) is done using static timetables.", p))
    
    story.append(Paragraph("2. Solution Pipeline", h2))
    story.append(safe_image(IMG_PIPE, 6*inch))
    story.append(Paragraph("AUTONEX is designed in three layers: Data Telemetry, AI Intelligence, and Citizen Dashboard.", p))
    
    doc.build(story, onFirstPage=header_doc3, onLaterPages=header_doc3)

# ==========================================
# DOC 4: INNOVATION (Vibrant Gradient / Purple)
# ==========================================
def header_doc4(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(colors.HexColor("#db2777"))
    canvas.rect(0, doc.pagesize[1] - 80, doc.pagesize[0], 80, fill=1, stroke=0)
    canvas.setFillColor(colors.white)
    canvas.setFont("Helvetica-Bold", 24)
    canvas.drawCentredString(doc.pagesize[0]/2, doc.pagesize[1] - 45, "INNOVATION & DIFFERENTIATION")
    canvas.restoreState()

def build_doc4():
    doc = SimpleDocTemplate(os.path.join(OUTPUT_DIR, "4_Innovation_Differentiation_Note.pdf"), pagesize=A4, topMargin=100)
    story = []
    h2 = ParagraphStyle('H2', fontName='Helvetica-Bold', fontSize=14, textColor=colors.HexColor("#be185d"), spaceAfter=5)
    p = ParagraphStyle('P', fontName='Helvetica', fontSize=11, leading=16)
    
    box = TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#fdf2f8')),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#fbcfe8')),
        ('PADDING', (0,0), (-1,-1), 15),
        ('BOTTOMPADDING', (0,0), (-1,-1), 25)
    ])
    
    data = [
        [Paragraph("Multi-Variable Dynamic Processing", h2)],
        [Paragraph("Integrates 14 dynamic variables. If a train encounters dense fog, AUTONEX immediately recalculates ETA based on RDSO safety regulations.", p)]
    ]
    story.append(Table(data, style=box, colWidths=[6*inch]))
    story.append(Spacer(1, 20))
    
    data2 = [
        [Paragraph("Explainable AI (XAI)", h2)],
        [Paragraph("AUTONEX doesn't operate as a black box. It attributes delays to specific causes, empowering controllers to take targeted action.", p)]
    ]
    story.append(Table(data2, style=box, colWidths=[6*inch]))
    
    doc.build(story, onFirstPage=header_doc4, onLaterPages=header_doc4)

# ==========================================
# DOC 5: IMPACT (Graphic & Visual Green Theme)
# ==========================================
def header_doc5(canvas, doc):
    canvas.saveState()
    canvas.setFillColor(colors.HexColor("#059669"))
    canvas.rect(0, 0, 20, doc.pagesize[1], fill=1, stroke=0)
    canvas.restoreState()

def build_doc5():
    doc = SimpleDocTemplate(os.path.join(OUTPUT_DIR, "5_Impact_Benefits_Document.pdf"), pagesize=A4, leftMargin=50)
    story = []
    
    title = ParagraphStyle('Title', fontName='Helvetica-Bold', fontSize=28, textColor=colors.HexColor("#047857"), spaceAfter=20)
    story.append(Paragraph("IMPACT & BENEFITS", title))
    story.append(safe_image(IMG_BENE, 6*inch))
    
    doc.build(story, onFirstPage=header_doc5, onLaterPages=header_doc5)

# ==========================================
# DOC 6: FEASIBILITY (Technical Chart)
# ==========================================
def build_doc6():
    doc = SimpleDocTemplate(os.path.join(OUTPUT_DIR, "6_Implementation_Feasibility_Plan.pdf"), pagesize=A4)
    story = []
    
    h1 = ParagraphStyle('H1', fontName='Courier-Bold', fontSize=20, textColor=colors.black, spaceAfter=20)
    story.append(Paragraph("> ./deploy_autonex --plan=feasibility", h1))
    story.append(safe_image(IMG_VIAB, 6*inch))
    
    doc.build(story)

# ==========================================
# DOC 7: ARCHITECTURE (Full Page Diagram)
# ==========================================
def build_doc7():
    doc = SimpleDocTemplate(os.path.join(OUTPUT_DIR, "7_Technology_Architecture_Technical_Approach.pdf"), pagesize=A4)
    story = []
    
    h1 = ParagraphStyle('H1', fontName='Helvetica-Bold', fontSize=22, textColor=colors.HexColor("#334155"), alignment=1, spaceAfter=20)
    story.append(Paragraph("TECHNOLOGY ARCHITECTURE", h1))
    story.append(safe_image(IMG_ARCH, 6*inch))
    
    doc.build(story)

# ==========================================
# DOC 8: PROTOTYPE (Gallery UI)
# ==========================================
def build_doc8():
    doc = SimpleDocTemplate(os.path.join(OUTPUT_DIR, "8_Prototype_Demo_Proof_of_Concept.pdf"), pagesize=A4)
    story = []
    
    h1 = ParagraphStyle('H1', fontName='Helvetica-Bold', fontSize=24, textColor=colors.HexColor("#4f46e5"), alignment=1, spaceAfter=20)
    story.append(Paragraph("PROTOTYPE DEMO / PROOF OF CONCEPT", h1))
    
    story.append(safe_image(IMG_PROTO1, 6*inch))
    story.append(Spacer(1, 20))
    story.append(safe_image(IMG_PROTO2, 6*inch))
    
    doc.build(story)

def main():
    if not os.path.exists(OUTPUT_DIR):
        os.makedirs(OUTPUT_DIR)
        
    build_doc1()
    build_doc2()
    build_doc3()
    build_doc4()
    build_doc5()
    build_doc6()
    build_doc7()
    build_doc8()
    print("Generated 8 distinct ReportLab PDFs with images!")

if __name__ == "__main__":
    main()
