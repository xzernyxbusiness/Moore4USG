/* Shared helpers and content used by several pages. */
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
export const MOD = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? "\u2318" : "Ctrl";
export const PDF_URL = "/reading-room/AccessibilityAtlas-Report-on-Angola.pdf";

export function dlJSON(name, obj) {
  const b = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" }), a = document.createElement("a");
  a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
export function copyText(t) {
  try { navigator.clipboard.writeText(t); } catch (e) { const a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand("copy"); } catch (_) {} a.remove(); }
}
export function hash7(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(16).padStart(8, "0").slice(0, 7); }

/* ---- pdf.js (loaded from cdnjs on demand) ---- */
const PDFJS_VER = "3.11.174", CDN = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VER}/`;
let pdfjsReady = null, workerMode = "blob", pdfDoc = null;
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error("script")); document.head.appendChild(s); }); }
async function setupWorker(mode) {
  const url = CDN + "pdf.worker.min.js";
  if (mode === "blob") { try { const t = await (await fetch(url)).text(); pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([t], { type: "text/javascript" })); } catch { pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([`importScripts("${url}");`], { type: "text/javascript" })); } }
  else pdfjsLib.GlobalWorkerOptions.workerSrc = url;
}
export function ensurePdfjs() { if (!pdfjsReady) pdfjsReady = loadScript(CDN + "pdf.min.js").then(() => setupWorker(workerMode)); return pdfjsReady; }
export async function getPdf() {
  if (pdfDoc) return pdfDoc; await ensurePdfjs();
  try { return pdfDoc = await pdfjsLib.getDocument({ url: PDF_URL }).promise; }
  catch (e) { if (workerMode === "blob") { workerMode = "cdn"; await setupWorker("cdn"); return pdfDoc = await pdfjsLib.getDocument({ url: PDF_URL }).promise; } throw e; }
}

/* ---- content used by the reading room and the terminal ---- */
export const FIGS = [
  { n:'9.7% and 4.9%', l:'of public and private entities surveyed in Luanda met the disability job quota', p:3 },
  { n:'79.7%', l:'of employment in Angola is informal', p:4 },
  { n:'36,341', l:'cholera cases in 2025, with 895 deaths, across 18 of 21 provinces', p:5 },
  { n:'34.6%', l:'of households have access to basic sanitation', p:5 },
  { n:'6.3%', l:'of the 2026 state budget goes to health, against a 15% African Union target', p:6 },
  { n:'6,151', l:'amputations in 2024, about 98% not mine-related (authors\u2019 calculation)', p:8 }
];
export const SECTIONS = [
  { n:'Introduction', p:2 }, { n:'Work and quotas', p:2 }, { n:'Emergency response and WASH', p:5 }, { n:'Assistive aids', p:7 }, { n:'Conclusion', p:9 }
];
export const ASKS = [
  { q:'What will Angola do when employers fail to fill disabled workers\u2019 quotas, and how will it include workers with disabilities in its plan to move to the formal economy?', p:4 },
  { q:'How will Angola recognize the disproportionate impact on persons with disabilities as it expands water, sanitation, and hygiene initiatives?', p:7 },
  { q:'What is Angola doing to build a unified national needs assessment and referral directory across health, social affairs, mine action, and veterans\u2019 bodies, and to report annual figures on assistive devices?', p:9 }
];
export const RECS = [
  { q:'Publicize and enforce the job quotas in Presidential Decree 12/16, including the daily fine for private-sector noncompliance, and monitor compliance in all 21 provinces with published data.', p:4 },
  { q:'Publish province-level assessments of water point and household sanitation access, broken down by ability, gender, and age; apply universal design in public WASH; and plan public water services that meet WHO standards.', p:7 },
  { q:'Publish assistive device-use data alongside amputation and device-provision reporting, and adopt the 2023 CRPD Committee recommendations on tax and customs exemptions and local manufacturing.', p:9 }
];
export const ABSTRACT = 'Between 2016 and 2023 the University of Chicago recorded 581 reports of sexual violence, dating violence, and stalking, yet in 2022 only 6 of 70 reports were formally pursued, and past sanctions have drawn sustained criticism from students. This project asks what the process of developing sexual assault policy looks like on campus, what role Undergraduate Student Government and the student body play in enforcing and maintaining it, and how effective that policy is in building a safe and inclusive campus. It draws on university disciplinary records and annual reports, student government proceedings, press coverage, and the author\u2019s participation as a College Council voting member, to trace how the fall 2026 \u201cWe Are Jane Doe\u201d letter and a December 2026 resolution on mandatory sanctions were written, justified, and passed, and how national events, notably the Cornell case, shaped them. Policy-making is read through public policy, gender studies, ethics, and history, with attention to Title IX, the Clery Act, FERPA, Illinois law, and procedural fairness. Early analysis finds a mutual relationship among media attention, advocacy, criticism, and collaboration. Planned interviews and campus polling will test how effective proposed reforms would be, with confidentiality protections for survivors.';
export const REPORTS_PER_YEAR = [[2016,22],[2017,101],[2018,97],[2019,82],[2020,59],[2021,84],[2022,70],[2023,66]];
export const LENSES = [
  { t:'Public policy', b:'<p>How institutions create and enforce policy, and what makes policy effective and practical. Any proposal has to fit the rules it sits within:</p><ul><li><b>Title IX</b>, the 1972 federal civil rights law against sex-based discrimination in education.</li><li><b>The Clery Act</b>, requiring colleges to disclose campus crime statistics and safety policies.</li><li><b>FERPA</b>, protecting the privacy of student education records.</li><li><b>110 ILCS 155</b>, Illinois law on consent definitions, protective measures, reporting options, and annual reporting.</li><li><b>Procedural fairness</b>, including impartial decision-makers, equal opportunity to be heard, and access to appeals.</li></ul>' },
  { t:'Gender studies', b:'<p>Understanding consent, relational power dynamics, and the harm of victim blaming is essential to writing policy that supports survivors and holds the right people accountable.</p><ul><li><b>Power dynamics</b> shape how misconduct happens and how it is handled.</li><li><b>Consent</b> needs a clear definition for decisions to be consistent.</li><li><b>Victim blaming</b> must be avoided in both policy and proceedings.</li></ul>' },
  { t:'Ethics', b:'<p>Fair courts and fair procedures are inseparable from good policy.</p><ul><li><b>Autonomy</b>: bodily autonomy and individual rights.</li><li><b>Justice and legal ethics</b>: recognizing injustice and providing proper measures to bring justice.</li></ul>' },
  { t:'History', b:'<p>Past university procedure sets precedent and reveals patterns, especially when sanctions in sexual assault cases are compared with other offenses. Procedure at other institutions shows what works, what fails, and what may not transfer.</p><p>A guiding question: is expulsion an objectively just sanction for sexual assault, and should it be the standard everywhere?</p>' }
];
export const DEMANDS = [
  ['Mandatory minimum consequences','Establish mandatory minimum consequences for those found responsible for sexual violence.'],
  ['Mandatory comprehensive sexual education course','Hire student-approved, third-party curriculum developers and facilitators to design a mandatory in-person course for first-year and transfer students, and to recommend further prevention and education strategies.'],
  ['Third-party audit of university practices','Hire a student-approved, third-party team to audit the police department\u2019s practices, the Title IX office\u2019s practices, and student conduct related to sexual violence, with findings released to the public without prior university review.'],
  ['Meet with community members and commit to ongoing meetings','Meet with students, faculty, and staff by December 4, and commit to continuing meetings to address progress and future action.']
];

