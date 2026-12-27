// LONEWOLF OS · CERBERUS circuit engine (v5.0)
// Your own engine: it reads what you want, picks safe pins, places every part, routes every wire,
// checks the electronics, writes the starter code and tells you the best way to build it.
// No AI needed for any of this. The 3D view lives in wizard/circuit3d.js.
{
const P = 2.54; // breadboard pitch (mm)

// ---------------------------------------------------------------- BOARDS
// each board: size (mm), header pins in order, what each GPIO can do, and which pins to avoid
const BOARDS = {
  esp8266: {
    name: 'ESP8266 NodeMCU', short: 'NodeMCU', logic: 3.3, w: 25.4, l: 48, color: 0x1b1f24,
    aliases: ['esp8266', 'esp 8266', 'esp-8266', 'nodemcu', '8266', 'esp12', 'esp-12e', 'wemos'],
    left: ['A0', 'RSV', 'RSV', 'SD3', 'SD2', 'SD1', 'CMD', 'SD0', 'CLK', 'GND', '3V3', 'EN', 'RST', 'GND', 'VIN'],
    right: ['D0', 'D1', 'D2', 'D3', 'D4', '3V3', 'GND', 'D5', 'D6', 'D7', 'D8', 'RX', 'TX', 'GND', '3V3'],
    gpio: { D0: 16, D1: 5, D2: 4, D3: 0, D4: 2, D5: 14, D6: 12, D7: 13, D8: 15, RX: 3, TX: 1, A0: 'A0' },
    good: ['D0', 'D1', 'D2', 'D5', 'D6', 'D7'], risky: ['D3', 'D4', 'D8', 'RX', 'TX'],
    nopwm: ['D0'], nopull: ['D0', 'D8'], analog: ['A0'], i2c: { SDA: 'D2', SCL: 'D1' },
    why: { D3: 'GPIO0: board won\'t boot if it is held LOW at power-on', D4: 'GPIO2: drives the blue on-board LED and must be HIGH at boot', D8: 'GPIO15: must be LOW at boot', RX: 'GPIO3: Serial RX, so no Serial Monitor input', TX: 'GPIO1: Serial TX, so no Serial Monitor output', D0: 'GPIO16: no PWM, no interrupts' },
    v5: 'VIN', v3: '3V3', gnd: 'GND', fqbn: 'esp8266:esp8266:nodemcuv2',
    pinName: p => p
  },
  esp32: {
    name: 'ESP32 DevKit (30-pin)', short: 'ESP32', logic: 3.3, w: 28, l: 51, color: 0x14181d,
    aliases: ['esp32', 'esp 32', 'esp-32', 'devkit', 'esp32 devkit'],
    left: ['EN', 'VP', 'VN', 'D34', 'D35', 'D32', 'D33', 'D25', 'D26', 'D27', 'D14', 'D12', 'D13', 'GND', 'VIN'],
    right: ['D23', 'D22', 'TX0', 'RX0', 'D21', 'D19', 'D18', 'D5', 'D17', 'D16', 'D4', 'D2', 'D15', 'GND', '3V3'],
    gpio: { D23: 23, D22: 22, D21: 21, D19: 19, D18: 18, D5: 5, D17: 17, D16: 16, D4: 4, D2: 2, D15: 15, D32: 32, D33: 33, D25: 25, D26: 26, D27: 27, D14: 14, D12: 12, D13: 13, D34: 34, D35: 35, VP: 36, VN: 39, TX0: 1, RX0: 3 },
    good: ['D23', 'D19', 'D18', 'D17', 'D16', 'D4', 'D32', 'D33', 'D25', 'D26', 'D27', 'D14', 'D13'], risky: ['D5', 'D2', 'D15', 'D12', 'TX0', 'RX0'],
    nopwm: [], inputOnly: ['D34', 'D35', 'VP', 'VN'], analog: ['D32', 'D33', 'D34', 'D35', 'VP', 'VN'], i2c: { SDA: 'D21', SCL: 'D22' },
    why: { D5: 'strapping pin (boot mode)', D2: 'strapping pin, on-board LED', D15: 'strapping pin', D12: 'strapping pin: HIGH at boot can break flashing', TX0: 'Serial TX', RX0: 'Serial RX' },
    v5: 'VIN', v3: '3V3', gnd: 'GND', fqbn: 'esp32:esp32:esp32',
    pinName: p => p.replace(/^D/, '')
  },
  uno: {
    name: 'Arduino Uno', short: 'Uno', logic: 5, w: 53.3, l: 68.6, color: 0x0a5c8a,
    aliases: ['uno', 'arduino uno', 'arduino'],
    left: ['IOREF', 'RST', '3V3', '5V', 'GND', 'GND', 'VIN', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'],
    right: ['D13', 'D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1', 'D0', 'GND'],
    gpio: { D13: 13, D12: 12, D11: 11, D10: 10, D9: 9, D8: 8, D7: 7, D6: 6, D5: 5, D4: 4, D3: 3, D2: 2, A0: 'A0', A1: 'A1', A2: 'A2', A3: 'A3', A4: 'A4', A5: 'A5' },
    good: ['D13', 'D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'A1', 'A2', 'A3'], risky: ['D1', 'D0'],
    pwmOnly: ['D11', 'D10', 'D9', 'D6', 'D5', 'D3'], analog: ['A0', 'A1', 'A2', 'A3'], i2c: { SDA: 'A4', SCL: 'A5' },
    why: { D0: 'Serial RX (USB upload)', D1: 'Serial TX (USB upload)' },
    v5: '5V', v3: '3V3', gnd: 'GND', fqbn: 'arduino:avr:uno',
    pinName: p => p.replace(/^D/, '')
  }
};
const canPWM = (B, p) => B.pwmOnly ? B.pwmOnly.includes(p) : !(B.nopwm || []).includes(p) && !(B.inputOnly || []).includes(p);

// ---------------------------------------------------------------- BREADBOARDS
const BREAD = {
  mini: { name: 'Mini breadboard (170)', cols: 17, rails: false, aliases: ['mini breadboard', 'small breadboard', '170'] },
  half: { name: 'Half breadboard (400)', cols: 30, rails: true, aliases: ['half breadboard', 'medium breadboard', 'breadboard', '400'] },
  full: { name: 'Full breadboard (830)', cols: 63, rails: true, aliases: ['full breadboard', 'big breadboard', 'large breadboard', '830'] }
};

// ---------------------------------------------------------------- PARTS (built-in; you can add your own in the Parts bay)
// where: 'bb' = sits on the breadboard · 'top' = module beside the 3.3V side · 'bot' = module beside the 5V / motor side
const PARTS = {
  led: { name: 'LED', aliases: ['led', 'leds', 'light', 'lights', 'diode'], where: 'bb', cols: 5, sig: [{ k: 'A', role: 'pwm', soft: 1 }], note: 'with a resistor, cathode to GND' },
  button: { name: 'Push button', aliases: ['button', 'buttons', 'push button', 'pushbutton', 'switch', 'tactile'], where: 'bb', cols: 3, sig: [{ k: 'S', role: 'in' }] },
  buzzer: { name: 'Active buzzer', aliases: ['buzzer', 'buzzers', 'beeper', 'piezo'], where: 'bb', cols: 4, sig: [{ k: '+', role: 'out' }] },
  pot: { name: 'Potentiometer', aliases: ['potentiometer', 'pot', 'knob', 'pots'], where: 'bb', cols: 5, sig: [{ k: 'W', role: 'ana' }] },
  l298n: { name: 'L298N H-bridge', aliases: ['l298n', 'l298', 'h-bridge', 'h bridge', 'hbridge', 'motor driver'], where: 'bot', w: 43, l: 43, color: 0xb3171d,
    pins: ['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'], power: ['12V', 'GND', '5V'], out: ['OUT1', 'OUT2', 'OUT3', 'OUT4'] },
  relay: { name: 'Relay module', aliases: ['relay', 'relays', 'relay module', 'channel relay', 'ch relay'], where: 'bot', color: 0x0b4a8c, chan: 1 },
  uln2003: { name: 'ULN2003 driver', aliases: ['uln2003', 'uln 2003', 'stepper driver'], where: 'bot', w: 35, l: 32, color: 0x1d6b2f },
  stepper: { name: '28BYJ-48 stepper', aliases: ['stepper', 'steppers', 'stepper motor', 'stepper motors', '28byj', '28byj-48'], where: 'motor' },
  atomizer: { name: 'Piezo atomizer (113 kHz)', aliases: ['atomizer', 'atomiser', 'atomizers', 'mist maker', 'piezo disc', 'piezo atomizer', 'ultrasonic transducer', 'ultrasonic mist', 'mist module', 'fogger', 'fog module'], where: 'bot', w: 30, l: 22 },
  fan: { name: 'Mini 5V fan', aliases: ['fan', 'fans', 'mini fan', 'blower', 'cooling fan', '5v fan'], where: 'motor' },
  dcmotor: { name: 'DC motor (TT gear)', aliases: ['dc motor', 'dc motors', 'motor', 'motors', 'tt motor', 'gear motor', 'wheel', 'wheels'], where: 'motor' },
  servo: { name: 'SG90 servo', aliases: ['servo', 'servos', 'sg90', 'servo motor'], where: 'bot', w: 23, l: 12.5, color: 0x1f5fbf, sig: [{ k: 'S', role: 'pwm' }] },
  hcsr04: { name: 'HC-SR04 ultrasonic', aliases: ['hc-sr04', 'hcsr04', 'ultrasonic', 'distance sensor', 'sonar'], where: 'bot', w: 45, l: 20, color: 0x1f5fbf, sig: [{ k: 'TRIG', role: 'out' }, { k: 'ECHO', role: 'in' }] },
  dht11: { name: 'DHT11 temp/humidity', aliases: ['dht11', 'dht22', 'dht', 'temperature', 'humidity'], where: 'top', w: 15.5, l: 12, color: 0x2a7bd6, sig: [{ k: 'DATA', role: 'in' }] },
  oled: { name: 'OLED 0.96" I2C', aliases: ['oled', 'display', 'screen', 'ssd1306'], where: 'top', w: 27, l: 27, color: 0x1f3f8f, i2c: 1 },
  joystick: { name: 'Joystick (KY-023)', aliases: ['joystick', 'joysticks', 'thumbstick', 'ky-023', 'ky023'], where: 'top', w: 26, l: 34, color: 0x1a1a1a },
  battery: { name: 'Battery pack', aliases: ['battery', 'batteries', 'battery pack', '18650', 'aa batteries', '9v'], where: 'pwr' }
};
const allParts = () => { const own = {}; try { O().live(X().cparts || {}).forEach(([id, p]) => { own['u_' + id] = Object.assign({ custom: 1, id }, p); }); } catch (e) {} return Object.assign({}, PARTS, own); };
const O = () => LW.ops, X = () => LW.ops.X();

// ---------------------------------------------------------------- PARSER: "esp8266 + 2 dc motors with an l298n and a 4 channel relay"
const NUM = { one: 1, a: 1, an: 1, single: 1, two: 2, pair: 2, couple: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, double: 2, dual: 2, quad: 4 };
function parse(text) {
  const t = ' ' + String(text).toLowerCase().replace(/[,;+&]/g, ' , ').replace(/\s+/g, ' ') + ' ', items = {}, warn = [];
  // presets: whole builds with fixed pins and their own sketch
  if (/\baegis\b|anti[- ]?fear|breath (light|rune)/.test(t)) return { board: /esp32/.test(t) ? 'esp32' : 'esp8266', bread: 'half', preset: 'aegis', items: { led: { n: 1 }, button: { n: 1 }, atomizer: { n: 1, press: 1 }, relay: { n: 1, chan: 1 }, power: 'usb' }, pins: /esp32/.test(t) ? null : AEGIS_PINS };
  let board = null; for (const [k, B] of Object.entries(BOARDS)) if (B.aliases.some(a => t.includes(' ' + a + ' ') || t.includes(' ' + a + ','))) { board = k; break; }
  let bread = null; for (const [k, b] of Object.entries(BREAD)) if (b.aliases.slice(0, -1).some(a => t.includes(a))) { bread = k; break; }
  const P2 = allParts(), taken = [];
  // longest aliases first so "stepper motor" wins over "motor"
  const al = []; Object.entries(P2).forEach(([k, p]) => (p.aliases || [p.name.toLowerCase()]).forEach(a => al.push([a.toLowerCase(), k]))); al.sort((a, b) => b[0].length - a[0].length);
  let s = t; if (board) BOARDS[board].aliases.forEach(a => { s = s.split(a).join(' '); });
  al.forEach(([a, k]) => { const re = new RegExp(`(?:\\b(\\d+|${Object.keys(NUM).join('|')})\\s*(?:x\\s*)?(?:-?\\s*(?:channel|ch)\\s*)?)?\\b${a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'g');
    s = s.replace(re, (m, n) => { let q = n ? (+n || NUM[n] || 1) : 1; if (k === 'relay') { const ch = (m.match(/(\d+)\s*-?\s*(?:channel|ch)/) || t.match(/(\d+)\s*-?\s*(?:channel|ch)/) || [])[1]; items.relay = Object.assign(items.relay || { n: 1 }, { chan: +ch || (n && /channel|ch/.test(m) ? q : 1) }); return ' '; }
      if (/s$/.test(a) && !n) q = Math.max(q, 2); items[k] = { n: (items[k] ? items[k].n : 0) + q }; return ' '; }); });
  // battery flavour
  if (items.battery) items.battery.kind = /9 ?v/.test(t) ? '9V' : /aa/.test(t) ? '4×AA (6V)' : '2×18650 (7.4V)';
  if (/no speed|full speed/.test(t)) items.nospeed = 1;
  if (/usb only|no battery/.test(t)) items.power = 'usb'; else if (/battery only|portable|wireless|no usb/.test(t)) items.power = 'battery';
  return { board, bread, items };
}

// Aegis Mist: same pins as the sketch in the Grimoire (LED D6 · button D7 · fan ENA D5, IN1 D1, IN2 D2)
const AEGIS_PINS = { LED: 'D6', BTN: 'D7', RELAY1: 'D5' };
const AEGIS_CODE = `// AEGIS MIST v3 · breath rune + desk-diffuser fog  (made by Cerberus for LONEWOLF OS)
// The relay's COM/NO are soldered across the diffuser's own button: a short click = one press.
// Your diffuser: press 1 = fog ON, press 2 = colour mode, press 3 = OFF  →  on = 1 press, off = 2 presses.
// Press the Aegis button: fog burst, then the LED guides 5 slow breaths with a fog puff on every breath out.
// Press again at any time to stop. FOG = DISTILLED WATER ONLY. Start with the diffuser OFF.

const int LED_PIN   = D6;   // breath light (resistor in series)
const int BTN_PIN   = D7;   // Aegis button to GND
const int RELAY_PIN = D5;   // relay IN: LOW = contacts closed (active-LOW module)

const int BREATHS  = 5;      // breaths per session
const int IN_MS    = 4000;   // breathe in  (light grows)
const int HOLD_MS  = 4000;   // hold        (light stays on)
const int OUT_MS   = 6000;   // breathe out (light fades; longer out = calmer)
const int START_FOG_MS = 3000;   // fog burst at the start
const bool PUFF_EACH_BREATH = true;   // false = one fog burst only (fewer clicks)
const int OUT_FOG_MS   = 2000;   // fog during the first part of each breath out

const int PRESSES_ON  = 1;   // off → on
const int PRESSES_OFF = 2;   // on → colour → off
const int CLICK_MS    = 200; // how long the "finger" holds the button
const int GAP_MS      = 350; // pause between two presses

bool stopRequested = false;
bool fogOn = false;          // what the code believes the diffuser is doing

bool pressed() { return digitalRead(BTN_PIN) == LOW; }   // INPUT_PULLUP: pressed = LOW

// one press of the diffuser's button through the relay
void tapDiffuser() {
  digitalWrite(RELAY_PIN, LOW);  delay(CLICK_MS);   // contacts closed = button held
  digitalWrite(RELAY_PIN, HIGH); delay(GAP_MS);    // released
}

void fog(bool on) {
  if (on == fogOn) return;                       // already there
  int n = on ? PRESSES_ON : PRESSES_OFF;
  for (int i = 0; i < n; i++) tapDiffuser();
  fogOn = on;
}

// wait, but give up early if the Aegis button is pressed again
bool waitOrStop(unsigned long ms) {
  unsigned long start = millis();
  while (millis() - start < ms) {
    if (pressed()) { stopRequested = true; return false; }
    delay(10);
    yield();                 // keeps the ESP8266 watchdog happy
  }
  return true;
}

// fade the LED between two brightness levels over 'ms' milliseconds
// fogMs > 0: fog on for the first fogMs of the fade
bool fade(int from, int to, unsigned long ms, unsigned long fogMs) {
  const int steps = 100;
  unsigned long start = millis();
  if (fogMs) fog(true);
  for (int i = 0; i <= steps; i++) {
    analogWrite(LED_PIN, from + (to - from) * i / steps);
    if (fogMs && fogOn && millis() - start >= fogMs) fog(false);
    if (!waitOrStop(ms / steps)) { fog(false); return false; }
  }
  fog(false);
  return true;
}

void setup() {
  digitalWrite(RELAY_PIN, HIGH);        // relay open before the pin becomes an output (no press at boot)
  pinMode(RELAY_PIN, OUTPUT);
  analogWriteRange(255);                // ESP8266: PWM 0..255
  pinMode(LED_PIN, OUTPUT);
  pinMode(BTN_PIN, INPUT_PULLUP);
  analogWrite(LED_PIN, 0);
}

void loop() {
  if (!pressed()) return;               // wait for a press
  delay(300);                           // ignore the same press
  while (pressed()) delay(10);          // wait until released
  stopRequested = false;

  fog(true);                            // 1. fog burst
  waitOrStop(START_FOG_MS);
  fog(false);

  for (int b = 0; b < BREATHS && !stopRequested; b++) {          // 2. guided breathing
    if (!fade(0, 255, IN_MS, 0)) break;                          // in
    if (!waitOrStop(HOLD_MS)) break;                             // hold
    if (!fade(255, 0, OUT_MS, PUFF_EACH_BREATH ? OUT_FOG_MS : 0)) break;   // out (+ puff)
  }

  fog(false);                           // 3. everything off
  analogWrite(LED_PIN, 0);
  while (pressed()) delay(10);
  delay(300);
}
`;

// ---------------------------------------------------------------- ENGINE
const WCOL = { gnd: '#111111', v3: '#e0302f', v5: '#ff6a00', vmot: '#ffd400', sig: ['#ffe600', '#2ecc40', '#1e88ff', '#b05cff', '#ffffff', '#00e5ff', '#ff4fa3', '#8d6e63', '#9e9e9e', '#7cff4f'] };
function design(req, opts = {}) {
  const q0 = JSON.parse(JSON.stringify({ board: req.board || opts.board || 'esp8266', bread: req.bread || opts.bread || null, items: req.items || {}, text: req.text || '', pins: req.pins || null, preset: req.preset || null }));
  const P2 = allParts(), B = BOARDS[req.board || opts.board || 'esp8266'], it = JSON.parse(JSON.stringify(req.items || {})), notes = [], warns = [], steps = [];
  // ---- auto-complete the build (the "best way" rules)
  const fanN = it.fan ? it.fan.n : 0; if (fanN) { it.dcmotor = { n: (it.dcmotor ? it.dcmotor.n : 0) + fanN }; delete it.fan; }
  const motors = it.dcmotor ? it.dcmotor.n : 0, steppers = it.stepper ? it.stepper.n : 0;
  const isFan = k => k >= motors - fanN, mlab = k => isFan(k) ? (fanN > 1 ? 'FAN' + (k - (motors - fanN) + 1) : 'FAN') : 'M' + (k + 1);
  if (motors && !it.l298n) { it.l298n = { n: Math.ceil(motors / 2), auto: 1 }; notes.push(`Added ${it.l298n.n > 1 ? it.l298n.n + ' L298N drivers' : 'an L298N driver'}: a GPIO pin can only give ~12 mA, a TT motor needs 150–250 mA.`); }
  if (it.atomizer && !it.relay) { it.relay = { n: 1, chan: Math.min(8, it.atomizer.n), auto: 1 }; notes.push('Added a relay: the atomizer driver draws ~300 mA at 5 V, a GPIO pin gives ~12 mA.'); }
  if (steppers && !it.uln2003) { it.uln2003 = { n: steppers, auto: 1 }; notes.push('Added a ULN2003 per stepper: the 28BYJ-48 is sold with it and needs 4 driven coils.'); }
  if (it.uln2003 && !steppers) { it.stepper = { n: it.uln2003.n, auto: 1 }; }
  const heavy = motors; // only DC motors get the battery pack (through the L298N). Other heavy loads get a 5V-supply tip instead.
  if (steppers > 1 || (it.servo && it.servo.n > 1)) warns.push('Several steppers/servos: power them from a separate 5V 2A supply (or a 5V buck converter from a battery), GND shared with the board.');
  if (it.relay && (it.relay.chan || 1) > 4) notes.push(`${it.relay.chan} relays ON at once draw ~${it.relay.chan * 70} mA: remove the JD-VCC jumper and feed JD-VCC from a 5V 2A adapter.`);
  let power = it.power || opts.power || (heavy ? 'usb+bat' : 'usb'); if (!it.l298n && power !== 'usb' && !it.battery) power = 'usb';
  if (power !== 'usb' && !it.battery) { it.battery = { n: 1, kind: '2×18650 (7.4V)', auto: 1 }; notes.push(power === 'battery' ? 'Battery-only build: the pack feeds the motors and the board.' : 'Added a battery pack for the motors. USB stays for the board, grounds are shared.'); }
  if (it.battery && power === 'usb') power = 'usb+bat';
  if (power === 'usb' && heavy) warns.push('USB-only with motors: they can draw more than USB gives and reset the board. Works for a quick test, not for real use.');
  // ---- pin budget
  const used = new Set(), assign = [];
  const reserveI2C = !!(it.oled);
  const pool = () => [...B.right.filter(p => B.gpio[p] != null), ...B.left.filter(p => B.gpio[p] != null)].filter((p, i, a) => a.indexOf(p) === i);
  const pick = (role, who) => {
    const order = pool(), good = order.filter(p => B.good.includes(p)), risky = order.filter(p => B.risky.includes(p));
    const ok = p => !used.has(p) && !(reserveI2C && Object.values(B.i2c).includes(p)) && (role === 'ana' ? (B.analog || []).includes(p) : !(B.inputOnly || []).includes(p) || role === 'in') && (role !== 'pwm' || canPWM(B, p)) && (role !== 'in' || !(B.nopull || []).includes(p)) && (role === 'ana' || !(B.analog || []).includes(p) || B === BOARDS.esp32 || B === BOARDS.uno ? true : p !== 'A0');
    let p = (role === 'ana' ? (B.analog || []) : good).find(ok);
    if (!p && role !== 'ana') { p = risky.find(ok); if (p) warns.push(`${who} uses ${p} (${B.why[p] || 'special pin'}). It works, but ${B.short} ran out of the safe pins.`); }
    if (!p && role === 'pwm') { p = good.find(x => !used.has(x)); if (p) warns.push(`${who}: no PWM pin left, ${p} gives on/off only (no dimming/speed).`); }
    if (!p) { warns.push(`Not enough pins on the ${B.short} for ${who}. ${B === BOARDS.esp32 ? 'Use' : 'Switch to an ESP32 (25 usable pins) or use'} a PCF8574 / MCP23017 I/O expander.`); return null; }
    used.add(p); return p;
  };
  // ---- the parts list in placement order: top modules → breadboard → bottom modules → motors
  const parts = [], wires = [], P = (o) => { parts.push(o); return o; };
  const board = P({ id: 'board', type: 'board', key: req.board || 'esp8266', name: B.name, w: B.w, l: B.l });
  const bbNeed = ['led', 'button', 'buzzer', 'pot'].reduce((a, k) => a + (it[k] ? it[k].n * (P2[k].cols + 1) : 0), 0);
  const bk = req.bread || opts.bread || (bbNeed <= 0 ? 'half' : bbNeed + 4 <= 17 && !it.l298n && !it.relay && !it.uln2003 && !it.servo ? 'mini' : bbNeed + 2 <= 30 ? 'half' : 'full');
  const BB = BREAD[bk]; const bb = P({ id: 'bb', type: 'breadboard', key: bk, name: BB.name, cols: BB.cols, rails: BB.rails });
  if (bbNeed > BB.cols - 2) warns.push(`${BB.name} is too short for ${bbNeed} columns of parts: use a full breadboard.`);
  // ---- signal requests, in the order they'll sit left→right / top→bottom
  const req2 = [];
  const add = (part, pinKey, role, label) => req2.push({ part, pinKey, role, label });
  // top modules (3.3V side)
  if (it.oled) for (let i = 0; i < it.oled.n; i++) P({ id: 'oled' + i, type: 'oled', name: P2.oled.name, side: 'top', w: 27, l: 27, pins: ['GND', 'VCC', 'SCL', 'SDA'] });
  if (it.joystick) for (let i = 0; i < it.joystick.n; i++) { const p = P({ id: 'joy' + i, type: 'joystick', name: P2.joystick.name, side: 'top', w: 26, l: 34, pins: ['GND', '+5V', 'VRX', 'VRY', 'SW'] }); add(p, 'VRX', 'ana', 'JOY X'); add(p, 'VRY', 'ana', 'JOY Y'); add(p, 'SW', 'in', 'JOY BTN'); if ((B.analog || []).length < 2) warns.push(`The ${B.short} has only one analog pin: the joystick's Y axis can't be read. Use 4 buttons instead, an ESP32 remote, or an ADS1115 ADC.`); }
  if (it.dht11) for (let i = 0; i < it.dht11.n; i++) { const p = P({ id: 'dht' + i, type: 'dht11', name: P2.dht11.name, side: 'top', w: 15.5, l: 12, pins: ['VCC', 'DATA', 'GND'] }); add(p, 'DATA', 'in', 'DHT' + (i + 1)); }
  Object.entries(P2).filter(([k, p]) => p.custom && it[k] && p.where !== 'bot').forEach(([k, cp]) => { for (let i = 0; i < it[k].n; i++) { const p = P({ id: k + i, type: 'custom', name: cp.name, side: 'top', w: cp.w || 24, l: cp.l || 18, pins: (cp.pins || []).map(x => x.n), cp }); (cp.pins || []).filter(x => /out|in|pwm|ana/.test(x.r)).forEach(x => add(p, x.n, x.r, cp.name + ' ' + x.n)); } });
  // breadboard parts
  let col = 1; const bbParts = [];
  ['led', 'button', 'buzzer', 'pot'].forEach(k => { if (!it[k]) return; for (let i = 0; i < it[k].n; i++) { const p = P({ id: k + i, type: k, name: P2[k].name + (it[k].n > 1 ? ' ' + (i + 1) : ''), col, color: k === 'led' ? ['#ff2a2a', '#2eff4f', '#2a8bff', '#ffd400', '#ffffff'][i % 5] : null }); bbParts.push(p); col += P2[k].cols + 1;
    if (k === 'led') add(p, 'A', it.led.n > 0 ? 'pwm' : 'out', 'LED' + (it.led.n > 1 ? i + 1 : '')); if (k === 'button') add(p, 'S', 'in', 'BTN' + (it.button.n > 1 ? i + 1 : '')); if (k === 'buzzer') add(p, '+', 'out', 'BUZZ'); if (k === 'pot') add(p, 'W', 'ana', 'POT'); } });
  // bottom modules (5V / motor side)
  const nospeed = !!it.nospeed;
  if (it.l298n) for (let i = 0; i < it.l298n.n; i++) { const p = P({ id: 'l298n' + i, type: 'l298n', name: P2.l298n.name + (it.l298n.n > 1 ? ' ' + (i + 1) : ''), side: 'bot', w: 43, l: 43, pins: ['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'] });
    const mm = Math.min(2, motors - i * 2); const n = i ? i + 1 : '';
    if (mm >= 1) { if (!nospeed) add(p, 'ENA', 'pwm', mlab(i * 2) + ' speed'); add(p, 'IN1', 'out', mlab(i * 2) + ' dir A'); add(p, 'IN2', 'out', mlab(i * 2) + ' dir B'); }
    if (mm >= 2) { add(p, 'IN3', 'out', mlab(i * 2 + 1) + ' dir A'); add(p, 'IN4', 'out', mlab(i * 2 + 1) + ' dir B'); if (!nospeed) add(p, 'ENB', 'pwm', mlab(i * 2 + 1) + ' speed'); } }
  if (it.uln2003) for (let i = 0; i < it.uln2003.n; i++) { const p = P({ id: 'uln' + i, type: 'uln2003', name: P2.uln2003.name + (it.uln2003.n > 1 ? ' ' + (i + 1) : ''), side: 'bot', w: 35, l: 32, pins: ['IN1', 'IN2', 'IN3', 'IN4'] }); ['IN1', 'IN2', 'IN3', 'IN4'].forEach(k => add(p, k, 'out', 'STEP' + (it.uln2003.n > 1 ? i + 1 : '') + ' ' + k)); }
  if (it.relay) { const ch = Math.min(8, it.relay.chan || 1); for (let i = 0; i < it.relay.n; i++) { const p = P({ id: 'relay' + i, type: 'relay', chan: ch, name: `${ch}-channel relay`, side: 'bot', w: ch === 1 ? 26 : ch <= 2 ? 26 + ch * 13 : 14 + ch * 14, l: 50, pins: Array.from({ length: ch }, (_, j) => 'IN' + (j + 1)) }); for (let j = 0; j < ch; j++) add(p, 'IN' + (j + 1), 'out', 'RELAY' + (j + 1)); } }
  if (it.atomizer) for (let i = 0; i < it.atomizer.n; i++) P({ id: 'mist' + i, type: 'atomizer', press: it.atomizer.press ? 1 : 0, name: (it.atomizer.press ? 'Desk diffuser module (micro-USB)' : 'Piezo atomizer (113 kHz)') + (it.atomizer.n > 1 ? ' ' + (i + 1) : ''), side: 'bot', w: 30, l: 22, pins: ['VCC', 'GND'] });
  if (it.servo) for (let i = 0; i < it.servo.n; i++) { const p = P({ id: 'servo' + i, type: 'servo', name: P2.servo.name, side: 'bot', w: 23, l: 12.5 }); add(p, 'S', 'pwm', 'SERVO' + (it.servo.n > 1 ? i + 1 : '')); }
  if (it.hcsr04) for (let i = 0; i < it.hcsr04.n; i++) { const p = P({ id: 'sonar' + i, type: 'hcsr04', name: P2.hcsr04.name, side: 'bot', w: 45, l: 20, pins: ['VCC', 'TRIG', 'ECHO', 'GND'] }); add(p, 'TRIG', 'out', 'TRIG'); add(p, 'ECHO', 'in', 'ECHO'); if (B.logic < 5) warns.push('HC-SR04 ECHO is 5V: put a 1k/2k divider on it, or buy the HC-SR04P (3.3V) version.'); }
  Object.entries(P2).filter(([k, p]) => p.custom && it[k] && p.where === 'bot').forEach(([k, cp]) => { for (let i = 0; i < it[k].n; i++) { const p = P({ id: k + i, type: 'custom', name: cp.name, side: 'bot', w: cp.w || 24, l: cp.l || 18, pins: (cp.pins || []).map(x => x.n), cp }); (cp.pins || []).filter(x => /out|in|pwm|ana/.test(x.r)).forEach(x => add(p, x.n, x.r, cp.name + ' ' + x.n)); } });
  if (motors) for (let i = 0; i < motors; i++) P({ id: 'motor' + i, type: 'dcmotor', fan: isFan(i) ? 1 : 0, name: isFan(i) ? 'Mini 5V fan' + (fanN > 1 ? ' ' + (i - (motors - fanN) + 1) : '') : 'DC motor M' + (i + 1), side: 'motor', drv: 'l298n' + Math.floor(i / 2), out: i % 2 ? ['OUT3', 'OUT4'] : ['OUT1', 'OUT2'] });
  if (steppers) for (let i = 0; i < steppers; i++) P({ id: 'stepper' + i, type: 'stepper', name: '28BYJ-48 stepper' + (steppers > 1 ? ' ' + (i + 1) : ''), side: 'motor', drv: 'uln' + i });
  if (it.battery) P({ id: 'bat', type: 'battery', name: 'Battery ' + (it.battery.kind || '2×18650 (7.4V)'), side: 'pwr', kind: it.battery.kind || '2×18650 (7.4V)' });
  // ---- pins: PWM needs first (scarce), then the rest, keeping the header order for clean, uncrossed wires
  const roleRank = { ana: 0, pwm: 1, in: 2, out: 3 }, order = req2.map((r, i) => ({ r, i })).sort((a, b) => (roleRank[a.r.role] - roleRank[b.r.role]) || a.i - b.i);
  const LOCK = req.pins || {}; order.forEach(({ r }) => { const lk = LOCK[r.label]; if (lk && B.gpio[lk] != null && !used.has(lk)) { r.pin = lk; r.locked = 1; used.add(lk); } });
  order.forEach(({ r }) => { if (!r.locked) r.pin = pick(r.role, r.label); });
  // re-sort the non-PWM pins so that wires don't cross: earlier part (left/top) → earlier header pin
  const hdr = pool(), idx = p => hdr.indexOf(p);
  ['in', 'out'].forEach(role => { const rs = req2.filter(r => r.role === role && r.pin && !r.locked && !B.risky.includes(r.pin)), ps = rs.map(r => r.pin).sort((a, b) => idx(a) - idx(b)); rs.forEach((r, i) => { r.pin = ps[i]; }); });
  if (reserveI2C) { used.add(B.i2c.SDA); used.add(B.i2c.SCL); }
  // ---- layout (mm). board on the left, breadboard to the right, 3.3V modules above, 5V/motor side below
  const pitch = 2.54, bbW = BB.cols * pitch + 6, bbD = BB.rails ? 55 : 36;
  board.x = -bbW / 2 - B.w / 2 - 16; board.z = 0;
  bb.x = 0; bb.z = 0; bb.w = bbW; bb.d = bbD;
  const holeX = c => -bbW / 2 + 3 + (c + 0.5) * pitch;
  const rowZ = r => { const top = -bbD / 2 + (BB.rails ? 10.5 : 3.5); return r < 5 ? top + r * pitch + 1.27 : top + (r + 2) * pitch + 1.27; }; // a..e = 0..4, f..j = 5..9
  const railZ = (which, sign) => which === 'top' ? -bbD / 2 + (sign === '-' ? 2.6 : 5.2) : bbD / 2 - (sign === '-' ? 2.6 : 5.2);
  bb.hole = (c, r) => [holeX(c), rowZ(r)]; bb.railZ = railZ; bb.holeX = holeX;
  const hole = (c, r) => ({ x: holeX(c), z: rowZ(r), y: 8.6 });
  // modules
  let tx = -bbW / 2; parts.filter(p => p.side === 'top').forEach(p => { p.x = tx + p.w / 2; p.z = -bbD / 2 - 14 - p.l / 2; tx += p.w + 10; });
  let bx = -bbW / 2 - 6; parts.filter(p => p.side === 'bot').forEach(p => { p.x = bx + p.w / 2; p.z = bbD / 2 + 16 + p.l / 2; bx += p.w + 12; });
  parts.filter(p => p.side === 'motor').forEach((p, i) => { const d = parts.find(q => q.id === p.drv); p.x = d ? d.x + (p.type === 'dcmotor' ? (i % 2 ? 34 : -34) : 0) : 0; p.z = (d ? d.z + d.l / 2 : 80) + (p.type === 'dcmotor' ? 62 : 40); });
  const bat = parts.find(p => p.type === 'battery'); if (bat) { bat.x = board.x - 8; bat.z = bbD / 2 + 52; bat.w = 42; bat.l = 22; }
  // ---- pin positions on the board
  const bpin = name => { let i = B.right.indexOf(name), side = 1; if (i < 0) { i = B.left.indexOf(name); side = -1; } const n = side > 0 ? B.right.length : B.left.length; return { x: board.x + side * (B.w / 2 - 1.6), z: board.z - (n - 1) * pitch / 2 + i * pitch, y: 4.2 }; };
  board.bpin = bpin; board.used = {};
  // module pin positions: a header along the edge that faces the breadboard
  const mpin = (p, k) => { const list = p.type === 'l298n' ? ['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'] : p.type === 'uln2003' ? ['IN1', 'IN2', 'IN3', 'IN4', '-', '+'] : p.type === 'relay' ? ['DC+', 'DC-', ...Array.from({ length: p.chan }, (_, j) => 'IN' + (j + 1))] : p.type === 'servo' ? ['S', '+', '-'] : p.type === 'hcsr04' ? ['VCC', 'TRIG', 'ECHO', 'GND'] : p.type === 'oled' ? ['GND', 'VCC', 'SCL', 'SDA'] : p.type === 'joystick' ? ['GND', '+5V', 'VRX', 'VRY', 'SW'] : p.type === 'dht11' ? ['VCC', 'DATA', 'GND'] : p.type === 'atomizer' ? ['VCC', 'GND'] : p.type === 'custom' ? p.pins : [];
    const i = Math.max(0, list.indexOf(k)), facing = p.side === 'top' ? 1 : -1;
    if (p.type === 'l298n' && ['12V', 'GND', '5V'].includes(k)) { const j = ['12V', 'GND', '5V'].indexOf(k); return { x: p.x - 8 + j * 5, z: p.z + p.l / 2 - 3, y: 9 }; }
    if (p.type === 'l298n' && /OUT/.test(k)) { const j = +k.slice(3) - 1; return { x: p.x + (j < 2 ? -p.w / 2 + 2 : p.w / 2 - 2), z: p.z - 6 + (j % 2) * 5, y: 9 }; }
    if (p.type === 'relay' && (p.chan || 1) === 1) { const j = { IN1: 0, IN: 0, 'DC-': 1, 'DC+': 2 }[k]; return { x: p.x + ((j == null ? 0 : j) - 1) * 5, z: p.z - p.l / 2 + 6, y: 13 }; }
    if (p.type === 'servo') return { x: p.x - p.w / 2 - 10 + i * 2.54, z: p.z - facing * 0, y: 2 };
    return { x: p.x - (list.length - 1) * 1.27 + i * 2.54, z: p.z + facing * (p.l / 2 - 2), y: ['oled', 'dht11', 'joystick'].includes(p.type) ? 3 : 4 }; };
  // ---- wiring helpers
  let sigI = 0; const nextSig = () => WCOL.sig[sigI++ % WCOL.sig.length];
  const W = (a, b, color, net, label, kind) => wires.push({ a, b, color, net, label, kind: kind || 'MF', id: 'w' + wires.length });
  const rail = (which, sign, c) => ({ x: holeX(Math.max(0, Math.min(BB.cols - 1, c))), z: railZ(which, sign), y: 8.6 });
  const RAILS = BB.rails;
  // power rails: top + = 3V3, top - = GND · bottom + = 5V (VIN), bottom - = GND
  const need5 = parts.some(p => ['l298n', 'uln2003', 'relay', 'servo', 'hcsr04'].includes(p.type) || (p.cp && p.cp.v === 5));
  const need3 = parts.some(p => ['oled', 'dht11', 'pot'].includes(p.type) || (p.cp && p.cp.v !== 5)) || true;
  const nets = {};
  const supply = { gnd: B.gnd, v3: B.v3, v5: B.v5 };
  if (RAILS) {
    W({ ...bpin(supply.gnd), part: 'board', pin: supply.gnd }, { ...rail('top', '-', 0), part: 'bb', pin: 'GND rail (top)' }, WCOL.gnd, 'GND', 'GND → top − rail');
    W({ ...bpin(supply.v3), part: 'board', pin: supply.v3 }, { ...rail('top', '+', 1), part: 'bb', pin: '3V3 rail (top)' }, WCOL.v3, '3V3', `${supply.v3} → top + rail`);
    if (need5 || parts.some(p => p.type === 'battery')) {
      W({ ...rail('top', '-', BB.cols - 1), part: 'bb', pin: 'top − rail' }, { ...rail('bot', '-', BB.cols - 1), part: 'bb', pin: 'bottom − rail' }, WCOL.gnd, 'GND', 'Bridge: top − ↔ bottom − (one shared ground)', 'MM');
      if (power !== 'battery') W({ ...bpin(supply.v5), part: 'board', pin: supply.v5 }, { ...rail('bot', '+', 0), part: 'bb', pin: '5V rail (bottom)' }, WCOL.v5, '5V', `${supply.v5} (5V from USB) → bottom + rail`);
    }
  }
  const gndAt = (which, c) => RAILS ? rail(which, '-', c) : { ...bpin(supply.gnd), part: 'board', pin: supply.gnd };
  // ---- breadboard parts: their legs, resistors and short jumpers
  bbParts.forEach(p => {
    const c = p.col, r = req2.find(x => x.part === p);
    if (p.type === 'led') {
      const res = Math.round(((B.logic - 2) / 0.010) / 10) * 10, std = [100, 150, 220, 330, 470].find(v => v >= res) || 470; p.res = std;
      p.legs = { R1: hole(c, 2), R2: hole(c + 3, 2), A: hole(c + 3, 0), K: hole(c + 4, 0) };
      if (r && r.pin) W({ ...bpin(r.pin), part: 'board', pin: r.pin }, { ...hole(c, 4), part: p.id, pin: 'resistor (col ' + (c + 1) + ')' }, nextSig(), 'sig', `${r.pin} → ${std} Ω → LED anode`);
      W({ ...hole(c + 4, 1), part: p.id, pin: 'cathode' }, { ...gndAt('top', c + 4), part: 'bb', pin: 'GND' }, WCOL.gnd, 'GND', 'LED cathode (short leg) → GND', 'MM');
    }
    if (p.type === 'button') {
      p.legs = { A: hole(c, 4), B: hole(c + 2, 4), C: hole(c, 5), D: hole(c + 2, 5) };
      if (r && r.pin) W({ ...bpin(r.pin), part: 'board', pin: r.pin }, { ...hole(c, 2), part: p.id, pin: 'leg 1' }, nextSig(), 'sig', `${r.pin} → button (INPUT_PULLUP)`);
      W({ ...hole(c + 2, 8), part: p.id, pin: 'leg 2' }, { ...gndAt('bot', c + 2), part: 'bb', pin: 'GND' }, WCOL.gnd, 'GND', 'Button other side → GND', 'MM');
    }
    if (p.type === 'buzzer') {
      p.legs = { P: hole(c, 1), N: hole(c + 3, 1) };
      if (r && r.pin) W({ ...bpin(r.pin), part: 'board', pin: r.pin }, { ...hole(c, 4), part: p.id, pin: '+' }, nextSig(), 'sig', `${r.pin} → buzzer +`);
      W({ ...hole(c + 3, 3), part: p.id, pin: '−' }, { ...gndAt('top', c + 3), part: 'bb', pin: 'GND' }, WCOL.gnd, 'GND', 'Buzzer − → GND', 'MM');
    }
    if (p.type === 'pot') {
      p.legs = { L: hole(c, 0), W: hole(c + 2, 0), R: hole(c + 4, 0) };
      W({ ...hole(c, 2), part: p.id, pin: 'left' }, { ...(RAILS ? rail('top', '+', c) : { ...bpin(supply.v3), part: 'board', pin: supply.v3 }), part: 'bb', pin: '3V3' }, WCOL.v3, '3V3', 'Pot left leg → 3V3', 'MM');
      if (r && r.pin) W({ ...bpin(r.pin), part: 'board', pin: r.pin }, { ...hole(c + 2, 3), part: p.id, pin: 'wiper' }, nextSig(), 'sig', `${r.pin} → pot middle (wiper)`);
      W({ ...hole(c + 4, 2), part: p.id, pin: 'right' }, { ...gndAt('top', c + 4), part: 'bb', pin: 'GND' }, WCOL.gnd, 'GND', 'Pot right leg → GND', 'MM');
    }
  });
  // ---- modules: signal wires straight from the board, power from the nearest rail
  const v5src = (c) => RAILS ? rail('bot', '+', c) : { ...bpin(supply.v5), part: 'board', pin: supply.v5 };
  const v3src = (c) => RAILS ? rail('top', '+', c) : { ...bpin(supply.v3), part: 'board', pin: supply.v3 };
  const nearCol = x => Math.max(0, Math.min(BB.cols - 1, Math.round((x + bbW / 2 - 3) / pitch)));
  parts.filter(p => p.side === 'top' || p.side === 'bot').forEach(p => {
    const sigs = req2.filter(r => r.part === p);
    sigs.forEach(r => { if (r.pin) W({ ...bpin(r.pin), part: 'board', pin: r.pin }, { ...mpin(p, r.pinKey), part: p.id, pin: r.pinKey }, nextSig(), 'sig', `${r.pin} → ${p.name} ${p.type === 'relay' && (p.chan || 1) === 1 ? 'IN' : r.pinKey}`, p.type === 'relay' && (p.chan || 1) === 1 ? 'MF' : 'FF'); });
    const nc = nearCol(p.x);
    if (p.type === 'oled') { W({ ...bpin(B.i2c.SCL), part: 'board', pin: B.i2c.SCL }, { ...mpin(p, 'SCL'), part: p.id, pin: 'SCL' }, '#1e88ff', 'sig', `${B.i2c.SCL} (SCL) → OLED SCL`, 'FF'); W({ ...bpin(B.i2c.SDA), part: 'board', pin: B.i2c.SDA }, { ...mpin(p, 'SDA'), part: p.id, pin: 'SDA' }, '#2ecc40', 'sig', `${B.i2c.SDA} (SDA) → OLED SDA`, 'FF'); }
    if (p.type === 'joystick') { W({ ...mpin(p, '+5V'), part: p.id, pin: '+5V' }, { ...v3src(nc), part: 'bb', pin: '3V3' }, WCOL.v3, '3V3', `Joystick +5V pin → ${B.logic < 5 ? '3V3 (keeps the analog output inside the 3.3V range)' : '5V'}`, 'MF'); W({ ...mpin(p, 'GND'), part: p.id, pin: 'GND' }, { ...gndAt('top', nc), part: 'bb', pin: 'GND' }, WCOL.gnd, 'GND', 'Joystick GND → GND', 'MF'); }
    if (['oled', 'dht11'].includes(p.type) || (p.type === 'custom' && p.cp && p.cp.v !== 5 && p.side === 'top')) { W({ ...mpin(p, p.type === 'custom' ? (p.pins.find(x => /vcc|3v|vin|\+/i.test(x)) || p.pins[0]) : 'VCC'), part: p.id, pin: 'VCC' }, { ...v3src(nc), part: 'bb', pin: '3V3' }, WCOL.v3, '3V3', `${p.name} VCC → 3V3`, 'MF'); W({ ...mpin(p, p.type === 'custom' ? (p.pins.find(x => /gnd|-/i.test(x)) || p.pins[1]) : 'GND'), part: p.id, pin: 'GND' }, { ...gndAt('top', nc), part: 'bb', pin: 'GND' }, WCOL.gnd, 'GND', `${p.name} GND → GND`, 'MF'); }
    if (p.type === 'relay') { W({ ...mpin(p, 'DC+'), part: p.id, pin: 'VCC' }, { ...v5src(nc), part: 'bb', pin: '5V' }, WCOL.v5, '5V', 'Relay VCC (DC+) → 5V', 'MF'); W({ ...mpin(p, 'DC-'), part: p.id, pin: 'GND' }, { ...gndAt('bot', nc + 1), part: 'bb', pin: 'GND' }, WCOL.gnd, 'GND', 'Relay GND (DC−) → GND', 'MF'); }
    if (p.type === 'atomizer') { const rl = parts.find(q => q.type === 'relay'), k = +p.id.slice(4) || 0;
      const one = rl && (rl.chan || 1) === 1, scr = (rl2, name, ch) => one ? { x: rl2.x + ({ NO: -5, COM: 0, NC: 5 }[name]), z: rl2.z + rl2.l / 2 - 6, y: 13 } : { x: rl2.x - rl2.w / 2 + 12 + ch * ((rl2.w - 14) / Math.max(1, rl2.chan)) + (name === 'NO' ? 3 : -3), z: rl2.z - rl2.l / 2 + 3, y: 9 };
      if (rl && p.press) { const ch = Math.min(k, rl.chan - 1);
        W({ ...scr(rl, 'COM', ch), part: rl.id, pin: 'COM' + (ch + 1) }, { x: p.x + 6, z: p.z + 4, y: 4, part: p.id, pin: 'S1 pad 1' }, '#ff3d7f', 'press', `Relay COM${rl.chan > 1 ? ch + 1 : ''} → diffuser S1 pad 1 (thin wire, soldered)`, 'lead');
        W({ ...scr(rl, 'NO', ch), part: rl.id, pin: 'NO' + (ch + 1) }, { x: p.x + 10, z: p.z + 4, y: 4, part: p.id, pin: 'S1 pad 2' }, '#ffb3cf', 'press', `Relay NO${rl.chan > 1 ? ch + 1 : ''} → diffuser S1 pad 2 (thin wire, soldered; NC stays empty)`, 'lead'); }
      else if (rl) { const ch = Math.min(k, rl.chan - 1), cx = rl.x - rl.w / 2 + 12 + ch * ((rl.w - 14) / Math.max(1, rl.chan)), cz = rl.z - rl.l / 2 + 3;
        W({ ...v5src(nc), part: 'bb', pin: '5V' }, { ...scr(rl, 'COM', ch), part: rl.id, pin: 'COM' + (ch + 1) }, WCOL.v5, '5V', `5V → relay COM${rl.chan > 1 ? ch + 1 : ''} (the switched supply)`, 'MF');
        W({ ...scr(rl, 'NO', ch), part: rl.id, pin: 'NO' + (ch + 1) }, { ...mpin(p, 'VCC'), part: p.id, pin: 'VCC' }, '#ff3d7f', 'mist', `Relay NO${rl.chan > 1 ? ch + 1 : ''} → atomizer driver VCC (on when the relay clicks)`, 'lead'); }
      if (!p.press) W({ ...mpin(p, 'GND'), part: p.id, pin: 'GND' }, { ...gndAt('bot', nc + 2), part: 'bb', pin: 'GND' }, WCOL.gnd, 'GND', 'Atomizer driver GND → GND', 'MF'); }
    if (p.type === 'uln2003') { W({ ...mpin(p, '+'), part: p.id, pin: '+' }, { ...v5src(nc), part: 'bb', pin: '5V' }, WCOL.v5, '5V', 'ULN2003 + → 5V', 'MF'); W({ ...mpin(p, '-'), part: p.id, pin: '−' }, { ...gndAt('bot', nc + 1), part: 'bb', pin: 'GND' }, WCOL.gnd, 'GND', 'ULN2003 − → GND', 'MF'); }
    if (p.type === 'servo') { W({ ...mpin(p, '+'), part: p.id, pin: '+' }, { ...v5src(nc), part: 'bb', pin: '5V' }, WCOL.v5, '5V', 'Servo + (red) → 5V', 'MM'); W({ ...mpin(p, '-'), part: p.id, pin: '−' }, { ...gndAt('bot', nc + 1), part: 'bb', pin: 'GND' }, WCOL.gnd, 'GND', 'Servo − (brown) → GND', 'MM'); }
    if (p.type === 'hcsr04') { W({ ...mpin(p, 'VCC'), part: p.id, pin: 'VCC' }, { ...v5src(nc), part: 'bb', pin: '5V' }, WCOL.v5, '5V', 'HC-SR04 VCC → 5V', 'FF'); W({ ...mpin(p, 'GND'), part: p.id, pin: 'GND' }, { ...gndAt('bot', nc + 1), part: 'bb', pin: 'GND' }, WCOL.gnd, 'GND', 'HC-SR04 GND → GND', 'FF'); }
    if (p.type === 'custom' && p.side === 'bot') { const vp = p.pins.find(x => /vcc|5v|vin|\+/i.test(x)), gp = p.pins.find(x => /gnd|-/i.test(x)); if (vp) W({ ...mpin(p, vp), part: p.id, pin: vp }, { ...(p.cp.v === 5 ? v5src(nc) : v3src(nc)), part: 'bb', pin: p.cp.v === 5 ? '5V' : '3V3' }, p.cp.v === 5 ? WCOL.v5 : WCOL.v3, p.cp.v === 5 ? '5V' : '3V3', `${p.name} ${vp} → ${p.cp.v === 5 ? '5V' : '3V3'}`, 'MF'); if (gp) W({ ...mpin(p, gp), part: p.id, pin: gp }, { ...gndAt('bot', nc + 1), part: 'bb', pin: 'GND' }, WCOL.gnd, 'GND', `${p.name} ${gp} → GND`, 'MF'); }
    if (p.type === 'l298n') {
      const batP = parts.find(q => q.type === 'battery');
      if (batP) { W({ x: batP.x + 10, z: batP.z - 11, y: 12, part: 'bat', pin: '+' }, { ...mpin(p, '12V'), part: p.id, pin: '12V' }, WCOL.vmot, 'VMOT', `Battery + → L298N 12V (motor power)`, 'lead'); W({ x: batP.x + 4, z: batP.z - 11, y: 12, part: 'bat', pin: '−' }, { ...mpin(p, 'GND'), part: p.id, pin: 'GND' }, WCOL.gnd, 'GND', 'Battery − → L298N GND', 'lead'); }
      else W({ ...v5src(nc), part: 'bb', pin: '5V' }, { ...mpin(p, '12V'), part: p.id, pin: '12V' }, WCOL.v5, '5V', 'USB 5V → L298N 12V terminal (weak test power)', 'MM');
      W({ ...mpin(p, 'GND'), part: p.id, pin: 'GND' }, { ...gndAt('bot', nc), part: 'bb', pin: 'GND' }, WCOL.gnd, 'GND', 'L298N GND → board GND (shared ground, essential!)', 'MM');
      if (power === 'battery' && p.id === 'l298n0') W({ ...mpin(p, '5V'), part: p.id, pin: '5V' }, { ...bpin(supply.v5), part: 'board', pin: supply.v5 }, WCOL.v5, '5V', `L298N 5V out → ${supply.v5} (powers the board from the battery)`, 'MF');
    }
  });
  { const batP = parts.find(q => q.type === 'battery'); if (batP && !parts.some(q => q.type === 'l298n')) { W({ x: batP.x + 10, z: batP.z - 11, y: 12, part: 'bat', pin: '+' }, { ...bpin(supply.v5 === '5V' ? 'VIN' : supply.v5), part: 'board', pin: supply.v5 === '5V' ? 'VIN' : supply.v5 }, WCOL.vmot, 'VBAT', `Battery + → ${supply.v5 === '5V' ? 'VIN' : supply.v5} (on-board regulator, 6–12V)`, 'lead'); W({ x: batP.x + 4, z: batP.z - 11, y: 12, part: 'bat', pin: '−' }, { ...gndAt('bot', 0), part: 'bb', pin: 'GND' }, WCOL.gnd, 'GND', 'Battery − → GND', 'lead'); notes.push('The battery feeds the board through VIN: use 6–12V (2×18650 is ideal). Never feed 7V+ into 3V3 or 5V pins.'); } }
  // motors
  parts.filter(p => p.type === 'dcmotor').forEach((p, i) => { const d = parts.find(q => q.id === p.drv); if (!d) return; W({ ...mpin(d, p.out[0]), part: d.id, pin: p.out[0] }, { x: p.x - 3, z: p.z - 10, y: 9, part: p.id, pin: 'M+' }, '#e0302f', 'MOTOR', `${d.name} ${p.out[0]} → ${p.name} +`, 'lead'); W({ ...mpin(d, p.out[1]), part: d.id, pin: p.out[1] }, { x: p.x + 3, z: p.z - 10, y: 9, part: p.id, pin: 'M−' }, '#111111', 'MOTOR', `${d.name} ${p.out[1]} → ${p.name} −`, 'lead'); });
  parts.filter(p => p.type === 'stepper').forEach(p => { const d = parts.find(q => q.id === p.drv); if (d) W({ x: d.x + d.w / 2 - 6, z: d.z + d.l / 2, y: 6, part: d.id, pin: 'socket' }, { x: p.x, z: p.z - 14, y: 8, part: p.id, pin: 'cable' }, '#3d7bff', 'MOTOR', `${p.name} 5-wire plug → ${d.name} socket`, 'cable'); });
  // ---- electrical checks + tips ("best way to build it")
  const led = parts.filter(p => p.type === 'led'); if (led.length) notes.push(`LED resistor: (${B.logic}V − 2V) ÷ 10 mA ≈ ${led[0].res} Ω. Long leg (anode) to the resistor side.`);
  if (B.logic < 5 && parts.some(p => p.type === 'relay')) notes.push('5V relay modules with optocouplers usually switch fine from 3.3V. They are active-LOW: digitalWrite(pin, LOW) = ON. Keep the JD-VCC jumper on.');
  if (parts.some(p => p.type === 'relay')) warns.push('Mains (230V) on the relay\'s COM/NO side is dangerous. Learn with a 5–12V lamp first, keep mains wiring enclosed.');
  if (it.l298n) { notes.push(nospeed ? 'ENA/ENB jumpers stay ON: motors run full speed (frees 2 pins).' : 'Pull the ENA/ENB jumpers off: those pins now control speed with analogWrite().'); notes.push('Keep the L298N 5V-EN jumper on while the battery is ≤ 12V. The L298N drops ~2V, so a 7.4V pack gives the motors ~5V.'); notes.push('Upgrade idea: a TB6612FNG drives 2 motors with almost no voltage loss and runs cooler.'); }
  if (steppers) notes.push('28BYJ-48 tops out around 15 RPM: use the Stepper library at speed 10–15, 2048 steps per turn.');
  if (it.servo && it.servo.n > 1 && power === 'usb') warns.push('More than one servo on USB 5V will brown out the board. Give servos their own 5V supply.');
  if (parts.some(p => p.type === 'battery')) notes.push('Battery − must meet the board GND (the rail). Without a shared ground the signals mean nothing to the driver.');
  if (B === BOARDS.esp8266) notes.push('NodeMCU v3 (wide) covers every hole of one breadboard. That\'s why it sits beside it here, wired with M-F jumpers.');
  if (B === BOARDS.esp8266 && req2.some(r => r.role === 'ana') && req2.filter(r => r.role === 'ana').length > 1) warns.push('The ESP8266 has only one analog input (A0).');
  // build order
  steps.push('Unplug USB and the battery. Build with no power.');
  steps.push(`Place the ${BB.name}${RAILS ? ' and wire the power rails first: GND (black), 3V3 (red)' + (need5 ? ', 5V (orange)' : '') : ''}.`);
  if (bbParts.length) steps.push('Put the small parts on the breadboard (LED long leg toward the resistor).');
  if (parts.some(p => p.side === 'bot' || p.side === 'top')) steps.push('Mount the modules and connect their power + GND to the rails.');
  steps.push(`Run the signal jumpers from the ${B.short}, one pin at a time, ticking them off in the Wiring list.`);
  if (motors || steppers) steps.push('Connect the motors last. Check the battery polarity twice.');
  steps.push('Plug USB in, upload the starter code, open the Serial Monitor at 115200.');
  // BOM
  const bom = {}; const addB = (k, n = 1) => { bom[k] = (bom[k] || 0) + n; };
  parts.forEach(p => { if (p.type === 'breadboard') addB(p.name); else if (p.type === 'led') { addB('LED'); addB(p.res + ' Ω resistor'); } else if (p.type !== 'board') addB(p.name.replace(/ \d+$/, '')); else addB(p.name); });
  const jt = { MF: 0, FF: 0, MM: 0 }; wires.forEach(w => { if (jt[w.kind] != null) jt[w.kind]++; }); Object.entries(jt).forEach(([k, n]) => { if (n) addB(`Jumper ${k[0]}-${k[1]}`, n); });
  // what each part is FOR in this build
  const pinOf = (p, k) => { const r = req2.find(x => x.part === p && (!k || x.pinKey === k)); return r && r.pin ? r.pin : null; };
  parts.forEach(p => { const pin = pinOf(p), at = pin ? ` (on ${pin})` : '';
    p.purpose = ({
      board: `The brain: runs your sketch and drives every pin in this build. ${B.logic}V logic${B === BOARDS.esp8266 || B === BOARDS.esp32 ? ', with Wi-Fi built in' : ''}.`,
      breadboard: 'Holds the small parts and spreads power: each 5-hole column is one connection, the long red/blue rails carry + and GND along the board.',
      led: `Light you control${at}: on/off with digitalWrite, dimmable with analogWrite (PWM). The ${p.res || 150} Ω resistor stops it burning out.`,
      button: `Input${at}: reads LOW while pressed (INPUT_PULLUP), HIGH when released. Use it to trigger anything in your code.`,
      buzzer: `Beeps when its pin${at} goes HIGH: alarms, confirmations, warnings.`,
      pot: `Turnable knob${at}: gives a value from 0 to 1023 with analogRead, so you can dial in speed, brightness or any setting by hand.`,
      l298n: `Motor driver: the board's pins are far too weak for motors, so the L298N switches the battery's power into the motors. IN pins pick the direction, EN pins (PWM) set the speed.`,
      relay: `Electrically-controlled switch: a tiny 3.3V signal flips a real switch that can power lamps, pumps or fans on a separate circuit. Active-LOW.`,
      uln2003: `Stepper driver: switches the 4 coils of the 28BYJ-48 in sequence, so the motor moves in exact steps.`,
      stepper: 'Precise motor: turns in exact steps (2048 per turn) instead of spinning freely. Good for dials, locks, camera sliders.',
      dcmotor: p.fan ? `Fan${p.out ? ' on ' + p.out.join('/') : ''}: blows air. Strength comes from the L298N's EN pin (PWM).` : `Drive motor${p.out ? ' on ' + p.out.join('/') : ''}: spins a wheel. Direction and speed come from the L298N.`,
      servo: `Angle motor${at}: moves to an exact angle (0–180°) and holds it. Steering, flaps, a camera pan.`,
      hcsr04: 'Distance sensor: sends an ultrasonic ping (TRIG) and times the echo (ECHO) to measure 2–400 cm. Obstacle detection.',
      dht11: `Reads temperature and humidity${at} through one data pin.`,
      oled: `Small screen on I2C (${B.i2c.SCL}/${B.i2c.SDA}): show status, speed, sensor values.`,
      joystick: 'Two-axis stick: X and Y as analog values, plus a click button. Natural steering/throttle.',
      battery: `Power source (${p.kind}): ${power === 'battery' ? 'runs the whole build without USB' : 'feeds the motors so USB only has to power the board'}.`,
      atomizer: 'Turns water into cold fog: the disc shakes 113,000 times a second and throws tiny droplets off the wet wick. Distilled water only, never run it dry.',
      custom: (p.cp && p.cp.purpose) || `${p.name}: your own part from the Parts bay${at}.`
    })[p.type] || '';
  });
  if (req.preset === 'aegis') {
    const pp = t => parts.find(p => p.type === t), set = (t, x) => { const p = pp(t); if (p) p.purpose = x; };
    set('board', 'The brain: runs the breathing pattern (in 4 s · hold 4 s · out 6 s) and presses the diffuser\'s button through the relay.');
    set('led', 'Breath rune (D6): brightens for 4 s = breathe in, stays on 4 s = hold, fades for 6 s = breathe out. Long exhales slow your heart rate.');
    set('button', 'Start / stop (D7): press once for a session (fog burst + 5 slow breaths), press again to stop it.');
    set('relay', 'The robot finger (D5, active-LOW): its COM/NO contacts are soldered across the diffuser\'s own button, so a 0.2 s click = one press. The contacts are isolated, so the two circuits never touch electrically.');
    set('atomizer', 'Your desk-diffuser module: driver board + 113 kHz disc on a wet wick, on its own micro-USB power. 1 press = fog on, 2 more presses (colour mode, then off) = fog off. DISTILLED WATER ONLY.');
    set('breadboard', 'Holds the breath LED, its resistor and the button; the bottom + rail carries 5 V for the relay and the fog.');
    for (let i = warns.length - 1; i >= 0; i--) if (/Mains/.test(warns[i])) warns.splice(i, 1);   // only 5 V here
    notes.unshift('Aegis Mist preset: pins match the Aegis code (LED D6 · button D7 · relay D5), so the Code tab is the real Aegis code.');
    notes.push('Power: a 2-port USB power bank. Port 1 → NodeMCU (micro-USB). Port 2 → the diffuser\'s own micro-USB cable. No shared ground needed: the relay contacts are isolated.');
    notes.push('Relay jumper: put it on L (low-level trigger). The code switches the relay with a LOW on IN.');
    notes.push('Start every session with the diffuser OFF (its light off). The code counts presses: on = 1, off = 2. If it ever gets out of step, unplug the diffuser for 2 s and plug it back.');
    notes.push('Fog = distilled water only, fresh each time: no oils, tea or extracts (oil mist and powder inflame the lungs; tea grows bacteria). Aim it away from your face; empty and dry the vial after use.');
    notes.push('Never run the disc dry: the wick must be wet, or the piezo overheats and cracks. Most diffusers also switch off by themselves when the water is gone.');
    notes.push('Scent (optional): a passive charm, 1 drop of peppermint oil on felt in a vented capsule on your collar, away from the fog stream.');
  }
  return { v: 1, q: q0, board: req.board || 'esp8266', bread: bk, power, parts, wires, req: req2.map(r => ({ part: r.part.id, partName: r.part.name, pinKey: r.pinKey, role: r.role, label: r.label, pin: r.pin })), notes, warns, steps, bom, items: it, text: req.text || '' };
}

// ---------------------------------------------------------------- STARTER CODE
function code(d) {
  if (d.q && d.q.preset === 'aegis' && d.board === 'esp8266') return AEGIS_CODE;
  const B = BOARDS[d.board], name = p => B.pinName(p), L = [], S = [], LOOP = [], inc = new Set(), defs = [];
  const def = (label, pin) => { const id = label.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, ''); defs.push(`#define ${id.padEnd(14)} ${/^A\d/.test(pin) ? pin : name(pin)}   // ${pin}`); return id; };
  const R = d.req.filter(r => r.pin);
  const byPart = {}; R.forEach(r => (byPart[r.part] ||= []).push(r));
  d.parts.forEach(p => {
    const rs = byPart[p.id] || [];
    if (p.type === 'led' && rs[0]) { const id = def(rs[0].label, rs[0].pin); S.push(`pinMode(${id}, OUTPUT);`); LOOP.push(`analogWrite(${id}, (millis() / 8) % 256);   // breathe`); }
    if (p.type === 'button' && rs[0]) { const id = def(rs[0].label, rs[0].pin); S.push(`pinMode(${id}, INPUT_PULLUP);   // pressed = LOW`); LOOP.push(`if (digitalRead(${id}) == LOW) Serial.println("${rs[0].label} pressed");`); }
    if (p.type === 'buzzer' && rs[0]) { const id = def('BUZZER', rs[0].pin); S.push(`pinMode(${id}, OUTPUT);`); }
    if (p.type === 'pot' && rs[0]) { const id = def('POT', rs[0].pin); LOOP.push(`int pot = analogRead(${id});   // 0–${B.logic < 5 ? 1023 : 1023}`); }
    if (p.type === 'relay') rs.forEach(r => { const id = def(r.label, r.pin); S.push(`pinMode(${id}, OUTPUT); digitalWrite(${id}, HIGH);   // relay OFF (active-LOW)`); });
    if (p.type === 'l298n') { rs.forEach(r => def(r.label, r.pin)); }
    if (p.type === 'uln2003') { inc.add('#include <Stepper.h>'); const ids = rs.map(r => def(r.label, r.pin)); if (ids.length === 4) { L.push(`Stepper stepper(2048, ${ids[0]}, ${ids[2]}, ${ids[1]}, ${ids[3]});   // IN1, IN3, IN2, IN4 order`); S.push('stepper.setSpeed(12);'); LOOP.push('stepper.step(512);   // quarter turn'); } }
    if (p.type === 'servo' && rs[0]) { inc.add(B === BOARDS.esp32 ? '#include <ESP32Servo.h>' : '#include <Servo.h>'); const id = def(rs[0].label, rs[0].pin); L.push('Servo servo;'); S.push(`servo.attach(${id});`); LOOP.push('servo.write((millis() / 20) % 180);'); }
    if (p.type === 'hcsr04') { const t = def('TRIG', rs.find(r => r.pinKey === 'TRIG').pin), e = def('ECHO', rs.find(r => r.pinKey === 'ECHO').pin); S.push(`pinMode(${t}, OUTPUT); pinMode(${e}, INPUT);`); LOOP.push(`digitalWrite(${t}, LOW); delayMicroseconds(2); digitalWrite(${t}, HIGH); delayMicroseconds(10); digitalWrite(${t}, LOW);`, `float cm = pulseIn(${e}, HIGH, 30000) / 58.0; Serial.println(cm);`); }
    if (p.type === 'joystick') rs.forEach(r => { const id = def(r.label, r.pin); if (r.role === 'in') S.push(`pinMode(${id}, INPUT_PULLUP);`); else LOOP.push(`int ${id.toLowerCase()} = analogRead(${id});`); });
    if (p.type === 'dht11' && rs[0]) { inc.add('#include <DHT.h>'); const id = def('DHT_PIN', rs[0].pin); L.push(`DHT dht(${id}, DHT11);`); S.push('dht.begin();'); LOOP.push('Serial.printf("%.1f C  %.0f %%\\n", dht.readTemperature(), dht.readHumidity());'); }
    if (p.type === 'oled') { inc.add('#include <Wire.h>'); inc.add('#include <Adafruit_GFX.h>'); inc.add('#include <Adafruit_SSD1306.h>'); L.push('Adafruit_SSD1306 oled(128, 64, &Wire, -1);'); S.push('oled.begin(SSD1306_SWITCHCAPVCC, 0x3C); oled.clearDisplay(); oled.setTextColor(WHITE); oled.setCursor(0, 0); oled.println("CERBERUS ONLINE"); oled.display();'); }
    if (p.type === 'custom') rs.forEach(r => { const id = def(r.label, r.pin); S.push(`pinMode(${id}, ${r.role === 'in' ? 'INPUT' : 'OUTPUT'});`); });
  });
  const motors = d.parts.filter(p => p.type === 'dcmotor');
  if (motors.length) { L.push('', '// dir: 1 forward, -1 back, 0 stop · speed 0–255', 'void motor(int en, int a, int b, int dir, int speed) {', '  digitalWrite(a, dir > 0); digitalWrite(b, dir < 0);', '  if (en >= 0) analogWrite(en, speed);', '}');
    motors.forEach((m, i) => { const n = i + 1, en = d.req.find(r => r.label === `M${n} speed`), a = d.req.find(r => r.label === `M${n} dir A`), b = d.req.find(r => r.label === `M${n} dir B`); if (!a || !b) return; const A = a.label.toUpperCase().replace(/[^A-Z0-9]+/g, '_'), Bb = b.label.toUpperCase().replace(/[^A-Z0-9]+/g, '_'), E = en ? en.label.toUpperCase().replace(/[^A-Z0-9]+/g, '_') : '-1';
      S.push(`pinMode(${A}, OUTPUT); pinMode(${Bb}, OUTPUT);${en ? ` pinMode(${E}, OUTPUT);` : ''}`); LOOP.push(`motor(${E}, ${A}, ${Bb}, 1, 200);   // M${n} forward`); }); }
  return [`// ${d.parts.find(p => p.type === 'board').name} · generated by CERBERUS circuit engine`, `// ${d.text || ''}`.trimEnd(), ...[...inc], '', ...defs, '', ...L, '', 'void setup() {', '  Serial.begin(115200);', ...(d.board === 'esp8266' ? ['  analogWriteRange(255);   // same 0–255 PWM range on every core version'] : []), ...S.map(x => '  ' + x), '}', '', 'void loop() {', ...LOOP.map(x => '  ' + x), '  delay(20);', '}', ''].join('\n');
}


// ---------------------------------------------------------------- FOLLOW-UPS: change the design you already have
// returns { q, said } (new request + what changed) or null when the sentence isn't an edit
function edit(d, text) {
  const t = ' ' + String(text).toLowerCase().replace(/[,.;!?]/g, ' ').replace(/\s+/g, ' ') + ' ', q = JSON.parse(JSON.stringify(d.q)), said = [];
  const items = q.items, P2 = allParts(), found = parse(text).items;
  const partWords = Object.keys(found).filter(k => P2[k]);
  // power source
  if (/(battery|batteries|18650|pack).*(power|run|feed|supply|drive)s?.*(nodemcu|board|esp|everything|all|both|it|whole)|(power|run|feed|supply).*(nodemcu|board|esp|everything|whole thing).*(battery|batteries|pack)|battery only|portable|no usb|untether/.test(t)) { items.power = 'battery'; if (!items.battery) items.battery = { n: 1, kind: '2×18650 (7.4V)' }; said.push('the battery now powers the board too'); }
  else if (/\busb only\b|power (it )?from usb|no battery|remove the battery/.test(t)) { items.power = 'usb'; delete items.battery; said.push('USB power only'); }
  else if (/usb (and|\+|plus) battery|battery for (the )?motors/.test(t)) { items.power = 'usb+bat'; said.push('USB for the board, battery for the motors'); }
  // board / breadboard / speed
  const nb = /(use|switch to|change to|swap to|instead|with an?|on an?)\b.*\b(esp32|esp 32)\b/.test(t) ? 'esp32' : /(use|switch to|change to|instead)\b.*\b(uno|arduino)\b/.test(t) ? 'uno' : /(use|switch to|change to|instead)\b.*\b(esp8266|nodemcu|8266)\b/.test(t) ? 'esp8266' : null;
  if (nb && nb !== q.board) { q.board = nb; said.push('switched to ' + BOARDS[nb].name); }
  const nbb = /(mini|small|tiny) breadboard/.test(t) ? 'mini' : /(half|medium) breadboard/.test(t) ? 'half' : /(full|big|large|long) breadboard/.test(t) ? 'full' : null;
  if (nbb) { q.bread = nbb; said.push(BREAD[nbb].name); }
  if (/full speed|no speed control|without speed/.test(t)) { items.nospeed = 1; said.push('motors at full speed (2 pins freed)'); }
  if (/speed control|control (the )?speed|pwm speed/.test(t) && items.nospeed) { delete items.nospeed; said.push('speed control back on'); }
  // remove
  const rm = t.match(/\b(remove|delete|drop|without|no more|get rid of|take out|take off|minus)\b(.*)/);
  if (rm) { const r = parse(rm[2]).items; Object.keys(r).filter(k => P2[k]).forEach(k => { const n = r[k].n, explicit = /\d/.test(rm[2]); if (items[k]) { if (explicit && items[k].n > n) { items[k].n -= n; said.push(`${n} fewer ${P2[k].name}`); } else { delete items[k]; said.push('removed ' + P2[k].name); } } }); }
  // add (anything named that isn't being removed); "replace X with Y"
  const rp = t.match(/\breplace (?:the )?(.+?) with (?:an? )?(.+)/);
  if (rp) { const a = parse(rp[1]).items, b = parse(rp[2]).items; Object.keys(a).forEach(k => { delete items[k]; }); Object.entries(b).forEach(([k, v]) => { if (P2[k]) items[k] = v; }); said.push('replaced'); }
  else if (!rm && partWords.length && /\b(add|also|plus|include|put|attach|with|and|another|more|extra|give it|needs?|want)\b/.test(t)) partWords.forEach(k => { const n = found[k].n || 1; if (k === 'battery' && items.battery) return; if (k === 'relay') { items.relay = Object.assign(items.relay || { n: 0 }, { chan: found.relay.chan || (items.relay && items.relay.chan) || 1 }); items.relay.n = Math.max(1, items.relay.n || 0); said.push(`${items.relay.chan}-channel relay`); return; } items[k] = { n: (/\bmore|another|extra|also|add\b/.test(t) && items[k] ? items[k].n : 0) + n }; if (k === 'battery') items[k].kind = found.battery.kind; said.push(`+${n} ${P2[k].name}`); });
  if (!said.length) return null;
  q.text = (d.q.text || '') + ' · ' + String(text).trim();
  return { q, said };
}
const redesign = (q, opts) => design({ board: q.board, bread: q.bread, items: JSON.parse(JSON.stringify(q.items)), text: q.text, pins: q.pins || null, preset: q.preset || null }, opts || {});

// ---------------------------------------------------------------- WIRELESS: turn any design into a remote-controlled system (ESP-NOW)
// names, labels and purposes for the wireless remote/car (also re-applied after every edit)
function dressRemote(remote) {
  const names = ['FWD', 'BACK', 'LEFT', 'RIGHT']; let bi = 0;
  remote.req.forEach(r => { if (/^BTN/.test(r.label)) r.label = names[bi++] || r.label; if (/^LED/.test(r.label)) r.label = 'LINK LED'; if (r.label === 'POT') r.label = 'SPEED'; });
  remote.wires.forEach(w => { let k = 0; w.label = w.label.replace(/button \(INPUT_PULLUP\)/, () => 'button'); });
  remote.parts.filter(p => p.type === 'button').forEach((p, i) => { p.name = names[i] + ' button'; p.purpose = { FWD: 'Hold to drive forward. Combine with LEFT/RIGHT to curve.', BACK: 'Hold to reverse.', LEFT: 'Hold to turn left: the left wheel slows/reverses while the right keeps going (tank steering).', RIGHT: 'Hold to turn right: the right wheel slows/reverses while the left keeps going.' }[names[i]] || p.purpose; });
  remote.parts.forEach(p => { if (p.type === 'pot') p.purpose = 'Speed knob: sets how fast the car drives (turn left = slow ~30%, right = full speed). Read on A0 and sent with every command.'; if (p.type === 'led') p.purpose = 'Link light: blinks while the remote is sending, so you know it\'s alive.'; if (p.type === 'board') p.purpose = 'Remote brain: reads your buttons and knob 25× a second and radios them to the car over ESP-NOW.'; if (p.type === 'battery') p.purpose = 'Powers the remote through VIN, so you can hold it anywhere (no cable).'; });
  return remote;
}
function dressCar(car) {
  car.parts.forEach(p => { if (p.type === 'board') p.purpose = 'Car brain: listens for the remote over ESP-NOW and turns the commands into motor speeds. Stops the car if the signal is lost for 300 ms.'; if (p.type === 'dcmotor') p.purpose = (p.id === 'motor0' ? 'Left' : 'Right') + ' wheel motor. Driving both = straight, one faster = turn.'; if (p.type === 'battery') p.purpose = 'Powers the motors through the L298N, and the board through the L298N\'s 5V output: no USB cable, the car is free to drive.'; });
  return car;
}
function rc(carQ, wantJoy) {
  const cq = JSON.parse(JSON.stringify(carQ || { board: 'esp8266', items: {} })); const it = cq.items;
  if (!it.dcmotor && !it.stepper && !it.servo && !it.relay) it.dcmotor = { n: 2 };
  if (it.dcmotor && !it.battery) it.battery = { n: 1, kind: '2×18650 (7.4V)' }; it.power = 'battery';
  cq.text = (cq.text || 'rc car') + ' · wireless receiver';
  const car = redesign(cq); car.role = 'car'; car.name = 'Receiver (' + (it.dcmotor ? 'car' : 'device') + ')';
  const joy = wantJoy && cq.board === 'esp32';
  const rq = { board: cq.board, bread: 'half', items: joy ? { joystick: { n: 1 }, led: { n: 1 }, battery: { n: 1, kind: '2×18650 (7.4V)' }, power: 'battery' } : { button: { n: 4 }, pot: { n: 1 }, led: { n: 1 }, battery: { n: 1, kind: '2×18650 (7.4V)' }, power: 'battery' }, text: 'wireless remote' };
  const remote = redesign(rq); remote.role = 'remote'; remote.name = 'Remote (controller)';
  dressRemote(remote); dressCar(car);
  remote.notes.unshift('ESP-NOW: the two boards talk directly (no router, ~100 m outdoors, ~5 ms lag). Flash the car first, copy the MAC it prints, paste it into the remote sketch.');
  if (wantJoy && !joy) remote.notes.unshift('Joystick needs 2 analog pins; the ESP8266 has one. Your remote uses 4 buttons + a speed knob instead (or switch the remote to an ESP32).');
  car.notes.unshift('Failsafe built in: if the remote goes quiet for 300 ms, the car stops.');
  return { system: 1, car, remote, board: cq.board, text: carQ && carQ.text ? carQ.text + ' · wireless' : 'wireless rc car' };
}
function rcCode(sys, which) {
  const B = BOARDS[sys.car.board], esp32 = sys.car.board === 'esp32', id = l => l.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, ''), pin = p => /^A\d/.test(p) ? p : B.pinName(p);
  const head = esp32 ? '#include <WiFi.h>\n#include <esp_now.h>' : '#include <ESP8266WiFi.h>\n#include <espnow.h>';
  const struct = 'struct Cmd { int8_t x; int8_t y; uint8_t speed; uint8_t seq; };   // what the remote sends';
  if (which === 'remote') {
    const R = sys.remote.req.filter(r => r.pin), defs = R.map(r => `#define ${id(r.label).padEnd(10)} ${pin(r.pin)}   // ${r.pin}`).join('\n'), has = l => R.some(r => r.label === l);
    return `// REMOTE · ${B.name} · generated by CERBERUS\n${head}\n\n${defs}\n\nuint8_t CAR_MAC[] = { 0x00, 0x00, 0x00, 0x00, 0x00, 0x00 };   // ← paste the MAC the car prints on boot\n${struct}\nCmd cmd;\n\nvoid setup() {\n  Serial.begin(115200);\n${['FWD', 'BACK', 'LEFT', 'RIGHT', 'JOY_BTN'].filter(has).map(l => `  pinMode(${l}, INPUT_PULLUP);`).join('\n')}\n${has('LINK LED') ? '  pinMode(LINK_LED, OUTPUT);\n' : ''}  WiFi.mode(WIFI_STA);\n${esp32 ? '  esp_now_init();\n  esp_now_peer_info_t peer = {}; memcpy(peer.peer_addr, CAR_MAC, 6); peer.channel = 0; peer.encrypt = false; esp_now_add_peer(&peer);' : '  esp_now_init();\n  esp_now_set_self_role(ESP_NOW_ROLE_CONTROLLER);\n  esp_now_add_peer(CAR_MAC, ESP_NOW_ROLE_SLAVE, 1, NULL, 0);'}\n}\n\nvoid loop() {\n${has('JOY X') ? '  cmd.x = map(analogRead(JOY_X), 0, 4095, -100, 100);\n  cmd.y = map(analogRead(JOY_Y), 0, 4095, 100, -100);\n' : '  cmd.y = !digitalRead(FWD) ? 100 : !digitalRead(BACK) ? -100 : 0;\n  cmd.x = !digitalRead(LEFT) ? -100 : !digitalRead(RIGHT) ? 100 : 0;\n'}  cmd.speed = ${has('SPEED') ? 'map(analogRead(SPEED), 0, 1023, 80, 255)' : '255'};\n  cmd.seq++;\n  esp_now_send(CAR_MAC, (uint8_t *)&cmd, sizeof(cmd));\n${has('LINK LED') ? '  digitalWrite(LINK_LED, (millis() / 250) % 2);   // blinks while sending\n' : ''}  delay(40);   // 25 commands per second\n}\n`;
  }
  const R = sys.car.req.filter(r => r.pin), defs = R.map(r => `#define ${id(r.label).padEnd(12)} ${pin(r.pin)}   // ${r.pin}`).join('\n'), M = n => ({ en: R.find(r => r.label === `M${n} speed`), a: R.find(r => r.label === `M${n} dir A`), b: R.find(r => r.label === `M${n} dir B`) });
  const m1 = M(1), m2 = M(2), en = x => x ? id(x.label) : '-1';
  return `// RECEIVER (car) · ${B.name} · generated by CERBERUS\n${head}\n\n${defs}\n\n${struct}\nvolatile Cmd cmd;\nvolatile unsigned long lastRx = 0;\n\n${esp32 ? 'void onRecv(const esp_now_recv_info_t *info, const uint8_t *data, int len) {' : 'void onRecv(uint8_t *mac, uint8_t *data, uint8_t len) {'}\n  if (len == sizeof(Cmd)) { memcpy((void *)&cmd, data, sizeof(Cmd)); lastRx = millis(); }\n}\n\n// dir: speed -255..255\nvoid motor(int en, int a, int b, int s) {\n  digitalWrite(a, s > 0); digitalWrite(b, s < 0);\n  if (en >= 0) analogWrite(en, abs(s));\n}\n\nvoid setup() {\n  Serial.begin(115200);\n${esp32 ? '' : '  analogWriteRange(255);\n'}${R.map(r => `  pinMode(${id(r.label)}, OUTPUT);`).join('\n')}\n  WiFi.mode(WIFI_STA);\n  Serial.print("CAR MAC: "); Serial.println(WiFi.macAddress());   // copy this into the remote sketch\n  esp_now_init();\n${esp32 ? '' : '  esp_now_set_self_role(ESP_NOW_ROLE_SLAVE);\n'}  esp_now_register_recv_cb(onRecv);\n}\n\nvoid loop() {\n  if (millis() - lastRx > 300) {   // failsafe: lost the remote → stop\n${m1.a ? `    motor(${en(m1.en)}, ${id(m1.a.label)}, ${id(m1.b.label)}, 0);\n` : ''}${m2.a ? `    motor(${en(m2.en)}, ${id(m2.a.label)}, ${id(m2.b.label)}, 0);\n` : ''}    return;\n  }\n  int y = cmd.y, x = cmd.x, s = cmd.speed;\n  int left  = constrain((y + x) * s / 100, -255, 255);   // tank-style mixing\n  int right = constrain((y - x) * s / 100, -255, 255);\n${m1.a ? `  motor(${en(m1.en)}, ${id(m1.a.label)}, ${id(m1.b.label)}, left);    // M1 = left wheel\n` : ''}${m2.a ? `  motor(${en(m2.en)}, ${id(m2.a.label)}, ${id(m2.b.label)}, right);   // M2 = right wheel\n` : ''}}\n`;
}

LW.circuit = { BOARDS, BREAD, PARTS, allParts, parse, design, code, WCOL, edit, redesign, rc, rcCode, dressRemote, dressCar, build: (text, opts = {}) => { const q = parse(text); const d = design(Object.assign({ board: q.board || opts.board || 'esp8266', bread: q.bread || opts.bread, items: Object.assign(q.items, opts.power ? { power: opts.power } : {}), text, pins: q.pins || null, preset: q.preset || null }), opts); return d; } };
}
