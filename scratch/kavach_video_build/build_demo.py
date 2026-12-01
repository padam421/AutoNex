from __future__ import annotations

import bisect
import math
import os
from pathlib import Path
import subprocess
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
import wave

from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path.cwd()
WORK = ROOT / "scratch" / "kavach_video_build"
OUT = ROOT / "outputs" / "01a1b442-ca85-7541-b074-b3f2f328fe09" / "PROJECT-KAVACH_Live_Demo_Simulation.mp4"
WORK.mkdir(exist_ok=True, parents=True)
OUT.parent.mkdir(exist_ok=True, parents=True)
W, H, FPS = 1280, 720, 24
SR = 48000

BG = "#0B1524"
CARD = "#132237"
INNER = "#101D2E"
EDGE = "#263C52"
TEXT = "#F1F6FA"
MUTED = "#B1C3D5"
TEAL = "#6AE5CF"
BLUE = "#92C9FF"
AMBER = "#FFCF79"
RED = "#FF9B9F"
GREEN = "#9BE7A3"

SCENES = [
    ("WHY KAVACH", "Ek train. Readings se action tak.", [
        ("A slow train or a blocked section can ripple into delays across a railway corridor. A controller needs timely readings to decide what to do.",
         "Ek slow train ya blocked section ka delay aage spread ho sakta hai. Controller ko time par readings chahiye."),
        ("Project Kavach, by Auto Nex, connects monitoring with decisions. This one train prototype demonstrates that loop at tabletop scale.",
         "PROJECT-KAVACH / AutoNex ka goal monitoring ko decisions se jodna hai. Yeh ek-train tabletop simulation hai.")
    ]),
    ("HARDWARE", "Kaunsa part kahan lagega?", [
        ("The powered engine and its matching wheels run on the oval. A controller and motor driver sit in the coach. The wheel sensor counts contrast marks.",
         "Engine apne wheels ke saath oval par chalta hai. Coach mein controller aur DRV8833. Wheel sensor marks count karta hai."),
        ("The front distance sensor faces the track. Trackside, the main board reads the fixed sensors, while the camera supplies its own video stream.",
         "Front ToF track ki taraf dekhta hai. Trackside MAIN fixed sensors padhta hai aur ESP32-CAM apna video stream deta hai.")
    ]),
    ("DATA FLOW", "Sensor → ESP32 → Wi-Fi → Website", [
        ("Sensors are wired to the nearby board. The boards send small telemetry packets over Wi-Fi, and the website refreshes the values and their age.",
         "Sensor paas wale board se wired hai. ESP32 Wi-Fi par telemetry bhejta hai. Website value aur reading ki age dikhati hai."),
        ("Video follows its own stream. Speed commands go the other way, through the website bridge to the train board, with an acknowledgement.",
         "Video ki stream alag hai. Speed command website bridge se train board tak jaati hai, phir acknowledgement aata hai.")
    ]),
    ("START + SPEED UP", "Target alag. Measured speed alag.", [
        ("After arming, the operator raises the target speed. The train ramps up, and the wheel pulses show the measured speed catching up.",
         "ARM ke baad Speed + dabaya. Train dheere accelerate karti hai. Wheel pulses se actual speed target ke paas pahunchti hai."),
        ("Two pulses per revolution in this example. Multiply pulses per second by wheel circumference, then divide by pulses per revolution.",
         "Example mein 2 pulses per revolution. Speed = pulses/sec × wheel circumference ÷ pulses/revolution.")
    ]),
    ("SPEED DOWN", "Speed − se train slow hoti hai.", [
        ("Press Speed Minus. The target drops first. The motor controller lowers its output, and the measured speed falls as the wheels slow.",
         "Speed − dabate hi target pehle girta hai. Driver output kam hota hai aur wheels slow hone par actual speed girti hai."),
        ("The duty percentage describes the drive signal. The actual speed is measured from the wheel, and is shown in centimeters per second.",
         "PWM duty motor ka drive signal hai. Actual speed wheel se measure hoti hai aur cm/s mein dikh rahi hai.")
    ]),
    ("OBSTACLE AUTO-STOP", "Front sensor. Local slowdown. STOP.", [
        ("A block appears ahead. The front distance falls into the slowdown zone. The controller caps speed, then latches a stop at the demo threshold.",
         "Aage block aaya. Front distance kam hote hi speed limit lagti hai. Demo threshold par onboard controller STOP latch karta hai."),
        ("The driver stops the motor before the block. The website shows the range and reason. The local stop runs even if the browser is disconnected.",
         "Train block ke pehle rukti hai. Website distance aur reason dikhati hai. Local STOP browser par depend nahi karta.")
    ]),
    ("TRACKSIDE READINGS", "Bench ke sensors dashboard par", [
        ("At the fixed station, a separate card changes the ultrasonic reading. The distance rule triggers the lamp, relay and buzzer command.",
         "Fixed station par alag card se ultrasonic reading badalti hai. Distance rule LED, relay aur buzzer command ON karta hai."),
        ("The infrared output is a raw digital level. The motion sensor reports acceleration and rotation. A test tap changes the microphone's raw signal.",
         "IR ka LOW/HIGH raw level hai. MPU acceleration aur rotation deta hai. Test tap se mic ka raw signal badalta hai.")
    ]),
    ("RE-ARM + MANUAL STOP", "Block hatao. Re-arm karo. STOP test.", [
        ("Once the block is removed, the train remains stopped until the operator arms it again. The operator starts it, then presses Stop.",
         "Block hatne par train ruki rehti hai. Operator dobara ARM karta hai, train chalti hai, phir manual STOP dabata hai."),
        ("The motor command goes to zero and measured speed settles to zero. A stop acknowledgement is separate from the speed reading.",
         "Motor command zero hoti hai aur measured speed zero par aati hai. STOP acknowledgement aur wheel reading alag hain.")
    ]),
    ("WI-FI LOSS", "Link gaya toh train khud rukti hai.", [
        ("On a second run, the Wi-Fi link drops. The dashboard marks the last reading stale, and the train stops when its local heartbeat timer expires.",
         "Doosri run mein Wi-Fi drop hua. Dashboard reading stale dikhata hai. Onboard heartbeat timeout se train rukti hai."),
        ("When the link returns, the board reports the stop and stays disarmed. A fresh arm command is needed before the train can move.",
         "Wi-Fi wapas aate hi board stop report karta hai. Train disarmed rehti hai. Chalane ke liye fresh ARM chahiye.")
    ]),
    ("PROJECT PURPOSE", "Detect → Decide → Act → Verify", [
        ("The hardware prototype shows a measurable chain from sensor to dashboard, from a decision to motor action, and back to confirmation.",
         "Hardware demo mein sensor se dashboard, decision se motor action, aur wapas confirmation ka flow dikhta hai."),
        ("Auto Nex uses the broader dashboard to explore conflicts, cascading delays, and estimated arrivals. This video simulates the tabletop integration.",
         "AutoNex ka broader dashboard conflicts, cascading delays aur ETA explore karta hai. Yeh tabletop integration ki simulation hai.")
    ]),
]

@dataclass
class SceneTime:
    start: float
    duration: float
    subtitles: list[tuple[float, float, str]]

def run(args, **kwargs):
    return subprocess.run(args, check=True, **kwargs)

def narration():
    tasks = [(i, j, line) for i, scene in enumerate(SCENES) for j, (line, _) in enumerate(scene[2])]
    def synth(task):
        i, j, line = task
        name = f"voice-{i:02d}-{j}"
        (WORK / f"{name}.txt").write_text(line, encoding="ascii")
        run(["ffmpeg","-y","-v","error","-f","lavfi","-i",
             f"flite=textfile={name}.txt:voice=slt","-af","highpass=f=80,lowpass=f=7800,atempo=1.08,volume=1.25",
             "-ac","1","-ar",str(SR),f"{name}.wav"],cwd=WORK)
    with ThreadPoolExecutor(max_workers=5) as pool:
        list(pool.map(synth, tasks))

    clips = []
    for i, scene in enumerate(SCENES):
        pieces=[]
        for j, (_, caption) in enumerate(scene[2]):
            with wave.open(str(WORK/f"voice-{i:02d}-{j}.wav"),"rb") as voice:
                data = voice.readframes(voice.getnframes())
            pieces.append((data,caption))
        clips.append(pieces)

    times = []
    sample = 0
    def silence(w, n):
        nonlocal sample
        count=round(n*SR)
        w.writeframesraw(b"\0\0"*count)
        sample+=count

    with wave.open(str(WORK/"narration.wav"),"wb") as audio:
        audio.setparams((1,2,SR,0,"NONE","not compressed"))
        for i,pieces in enumerate(clips):
            start=sample/SR
            lines=[]
            silence(audio,.40)
            for data,caption in pieces:
                a=sample/SR
                audio.writeframesraw(data)
                sample+=len(data)//2
                lines.append((a-start,sample/SR-start+.30,caption))
                silence(audio,.43)
            elapsed=sample/SR-start
            min_time=[13,15,15,16,14,16,15,15,16,15][i]
            silence(audio,max(.40,min_time-elapsed))
            times.append(SceneTime(start,sample/SR-start,lines))
    return times, sample/SR

FONTS = {}
def font(size, kind="regular"):
    key=(size,kind)
    if key not in FONTS:
        name={"regular":"segoeui.ttf","bold":"segoeuib.ttf","mono":"consola.ttf"}[kind]
        FONTS[key]=ImageFont.truetype(f"C:/Windows/Fonts/{name}", size)
    return FONTS[key]

def text(d, xy, value, size=20, color=TEXT, kind="regular", anchor="lt"):
    d.text(xy, str(value), font=font(size,kind), fill=color, anchor=anchor)
def wrap(d, value, width, size, kind="regular"):
    lines=[]
    for par in value.split("\n"):
        words=par.split()
        line=""
        for word in words:
            s=f"{line} {word}".strip()
            if line and d.textlength(s,font=font(size,kind))>width:
                lines.append(line)
                line=word
            else:
                line=s
        lines.append(line)
    return lines
def paragraph(d,x,y,value,width,size=19,color=MUTED,kind="regular",gap=6):
    for line in wrap(d,value,width,size,kind):
        text(d,(x,y),line,size,color,kind)
        y += size+gap
    return y
def card(d, rect, fill=CARD, outline=EDGE, radius=16):
    d.rounded_rectangle(rect, radius, fill=fill, outline=outline,width=1)
def pill(d,x,y,label,accent=TEAL,fill="#19364A",size=13):
    span=math.ceil(d.textlength(label,font=font(size,"bold")))+24
    d.rounded_rectangle((x,y,x+span,y+25),12,fill=fill)
    text(d,(x+12,y+5),label,size,accent,"bold")
    return span
def line(d,points,fill,width=2):
    d.line(points,fill,width=width,joint="curve")
def arrow(d, x1,y1,x2,y2,color=TEAL):
    line(d,[(x1,y1),(x2,y2)],color,2)
    a=math.atan2(y2-y1,x2-x1)
    d.polygon([(x2,y2),(x2-10*math.cos(a-.48),y2-10*math.sin(a-.48)),(x2-10*math.cos(a+.48),y2-10*math.sin(a+.48))],fill=color)
def node(d,rect,title,detail,accent=TEAL):
    card(d,rect)
    x,y,r,b=rect
    line(d,[(x+16,y+17),(x+43,y+17)],accent,3)
    text(d,(x+16,y+31),title,20,TEXT,"bold")
    paragraph(d,x+16,y+63,detail,r-x-32,15,MUTED,gap=4)

CENTER=(385,354)
RX,RY=265,147
LOOP=240.0
N=840
# Uniform arc-length lookup makes the animated train speed proportional to the shown cm/s.
TRACK = [(CENTER[0]+RX*math.cos(2*math.pi*i/N), CENTER[1]+RY*math.sin(2*math.pi*i/N)) for i in range(N+1)]
CUM=[0.0]
for a,b in zip(TRACK,TRACK[1:]):
    CUM.append(CUM[-1]+math.dist(a,b))
def point(s):
    target=(s%LOOP)/LOOP*CUM[-1]
    j=max(0,min(N-1,bisect.bisect_right(CUM,target)-1))
    f=(target-CUM[j])/(CUM[j+1]-CUM[j])
    a,b=TRACK[j],TRACK[j+1]
    return (a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1]),math.atan2(b[1]-a[1],b[0]-a[0]))

def train_sprite(engine):
    s=Image.new("RGBA",(110,66))
    d=ImageDraw.Draw(s)
    if engine:
        d.rounded_rectangle((18,14,95,52),9,fill="#16202D",outline="#D8E8F2",width=2)
        d.rounded_rectangle((44,19,90,47),8,fill="#D95648")
        d.rounded_rectangle((22,17,46,49),6,fill="#3C6678")
        d.rectangle((26,23,38,42),fill="#7BD3E8")
        d.ellipse((67,24,80,41),fill="#612B31",outline="#FFC5AA",width=1)
        d.polygon([(94,18),(107,32),(94,48)],fill="#F37C59")
        d.ellipse((95,28,103,36),fill=AMBER)
    else:
        d.rounded_rectangle((14,16,96,50),7,fill="#325B72",outline="#B9D8EB",width=2)
        d.rounded_rectangle((20,21,90,45),5,fill="#183C50")
        for k in range(3):
            d.rounded_rectangle((28+k*19,25,40+k*19,40),3,fill="#4D8C9A")
        d.ellipse((79,28,86,35),fill=TEAL)
    for x in [30,76]:
        d.rounded_rectangle((x,10,x+11,17),3,fill="#0C111B")
        d.rounded_rectangle((x,49,x+11,56),3,fill="#0C111B")
    return s.resize((87,52),Image.Resampling.LANCZOS)
ENGINE,COACH = train_sprite(True),train_sprite(False)

def paste_vehicle(im,s,sprite):
    x,y,heading=point(s)
    turned=sprite.rotate(-math.degrees(heading),resample=Image.Resampling.BICUBIC,expand=True)
    im.paste(turned,(round(x-turned.width/2),round(y-turned.height/2)),turned)

def track_image():
    im=Image.new("RGB",(W,H),BG)
    d=ImageDraw.Draw(im)
    card(d,(32,138,738,581),INNER)
    for x in range(52,725,28):
        line(d,[(x,183),(x,547)],"#16273A",1)
    for y in range(183,548,28):
        line(d,[(51,y),(720,y)],"#16273A",1)
    text(d,(51,154),"TRACK VIEW",15,BLUE,"bold")
    for s in range(0,240,3):
        x,y,h=point(s)
        a,b=math.sin(h)*16,-math.cos(h)*16
        line(d,[(x-a,y-b),(x+a,y+b)],"#536072",4)
    for offset in [-8,8]:
        xy=[]
        for s in range(N+1):
            x,y,h=point(LOOP*s/N)
            xy.append((x+math.sin(h)*offset,y-math.cos(h)*offset))
        line(d,xy,"#A1B4C3",3)
    text(d,(52,553),"ONE ENGINE  /  ONE COACH  /  OVAL TRACK",13,MUTED,"bold")
    return im
TRACK_BG=track_image()

HERO=Image.open(ROOT/"hardware/kavach_model_railway_order/layout-concept.png").convert("RGB")
def photo_panel_assets(rect):
    x,y,r,b=rect
    cropped=ImageOps.fit(HERO,(r-x,b-y),method=Image.Resampling.LANCZOS,centering=(.50,.55))
    mask=Image.new("L",cropped.size)
    ImageDraw.Draw(mask).rounded_rectangle((0,0,cropped.width-1,cropped.height-1),17,fill=255)
    return cropped,mask

PHOTO,PHOTO_MASK=photo_panel_assets((555,140,1248,578))

def opening(im,d,i,t):
    im.paste(PHOTO,(555,140),PHOTO_MASK)
    pill(d,574,152,"ILLUSTRATED BUILD CONCEPT",TEXT,"#203445")
    if i==0:
        text(d,(35,166),"AutoNex",24,TEAL,"bold")
        paragraph(d,35,214,"Railway monitoring aur timely decisions",495,38,TEXT,"bold",8)
        paragraph(d,35,330,"Speed, obstacles aur trackside sensors ki readings ek dashboard par.",480,24,MUTED,gap=7)
        card(d,(35,431,523,560),CARD)
        text(d,(55,453),"Is demo mein",17,TEAL,"bold")
        paragraph(d,55,487,"Ek train. Live-style readings. Speed commands aur automatic stop.",450,22,TEXT,gap=6)
    else:
        rows=[
            ("TRAIN + COACH","ESP32 controller · DRV8833 · 4×AA"),
            ("WHEEL + NOSE","TCRT5000 wheel pickup · VL53L0X ToF"),
            ("TRACKSIDE","MAIN ESP32 · ultrasonic · IR · MPU · mic"),
            ("VIDEO + ALERT","ESP32-CAM · LED · relay · buzzer"),
        ]
        for j,(title,body) in enumerate(rows):
            yy=143+j*109
            card(d,(35,yy,527,yy+94))
            text(d,(55,yy+15),title,17,TEAL,"bold")
            paragraph(d,55,yy+46,body,443,19,TEXT,gap=5)

def architecture(im,d,t):
    rows=[
      ([(37,164,292,265),(340,164,572,265),(628,164,872,265),(925,164,1246,265)],
       [("Train sensors","Wheel pulses + front ToF"),("Onboard ESP32","Samples + local STOP logic"),("Wi-Fi bridge","Speed, range, state, sample age"),("Website dashboard","Actual speed, target and reason")]),
      ([(37,304,292,405),(340,304,572,405),(628,304,872,405),(925,304,1246,405)],
       [("Trackside sensors","HC-SR04, IR, MPU, mic"),("MAIN ESP32","Samples + bench alarm"),("Wi-Fi telemetry","Range, motion, sound"),("Same dashboard","Trackside reading cards")]),
      ([(37,444,292,545),(340,444,572,545),(628,444,872,545),(925,444,1246,545)],
       [("ESP32-CAM","Independent video stream"),("Video panel","Browser shows the camera"),("Command bridge","Command ID + ACK"),("Operator controls","ARM / Speed + / Speed − / STOP")])
    ]
    for idx,(boxes,labels) in enumerate(rows):
        accent=[TEAL,BLUE,AMBER][idx]
        for box,(title,detail) in zip(boxes,labels):
            node(d,box,title,detail,accent)
        pairs=[(0,1),(1,2),(2,3)] if idx<2 else [(0,1),(3,2)]
        for a,b in pairs:
            box1,box2=boxes[a],boxes[b]
            x1=box1[2]+5 if a<b else box1[0]-5
            x2=box2[0]-6 if a<b else box2[2]+6
            yy=(box1[1]+box1[3])/2
            arrow(d,x1,yy,x2,yy,accent)
            f=(t*.73+a*.23+idx*.12)%1
            xx=x1+(x2-x1)*f
            d.ellipse((xx-3,yy-3,xx+3,yy+3),fill=TEXT)
    pill(d,45,557,"CONTROL LOOP LOCAL ON THE TRAIN",AMBER,"#34404C")
    text(d,(928,562),"Video, telemetry aur commands",15,MUTED)

@dataclass
class State:
    position: float = 156
    speed: float = 0
    target: float = 0
    setpoint: float = 0
    obstacle: float | None = None
    reason: str = "DISARMED"
    lost: bool = False
    armed: bool = False
    pulse_total: int = 0
    rolling: float = 0
    previous_edge: float | None = None
    last_edge: float | None = None
    measured: float = 0
    elapsed: float = 0
    ack: str = "Waiting for ARM"
    action: str = "ARM"
    front: float | None = None

def tick(s,stage,t,dt,prev):
    def cross(x):
        return prev<x<=t
    if stage==3:
        if cross(1.0):
            s.armed=True;s.reason="RUNNING";s.target=10;s.ack="ARM ACK";s.action="ARM"
        if cross(4.0):
            s.target=22;s.ack="Speed + ACK";s.action="Speed +"
    elif stage==4 and cross(2.0):
        s.target=12;s.ack="Speed − ACK";s.action="Speed −"
    elif stage==5 and cross(1.5):
        s.obstacle=(s.position+60)%LOOP
        s.action="LOCAL AUTO"
    elif stage==7:
        if cross(.85):
            s.obstacle=None
        if cross(3.0):
            s.armed=True;s.reason="RUNNING";s.target=14;s.ack="RE-ARM ACK";s.action="ARM"
        if cross(8.6):
            s.target=0;s.armed=False;s.reason="MANUAL STOP";s.ack="STOP ACK";s.action="STOP"
    elif stage==8:
        if cross(1.0):
            s.armed=True;s.target=14;s.reason="RUNNING";s.ack="ARM ACK";s.action="ARM"
        if cross(4.4):
            s.lost=True;s.ack="No heartbeat";s.action="LINK LOSS"
        if cross(5.35):
            s.target=0;s.armed=False;s.reason="LINK LOSS STOP"
        if cross(11.8):
            s.lost=False;s.ack="Stop state received";s.action="RE-ARM REQUIRED"

    distance=(s.obstacle-s.position)%LOOP if s.obstacle is not None else None
    s.front=distance if distance is not None and distance<50 else None
    if s.armed and s.front is not None:
        if s.front<=17:
            s.target=0;s.armed=False;s.reason="OBSTACLE STOP";s.ack="Local STOP report";s.action="LOCAL AUTO"
        elif s.front<=36:
            s.reason="SLOWDOWN";s.ack="Local speed cap"
    s.setpoint = min(s.target,7) if s.reason=="SLOWDOWN" else s.target
    accel = 9 if s.setpoint>s.speed else 28 if s.setpoint==0 else 11
    change = max(-accel*dt,min(accel*dt,s.setpoint-s.speed))
    s.speed=max(0,s.speed+change)
    advance=s.speed*dt
    s.position=(s.position+advance)%LOOP
    s.elapsed+=dt
    old_rolling=s.rolling
    s.rolling+=advance
    new_count=int(s.rolling/3)
    if new_count>s.pulse_total:
        crossing=(3*new_count-old_rolling)/advance
        s.previous_edge=s.last_edge
        s.last_edge=s.elapsed-dt+crossing*dt
        if s.previous_edge is not None and 0<s.last_edge-s.previous_edge<.8:
            s.measured=3/(s.last_edge-s.previous_edge)
        s.pulse_total=new_count
    if s.last_edge is None or s.elapsed-s.last_edge>.55:
        s.measured=0

def little_gauge(d,x,y,w,label,val,accent):
    card(d,(x,y,x+w,y+73),INNER)
    text(d,(x+12,y+11),label,13,MUTED,"bold")
    text(d,(x+12,y+35),val,24,accent,"bold")
def deck_button(d,x,y,label,w,selected=False,stop=False):
    accent=RED if stop else TEAL
    card(d,(x,y,x+w,y+37),"#462B39" if selected and stop else "#25454A" if selected else INNER,
         accent if selected else EDGE,9)
    text(d,(x+w/2,y+18),label,14,accent if selected else TEXT,"bold","mm")

def run_frame(im,d,stage,t,s):
    age="--" if s.lost else f"{int(120+(t*1000)%210)} ms"
    reason=s.reason
    highlight = RED if "STOP" in reason else AMBER if reason=="SLOWDOWN" else GREEN if s.armed else BLUE
    pill(d,535,149,"SAMPLE DATA",BLUE,"#1A354C")
    if s.obstacle is not None:
        x,y,h=point(s.obstacle)
        card(d,(x-14,y-15,x+14,y+15),"#F5B451","#FFD690",4)
        for off in [-8,0,8]:
            line(d,[(x+off-3,y+8),(x+off+3,y-8)],"#7E442D",2)
        xx=min(673,max(53,x-47))
        yy=y-43 if y>210 else y+26
        pill(d,xx,yy,"OBSTACLE",AMBER,"#573B30",12)
    if s.front is not None and s.front>0 and not s.lost:
        pt1=point(s.position+8);pt2=point(s.position+min(23,s.front))
        line(d,[(pt1[0],pt1[1]),(pt2[0],pt2[1])],AMBER,3)
    a,b=point(s.position-9),point(s.position-19)
    line(d,[(a[0],a[1]),(b[0],b[1])],"#D5E5E7",3)
    paste_vehicle(im,s.position-16,COACH)
    paste_vehicle(im,s.position,ENGINE)

    if stage==6:
        card(d,(232,277,537,433),CARD)
        text(d,(253,293),"TRACKSIDE STATION",16,BLUE,"bold")
        text(d,(253,322),"MAIN ESP32",23,TEXT,"bold")
        near=2.0<=t<11.0
        card(d,(257,359,282,380),"#366178",BLUE,3)
        d.ellipse((261,363,269,373),fill=TEXT)
        d.ellipse((270,363,278,373),fill=TEXT)
        card_x=301 if near else 342
        arrow(d,288,370,card_x-4,370,AMBER if near else BLUE)
        card(d,(card_x,353,card_x+15,385),AMBER,"#EDBE74",3)
        pill(d,377,357,"ALARM ON" if near else "ALARM OFF",RED if near else TEAL,"#3B2634" if near else "#19403D",12)
        text(d,(253,398),"TEST TAP → MIC" if 5.4<t<9.8 else "Ultrasonic → demo card",14,MUTED)
    else:
        feed=im.crop((92,193,676,518)).resize((250,139),Image.Resampling.BILINEAR)
        card(d,(245,255,525,443),CARD)
        text(d,(260,269),"CAMERA FEED  ·  SIMULATED",13,BLUE,"bold")
        im.paste(feed,(260,291))
        for x,y,dx,dy in [(265,296,1,1),(503,296,-1,1),(265,424,1,-1),(503,424,-1,-1)]:
            line(d,[(x+dx*8,y),(x,y),(x,y+dy*8)],TEAL,1)

    card(d,(758,138,1248,581))
    text(d,(778,153),"KAVACH  /  LIVE DASHBOARD",15,BLUE,"bold")
    pill(d,1093,149,"STALE" if s.lost else "CONNECTED",RED if s.lost else TEAL,"#3B2634" if s.lost else "#19403D",12)
    actual="—" if s.lost else f"{s.measured:04.1f}"
    pwm="—" if s.lost else f"{min(85,round(s.setpoint*2.6))}%"
    little_gauge(d,777,187,145,"ACTUAL  cm/s",actual,TEAL)
    little_gauge(d,929,187,145,"TARGET  cm/s","—" if s.lost else f"{s.target:.0f}",BLUE)
    little_gauge(d,1081,187,148,"PWM DUTY",pwm,AMBER)
    card(d,(777,270,1229,332),INNER)
    text(d,(791,281),"FRONT ToF",13,MUTED,"bold")
    distance="STALE" if s.lost else "Out of range" if s.front is None else f"{s.front:.1f} cm"
    text(d,(791,304),distance,18,AMBER if s.front is not None else TEXT,"bold")
    text(d,(1215,281),"CONTROL STATE",13,MUTED,"bold","rt")
    status_text="LINK LOST" if s.lost else reason
    text(d,(1215,304),status_text,18,RED if s.lost else highlight,"bold","rt")
    for x,label,w in [(777,"ARM",95),(879,"Speed +",108),(994,"Speed −",108),(1109,"STOP",120)]:
        deck_button(d,x,342,label,w,s.action==label,label=="STOP")
    if stage==6:
        near=2.0<=t<11.0
        hc=14.2 if near else 39.4
        ir="LOW" if near else "HIGH"
        mpu=f"{.05+.01*math.sin(t*1.9):.2f} g  /  {1.4+0.7*math.sin(t*2.9):.1f} °/s"
        sound=498+round(26*math.sin(t*4)) if 5.4<t<9.8 else 74+round(8*math.sin(t*3))
        detail=[
            ("HC-SR04",f"{hc:.1f} cm"),
            ("IR DO",ir),
            ("MPU  AX / GZ",mpu),
            ("MIC  AO P2P",f"{sound} ADC counts"),
            ("LED / RELAY / BUZZER","ON command" if near else "OFF command"),
        ]
    else:
        detail=[
            ("WHEEL ENCODER","STALE" if s.lost else f"{s.measured/3:.1f} pulses/s  ·  2 pulses/rev"),
            ("SAMPLE AGE",age),
            ("COMMAND ACK",s.ack),
            ("CAMERA","Independent ESP32-CAM stream"),
        ]
    for j,(key,value) in enumerate(detail):
        yy=395+j*26
        line(d,[(782,yy-4),(1223,yy-4)],EDGE,1)
        text(d,(788,yy+4),key,13,MUTED,"bold")
        text(d,(1221,yy+3),value,15,RED if value=="STALE" else TEXT,"regular","rt")
    foot={
        3:"Example wheel circumference 6 cm. Speed units are tabletop cm/s.",
        4:"Target command first. Wheel feedback shows the real response.",
        5:"Demo thresholds: slow at 36 cm, latch STOP at 17 cm.",
        6:"Fixed bench alert ≤ 20 cm. Front ToF controls the train separately.",
        7:"Obstacle clear does not release the STOP latch. Re-arm is explicit.",
        8:"Heartbeat timeout is local. Stale telemetry clears the old speed.",
    }[stage]
    paragraph(d,782,547,foot,441,13,MUTED,gap=3)

def ending(im,d,t):
    for j,(title,body,accent) in enumerate([
      ("01  DETECT","Wheel pulses and distance sensors provide readings.",TEAL),
      ("02  DECIDE","Train firmware checks thresholds and link health.",BLUE),
      ("03  ACT","Motor driver changes speed or stops the train.",AMBER),
      ("04  VERIFY","Dashboard shows measured speed and command result.",GREEN)]):
        x=34+j*307
        node(d,(x,158,x+290,274),title,body,accent)
    card(d,(35,312,1247,575))
    text(d,(57,337),"TABLETOP HARDWARE",16,TEAL,"bold")
    paragraph(d,57,375,"Ek train se measured speed, obstacle response aur remote control ka flow test karna.",504,24,TEXT,gap=7)
    line(d,[(627,340),(627,544)],EDGE,1)
    text(d,(650,337),"BROADER AUTONEX DASHBOARD",16,BLUE,"bold")
    paragraph(d,650,375,"Traffic conflicts, cascading delays aur ETA forecasts ko controller ke liye ek jagah explore karna.",550,24,TEXT,gap=7)
    paragraph(d,57,508,"Tabletop simulation  •  Illustrative values  •  Physical validation pending",1160,17,AMBER,"bold")

def draw_frame(stage,t,scene_time,s,total):
    im=TRACK_BG.copy() if 3<=stage<=8 else Image.new("RGB",(W,H),BG)
    d=ImageDraw.Draw(im)
    label,title,_=SCENES[stage]
    pill(d,34,22,f"{stage+1:02d}  /  {label}",TEAL)
    pill(d,1034,22,"TABLETOP SIMULATION",AMBER,"#3A3131")
    text(d,(34,68),title,37,TEXT,"bold")
    text(d,(1246,85),"PROJECT KAVACH",15,MUTED,"bold","rt")
    if stage<=1:
        opening(im,d,stage,t)
    elif stage==2:
        architecture(im,d,t)
    elif stage<=8:
        run_frame(im,d,stage,t,s)
    else:
        ending(im,d,t)
    line(d,[(35,604),(1246,604)],EDGE,3)
    progress=(scene_time.start+t)/total
    line(d,[(35,604),(35+1211*progress,604)],TEAL,3)
    card(d,(34,621,1247,703),"#101D2D")
    text(d,(50,642),"HINGLISH",13,TEAL,"bold")
    text(d,(50,662),"CAPTIONS",13,TEAL,"bold")
    active=next((subtitle for a,b,subtitle in scene_time.subtitles if a-.3<=t<=b),None)
    if active is None:
        active=min(scene_time.subtitles,key=lambda row:abs(row[0]-t))[2]
    lines=wrap(d,active,1060,21)
    yy=644 if len(lines)==1 else 633
    for value in lines:
        text(d,(163,yy),value,21,TEXT)
        yy+=27
    return im

def main():
    times,total=narration()
    print("Scene timeline",[(i+1,round(x.start,2),round(x.duration,2)) for i,x in enumerate(times)],flush=True)
    starts=[x.start for x in times]
    preview_frames={0:2,1:2,2:4,3:7,4:8,5:7,6:6,7:9,8:7,9:3}
    preview_done=set()
    proc=subprocess.Popen(["ffmpeg","-y","-v","error","-f","rawvideo","-pix_fmt","rgb24",
                           "-s",f"{W}x{H}","-r",str(FPS),"-i","pipe:0",
                           "-i",str(WORK/"narration.wav"),"-map","0:v","-map","1:a",
                           "-c:v","libx264","-preset","veryfast","-crf","19","-pix_fmt","yuv420p",
                           "-c:a","aac","-b:a","128k","-movflags","+faststart","-shortest",
                           str(OUT)],stdin=subprocess.PIPE)
    s=State()
    previous_stage=-1
    previous_t=-1.
    checks={}
    try:
        for frame in range(math.ceil(total*FPS)):
            now=frame/FPS
            stage=max(0,bisect.bisect_right(starts,now)-1)
            local=now-times[stage].start
            if previous_stage!=stage:
                if previous_stage>=0:
                    checks[previous_stage]=(s.reason,round(s.speed,2),None if s.front is None else round(s.front,2))
                print(f"Rendering {stage+1}/{len(SCENES)} {SCENES[stage][0]}",flush=True)
                previous_t=-1.
            if 3<=stage<=8:
                tick(s,stage,local,1/FPS,previous_t)
            im=draw_frame(stage,local,times[stage],s,total)
            if stage not in preview_done and local>=preview_frames[stage]:
                im.save(WORK/f"preview-{stage+1:02d}.png")
                preview_done.add(stage)
            proc.stdin.write(im.tobytes())
            previous_stage,previous_t=stage,local
    finally:
        proc.stdin.close()
        code=proc.wait()
    if code:
        raise RuntimeError(f"ffmpeg failed ({code})")
    assert checks[3][1]>=20 and 11.5<=checks[4][1]<=12.5
    assert checks[5][0]=="OBSTACLE STOP" and checks[5][1]==0 and checks[5][2]>0
    assert checks[7][0]=="MANUAL STOP" and checks[7][1]==0
    assert checks[8][0]=="LINK LOSS STOP" and checks[8][1]==0
    print("Verified scenario states",checks,flush=True)
    print(OUT,flush=True)

if __name__=="__main__":
    main()

