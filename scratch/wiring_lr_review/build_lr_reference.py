from pathlib import Path
from collections import defaultdict
import json
import math
import re
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'outputs' / 'wiring-lr'
OUT.mkdir(parents=True, exist_ok=True)

# H1 is nearest the central trench on BOTH halves. Row numbers are the
# actual printed numbers, not a count from the physical end of the plastic.
row_nets = {
    'L60': '3v3', 'L55': 'gnd', 'L50': '5v', 'L45': 'gnd',
    'L35': 'relay_collector', 'L34': 'relay_base', 'L33': 'gnd',
    'L30': 'relay_gpio', 'R5': 'echo_raw', 'R10': 'echo_tap',
    'R15': 'echo_mid', 'R20': 'gnd', 'R23': 'led_gpio',
    'R26': 'led_anode', 'R27': 'gnd',
}

stages = [
    ('Power aur common ground', [
        ('wire', 'MAIN 3V3', 'L60-H1'),
        ('wire', 'MAIN GND (VIN ke paas)', 'L55-H1'),
        ('wire', 'MAIN VIN (USB-fed 5V)', 'L50-H1'),
        ('wire', 'L55-H5', 'L45-H1'),
        ('wire', 'L45-H5', 'R20-H2'),
        ('wire', 'R20-H4', 'R27-H1'),
    ]),
    ('LED', [
        ('RES-D 220 ohm', 'R23-H1', 'R26-H1'),
        ('wire', 'MAIN D25', 'R23-H2'),
        ('LED', 'R26-H2 (+ / anode)', 'R27-H2 (- / cathode)'),
    ]),
    ('MPU motion sensor', [
        ('wire', 'MPU VCC', 'L60-H2'),
        ('wire', 'MPU GND', 'L55-H2'),
        ('wire', 'MPU SDA', 'MAIN D21'),
        ('wire', 'MPU SCL', 'MAIN D22'),
    ]),
    ('HC-SR04 aur Echo divider', [
        ('RES-A 2.2k ohm', 'R5-H1', 'R10-H1'),
        ('RES-B 2.2k ohm', 'R10-H2', 'R15-H1'),
        ('RES-C 1k ohm', 'R15-H2', 'R20-H1'),
        ('wire', 'HC VCC', 'L50-H2'),
        ('wire', 'HC GND', 'R20-H3'),
        ('wire', 'HC Trig', 'MAIN D27'),
        ('wire', 'HC Echo', 'R5-H2'),
        ('wire', 'MAIN D26', 'R10-H3'),
    ]),
    ('Original 3-pin IR obstacle sensor', [
        ('wire', 'IR VCC', 'L60-H3'),
        ('wire', 'IR GND', 'L55-H3'),
        ('wire', 'IR OUT / DO', 'MAIN D32'),
    ]),
    ('Sound microphone module', [
        ('wire', 'SOUND VCC / +', 'L60-H4'),
        ('wire', 'SOUND GND / G', 'L55-H4'),
        ('wire', 'SOUND AO / A0', 'MAIN D34'),
        ('wire', 'SOUND DO / D0', 'MAIN D14'),
    ]),
    ('BC547 driver, relay aur buzzer', [
        ('BC547 Collector C', 'L35-H1', ''),
        ('BC547 Base B', 'L34-H1', ''),
        ('BC547 Emitter E', 'L33-H1', ''),
        ('RES-E 1k ohm', 'L34-H2', 'L30-H1'),
        ('RES-F 10k ohm', 'L34-H3', 'R27-H4'),
        ('wire', 'MAIN D33', 'L30-H2'),
        ('wire', 'L33-H2', 'R27-H3'),
        ('wire', 'RELAY IN', 'L35-H2'),
        ('wire', 'RELAY VCC', 'L50-H3'),
        ('wire', 'RELAY GND', 'L45-H2'),
        ('wire', 'RELAY COM screw terminal', 'L50-H4'),
        ('wire', 'RELAY NO screw terminal', 'BUZZER +'),
        ('wire', 'BUZZER -', 'L45-H3'),
    ]),
    ('ESP32-CAM: aakhir mein, normal run', [
        ('wire', 'CAM 5V', 'L50-H5'),
        ('wire', 'CAM GND', 'MAIN GND (3V3 ke paas)'),
    ]),
]

notes = [
    'Pehle sirf yeh backbone lagao; module supply aur signal wires abhi alag. '
    'L60 = 3V3, L50 = 5V. L55, L45, R20 aur R27 common GND hain. '
    'MAIN ka doosra GND pin camera stage mein direct camera ground ke liye use hoga. '
    'USB lagakar board/COM check karo, phir USB nikaalo.',
    'Resistor ki direction koi bhi ho sakti hai. LED ka lamba pair aam taur '
    'par + hai; flat body edge wala pair - hai. Cut legs par sirf length se '
    'guess mat karo. LED ke dono pair alag numbered rows mein hain. '
    'Existing combined code mein startup par LED 3 baar blink hoti hai.',
    'MPU ko 3V3 hi do. XDA/XCL/ADO/INT jaise baaki pins pehle ki tarah '
    'khaali. PCB label MPU6050 tha; pehle identity test ke hisaab se code '
    'MPU6500 use karta hai. Power-on calibration mein module flat/still rakho.',
    'Echo seedha D26 par kabhi nahi. Flow: Echo -> 2.2k -> D26 tap -> '
    '2.2k -> 1k -> GND. Nominal 5V Echo par tap ~2.96V hai. '
    'R20 ground jumper stage 1 mein laga hona chahiye. '
    '10cm par LED ON aur 40cm par OFF check karo, agar existing combined '
    'firmware chal raha hai. No echo = unknown distance.',
    'Purana 3-pin obstacle IR use karo; replacement 4-pin module alag rakho. '
    'Printed VCC/GND/OUT padho; pin order guess mat karo. 3V3 supply hi use '
    'karo. White card paas/laane-hataane par HIGH/LOW compare karo. Threshold '
    'pot gently set karo. IR OUT32 raw input hai; health/distance proof nahi.',
    'Sirf 4-pin microphone module: AO analog, DO digital. Printed labels '
    'match karo. Buzzer band rakhkar quiet/clap readings compare karo. '
    'Sound GND ab L55-H4 hai; is naye layout mein kisi aur GND point '
    'par move karne ki zaroorat nahi.',
    'C/B/E actual BC547 marking aur manufacturer pinout se pehle identify '
    'karo. Teen legs ko L35/L34/L33 ke H1 mein, alag rows mein bithao; '
    'ek hi row ke 3 holes mein mat lagao. RES-F 10k centre trench ke upar '
    'L34-H3 se R27-H4 tak hai: L34 aur R27 photo orientation mein ek '
    'hi physical line par hain. Uske bare leads doosre nets ko touch '
    'na karein. RES-E 1k GPIO-to-base series resistor hai; RES-F 10k base-to-GND '
    'pulldown hai. Relay MODULE use hota hai. IN seedha D33 par nahi. '
    'Relay NC khaali. COM/NO/NC printing padho. 10cm/40cm par actual '
    'relay click aur buzzer ON/OFF check karo.',
    'CAM IO0, U0R aur U0T khaali. MAIN EN/RX0/TX0 par temporary jumpers '
    'nahi. Camera normal-run mein Wi-Fi se MAIN se baat karta hai. '
    'CAM GND seedha MAIN ke 3V3-ke-paas printed GND par female-to-female '
    'wire se jodo; purani CAM GND -> L45-H4 wire poori hataao. L45-H4 khaali '
    'rahega. MAIN GND (VIN ke paas) -> L55-H1 backbone wahi rahega. '
    'MAIN VIN -> L50-H1 aur CAM 5V -> L50-H5 ke fresh short jumpers rakho. '
    '12 November ko direct camera ground ke baad user ne live video confirm '
    'ki, aur USB capture mein MAIN/camera connection continuous mila. '
    'Flash off rakho. '
    'Camera add karne par COM gaayab/reset ho toh USB nikaalo, camera '
    'ke dono power wires alag karo aur pichhla working stage retest '
    'karo. Fault ke saath retry ya USB VIN par second positive supply '
    'mat jodo.',
]

pattern = re.compile(r'\b([LR])(\d+)-H([1-5])\b')
occupancy = {}
wire_links = []
resistors = []
for _, entries in stages:
    for kind, a, b in entries:
        for endpoint in (a, b):
            for match in pattern.finditer(endpoint):
                side, number, hole = match.groups()
                p = f'{side}{number}-H{hole}'
                assert p not in occupancy, f'Hole used twice: {p}'
                assert 1 <= int(number) <= 60
                occupancy[p] = {'kind': kind, 'a': a, 'b': b}
        if kind == 'wire':
            wire_links.append((a, b))
        elif kind.startswith('R'):
            resistors.append((kind, a, b))

# Check the actual connectivity: holes on the same half/printed row are
# common, jumper wires are conductors, resistors and semiconductor devices
# are NOT shorts. This catches swapped power jumpers and bypassed dividers.
parent = {}
def find(x):
    parent.setdefault(x, x)
    if parent[x] != x:
        parent[x] = find(parent[x])
    return parent[x]
def union(a, b):
    parent[find(a)] = find(b)
def endpoint(e):
    m = pattern.search(e)
    return m.group(0) if m else e
for p in occupancy:
    row = p.split('-')[0]
    union(p, row)
for a, b in wire_links:
    union(endpoint(a), endpoint(b))

# Separate physical GND header pins are joined internally on the MAIN board.
union('MAIN GND (VIN ke paas)', 'MAIN GND (3V3 ke paas)')

assert len({find('L60'), find('L50'), find('L55')}) == 3
assert all(find(x) == find('L55') for x in ('L45','R20','R27','L33'))
for a, b in [('MPU VCC','L60'),('IR VCC','L60'),('SOUND VCC / +','L60'),
             ('HC VCC','L50'),('RELAY VCC','L50'),('CAM 5V','L50')]:
    assert find(a) == find(b), (a,b)
for a in ('MPU GND','IR GND','SOUND GND / G','HC GND','RELAY GND',
          'BUZZER -','CAM GND'):
    assert find(a) == find('L55'), a
assert find('HC Echo') == find('R5')
assert find('MAIN D26') == find('R10')
assert find('HC Echo') != find('MAIN D26')
assert len({find(x) for x in ('R5','R10','R15','R20')}) == 4
assert find('MAIN D25') == find('R23') != find('R26')
assert find('MAIN D33') == find('L30') != find('L34')
assert find('RELAY IN') == find('L35') != find('L34')
assert len(resistors) == 6
assert math.isclose(5 * 3200 / 5400, 2.962962962962963)
sketch = (ROOT/'hardware/kavach_all_sensors_usb/kavach_all_sensors_usb.ino').read_text(encoding='utf-8')
expected = {'TRIG_PIN':27,'ECHO_PIN':26,'LED_PIN':25,
            'RELAY_DRIVER_PIN':33,'IR_PIN':32,
            'SOUND_AO_PIN':34,'SOUND_DO_PIN':14}
for name, pin in expected.items():
    assert re.search(rf'const uint8_t {name} = {pin};', sketch)

lines = [
    '# PROJECT-KAVACH: L/R photo layout, 11 November 2026', '',
    'Yeh khaali breadboard ke liye naya placement hai. Is guide mein sirf '
    'L/R labels use hote hain. Existing sensor GPIOs/code ka pin map same hai. '
    'Purane breadboard-hole assignments ko is guide ke saath mix mat karo.', '',
    '## Pehchaan', '',
    '- Board bilkul photo ki tarah: handwritten L/R upar.',
    '- L half ke printed numbers upar 60 se neeche 1 tak ghatte hain.',
    '- R half ke printed numbers upar 1 se neeche 60 tak badhte hain.',
    '- H1 = centre trench ke sabse paas ka hole, H5 = sabse bahar, dono halves par.',
    '- L60-H2 = LEFT half, printed row 60, centre trench se doosra hole.',
    '- Physical first hole se numbering start mat karo. Printed number wali '
    'line se count karo; unnumbered end holes aur outer 2-column rails use nahi hote.',
    '- Ek half ki ek numbered row ke 5 holes common hain. Centre trench ke '
    'paar koi automatic connection nahi. L60/R1 aur L34/R27 same physical '
    'level par hain, lekin electrically alag hain.',
    '- MAIN ESP32 ko board ke bahar upar rakho; niche ke terminal holes '
    'components/jumpers ke liye hain.', '',
    '## Power aur stage rule', '',
    'Har wiring change se pehle USB/battery disconnect. Ek hole mein ek '
    'wire/leg. Abhi USB hi power source; loose battery/charger/boost ko mat '
    'jodo. Har stage ka complete module supply+signals jodo, check karo, '
    'phir power hataakar next stage. Unpowered module ki signal wires '
    'powered MAIN par attached chhodkar test mat karo.', '',
    'Pichhle external-wire fault ke chalte COM gaayab/reset hone par '
    'power off karke sirf latest stage hataao aur pichhla working stage '
    'retest karo. Yeh placement/code verification hai; physical continuity, '
    'parts ki identity aur powered operation abhi user bench checks hain.', '',
    '## Chhe resistors', '',
    '| ID | Value | End 1 | End 2 |', '|---|---|---|---|',
]
for kind,a,b in sorted(resistors):
    ident, value = kind.split(' ',1)
    lines.append(f'| {ident} | {value} | {a} | {b} |')
lines += ['', '4-band colour reference: 220 ohm = red-red-brown; '
          '1k = brown-black-red; 2.2k = red-red-red; '
          '10k = brown-black-orange. Aakhri gold band tolerance hoti hai. '
          '5-band/unclear resistor ko is 4-band rule se guess mat karo. '
          'Resistors non-polar hain.', '']
for n, ((title, entries), note) in enumerate(zip(stages, notes), 1):
    lines += [f'## Stage {n}. {title}', '', '| Cheez | Pehla end | Doosra end |',
              '|---|---|---|']
    for kind,a,b in entries:
        lines.append(f'| {kind} | {a} | {b or "—"} |')
    lines += ['', note, '']
lines += ['## Har occupied hole ka reference', '',
          '| Row | H1 | H2 | H3 | H4 | H5 |',
          '|---|---|---|---|---|---|']
short = {
    'MAIN GND (VIN ke paas)':'MAIN GND',
    'MAIN VIN (USB-fed 5V)':'MAIN VIN',
    'RELAY COM screw terminal':'Relay COM',
    'RELAY NO screw terminal':'Relay NO',
}
for row in row_nets:
    cells = []
    for h in range(1,6):
        p = f'{row}-H{h}'
        if p not in occupancy:
            cells.append('Khaali')
            continue
        item = occupancy[p]
        k,a,b = item['kind'],item['a'],item['b']
        if k == 'wire':
            v = b if endpoint(a) == p else a
            cells.append(short.get(v,v))
        elif k.startswith('R'):
            other = b if endpoint(a) == p else a
            cells.append(f'{k.split()[0]} -> {other}')
        elif k == 'LED':
            cells.append('LED +' if endpoint(a) == p else 'LED -')
        else:
            cells.append(k)
    lines.append('| ' + ' | '.join([row]+cells) + ' |')
lines += ['', '## Sources aur limits', '',
    '- User supplied empty-board L/R photos in this chat.',
    '- Existing kavach_live_dashboard.ino, hardware READMEs, and prior '
    'tested branch topology; breadboard placement redesigned here.',
    '- BC547 reference: https://www.onsemi.com/pdf/datasheet/bc546-d.pdf '
    '(match actual manufacturer/package before assigning C/B/E).',
    '- ESP32 power guidance: '
    'https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32/esp32-devkitc/user_guide.html',
    '- Generated map checked for duplicate holes, power-net isolation, '
    'common-ground connectivity, divider topology, and sketch GPIO assignments. '
    'Camera live video was user-confirmed after the direct-ground update; '
    'MAIN continuity was recorded in outputs/camera-fix/direct_ground_combined_06.txt. '
    'This reference does not measure physical contact resistance or voltage.', '']
(OUT/'KAVACH_LR_WIRING_HINGLISH.md').write_text('\n'.join(lines),encoding='utf-8')
(OUT/'connections.json').write_text(json.dumps({'row_nets':row_nets,
    'stages':stages,'occupancy':occupancy},indent=2),encoding='utf-8')

# A deterministic placement drawing, not an altered photograph and not an
# illustration of verified physical assembly. Only the numbered section is
# drawn, so the extra unnumbered end holes cannot shift the coordinates.
W,H=1320,1580
im=Image.new('RGB',(W,H),'#ffffff')
d=ImageDraw.Draw(im)
fontroot=Path('C:/Windows/Fonts')
def font(size,bold=False):
    return ImageFont.truetype(str(fontroot/('segoeuib.ttf' if bold else 'segoeui.ttf')),size)
ink='#15283b'; muted='#526475'; ground='#66737d'; teal='#047c7a'; orange='#bb5808'; purple='#8044b6'
def label(x,y,s,size=22,color=ink,bold=False):
    d.text((x,y),s,font=font(size,bold),fill=color)
label(48,28,'KAVACH  |  YOUR L / R BREADBOARD PLAN',38,bold=True)
label(48,82,'Same orientation as your photos. Printed row numbers; H1 nearest the centre gap.',24)
label(48,122,'Placement drawing only. Connect jumper wires using the numbered guide.',21,color=muted)
leftx={h:604-(h-1)*26 for h in range(1,6)}
rightx={h:696+(h-1)*26 for h in range(1,6)}
top=245; pitch=18
def point(s):
    m=pattern.search(s); side,num,hole=m.groups(); num=int(num); hole=int(hole)
    idx=60-num if side=='L' else num-1
    return ((leftx if side=='L' else rightx)[hole], top+idx*pitch)
def row_y(row):
    return point(f'{row}-H1')[1]
d.rounded_rectangle((475,202,625,1335),radius=12,fill='#f3f5f6',outline='#bac4cc',width=2)
d.rounded_rectangle((675,202,825,1335),radius=12,fill='#f3f5f6',outline='#bac4cc',width=2)
label(510,165,'L',32,bold=True);label(735,165,'R',32,bold=True)
for h in range(1,6):
    label(leftx[h]-6,212,str(h),16,bold=True)
    label(rightx[h]-6,212,str(h),16,bold=True)
label(635,211,'GAP',12,color=muted,bold=True)
netcolors={'3v3':teal,'5v':orange,'gnd':ground}
for row,net in row_nets.items():
    y=row_y(row); xa,xb=(480,620) if row[0]=='L' else (680,820)
    col=netcolors.get(net,purple)
    d.line((xa,y,xb,y),fill=col,width=3)
for idx in range(60):
    y=top+idx*pitch
    lrow=f'L{60-idx}';rrow=f'R{idx+1}'
    for side,row,xs in [('L',lrow,leftx),('R',rrow,rightx)]:
        for h,x in xs.items():
            occupied=f'{row}-H{h}' in occupancy
            c=netcolors.get(row_nets.get(row),purple) if occupied else '#ccd3d8'
            d.ellipse((x-4,y-4,x+4,y+4),fill=c)
        number=row[1:]
        if row in row_nets or int(number)%5==0 or int(number)==1:
            label(437 if side=='L' else 840,y-10,number,16,
                  ink if row in row_nets else muted,row in row_nets)

def resistor(a,b,value,color=purple):
    x1,y1=point(a);x2,y2=point(b)
    dx=x2-x1;dy=y2-y1;length=math.hypot(dx,dy);ux=dx/length;uy=dy/length
    cx=(x1+x2)/2;cy=(y1+y2)/2
    d.line((x1,y1,x2,y2),fill=color,width=3)
    half=13;hw=6
    corners=[(cx-ux*half-uy*hw,cy-uy*half+ux*hw),
             (cx+ux*half-uy*hw,cy+uy*half+ux*hw),
             (cx+ux*half+uy*hw,cy+uy*half-ux*hw),
             (cx-ux*half+uy*hw,cy-uy*half-ux*hw)]
    d.polygon(corners,fill='#f1d69c',outline=color,width=2)
for kind,a,b in resistors:
    resistor(a,b,kind)

leftlabels=[('L60','3V3 junction',teal),('L55','Ground A',ground),
            ('L50','USB-fed 5V junction',orange),('L45','Ground B',ground),
            ('L35','BC547 C -> H1',ink),('L34','BC547 B -> H1',ink),
            ('L33','BC547 E -> H1',ink),('L30','D33 input -> H2',purple)]
for row,text,color in leftlabels:
    y=row_y(row)
    label(48,y-11,f'{row}: {text}',19,color,bold=True)
    d.line((380,y,429,y),fill=color,width=2)
rightlabels=[('R5','Echo -> H2'),('R10','D26 tap -> H3'),
             ('R15','Divider middle'),('R20','Ground C'),
             ('R23','D25 input -> H2'),('R26','LED + -> H2'),
             ('R27','LED - -> H2 / Ground D')]
for row,text in rightlabels:
    y=row_y(row);col=ground if row in ('R20','R27') else purple
    d.line((875,y,902,y),fill=col,width=2)
    label(914,y-11,f'{row}: {text}',19,col,bold=True)

# Leader labels for the six identified resistors.
for ident,x,y,text in [('A',920,350,'A = 2.2k'),('B',920,440,'B = 2.2k'),
                      ('C',920,530,'C = 1k'),('D',920,660,'D = 220 ohm'),
                      ('E',48,830,'E = 1k: L34-H2 to L30-H1'),
                      ('F',48,870,'F = 10k: L34-H3 to R27-H4')]:
    label(x,y,text,20,color=purple,bold=True)

ax,ay=point('R26-H2');cx,cy=point('R27-H2')
d.line((ax,ay,cx,cy),fill='#c5263c',width=3)
d.ellipse((ax-7,(ay+cy)/2-7,ax+7,(ay+cy)/2+7),fill='#dd4859',outline='#9b1c2b',width=2)
label(915,900,'R28-R60: leave unused.',21,color=muted)
label(48,1205,'CAM 5V -> L50-H5',20,color=orange,bold=True)
label(48,1240,'CAM GND -> MAIN GND',20,color=ground,bold=True)
label(48,1274,'Use GND near MAIN 3V3.',18,color=ground)
label(48,1308,'L45-H4 stays EMPTY.',18,color=muted,bold=True)
label(48,1390,'Hole order across the board:',23,bold=True)
label(48,1427,'LEFT outside  5  4  3  2  1   | GAP |   1  2  3  4  5  RIGHT outside',24)
label(48,1470,'Outer 2-column rails and extra unnumbered end holes are not used.',22,color=muted)
label(48,1507,'USB + battery OFF before each wiring change.  Actual module labels decide pin order.',22,bold=True)
im.save(OUT/'KAVACH_LR_PLACEMENT.png')
print(json.dumps({'guide':str(OUT/'KAVACH_LR_WIRING_HINGLISH.md'),
                  'image':str(OUT/'KAVACH_LR_PLACEMENT.png'),
                  'unique_occupied_holes':len(occupancy),
                  'wire_connections':len(wire_links),
                  'resistors':len(resistors),
                  'checks':'hole uniqueness, ground, power isolation, signal topology, GPIO map passed'},indent=2))
