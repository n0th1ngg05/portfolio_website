// Every word, link and date on the site lives in this file.

export type Side = 'engineer' | 'creator'
export type Link = { label: string; href: string }

export const person = {
  first: 'Humza',
  last: 'Ahmad',
  email: 'humza.ahmad8420@gmail.com',
  phone: '+91 82402 53854',
  phoneHref: 'tel:+918240253854',
  whatsapp: 'https://wa.me/918240253854',
  linkedin: 'https://www.linkedin.com/in/humza-ahmad-n0th1ng/',
  github: 'https://github.com/n0th1ngg05',
  instagram: 'https://www.instagram.com/itz__hu_mz.a_a',
  resume: '/Humza_Ahmad_Resume.pdf',
  studio: 'https://nothingstudios.co.in',
}

export const hero: Record<Side, string> = {
  engineer:
    'I build AI systems end to end, from a self‑hosted LLM platform spread across several machines to the ESP32 console on my desk.',
  creator:
    'I make the visuals behind live events: promo films, LED walls and aftermovies, run from the console while the show is on.',
}

export const now =
  'Final-year computer science at Amity University Kolkata, software engineer trainee at Techno Exponent, founder of n0th1ng Studios.'

export type ProjectId = 'ai' | 'citiflow' | 'view' | 'bitmesh' | 'kontrol'
export type Project = {
  id: ProjectId
  name: string
  what: string
  body: string[]
  stack: string
  status?: string
  links: Link[]
}

export const projects: Project[] = [
  {
    id: 'ai',
    name: 'n0th1ng AI',
    what: 'An AI workstation that runs entirely on your own machines',
    body: [
      'One master server handles state, search over your documents and job routing. Stateless workers take the heavy lifting: speech, vision, documents, images and video.',
      'Transcripts, model output and synthesised voice stream back at the same time over one live connection. A coding agent plans, writes and checks longer jobs by itself.',
    ],
    stack: 'React, TypeScript, Node.js, Hono, tRPC, Drizzle, WebSockets, Python, ComfyUI',
    links: [
      { label: 'Open the app (sign-in needed)', href: 'https://ai.nothingstudios.co.in' },
      { label: 'Code on GitHub', href: 'https://github.com/n0th1ngg05/n0th1ng-ai' },
    ],
  },
  {
    id: 'citiflow',
    name: 'CitiFlow',
    what: 'Traffic lights that look at the road before they change',
    body: [
      'I led a team of four for Smart India Hackathon. A custom-trained YOLOv8 model reads queue length, speed and density from live cameras, and fuzzy logic sets how long each green lasts.',
      'Emergency vehicles get the junction cleared ahead of them. In simulation it cut peak congestion by 30–40%.',
    ],
    stack: 'Python, YOLOv8, OpenCV, Flask, fuzzy logic, ESP32',
    links: [
      { label: 'Open the dashboard', href: 'https://citiflow.netlify.app' },
      { label: 'Code on GitHub', href: 'https://github.com/n0th1ngg05/citiflow' },
    ],
  },
  {
    id: 'view',
    name: 'V.I.E.W',
    what: 'A border surveillance console that watches every feed at once',
    body: [
      'Built with Team RootError for Smart India Hackathon. It detects people and vehicles across many camera feeds and raises an alert when someone crosses a virtual fence.',
      'To fit several feeds on one laptop GPU, frames take turns: one looks for people, the next for vehicles, the third lets the GPU rest.',
    ],
    stack: 'Python, FastAPI, PyTorch, YOLO, OpenCV, TypeScript, Hono, Socket.IO',
    links: [{ label: 'Code on GitHub', href: 'https://github.com/n0th1ngg05/Border-Surveilance-AI' }],
  },
  {
    id: 'bitmesh',
    name: 'BIT-Mesh',
    what: 'Payments that keep working when the server goes down',
    body: [
      'A year-long research project with my team. While the central server is reachable, it settles transactions. When it drops, nearby nodes form a local pool, elect validators and keep a shared ledger.',
      'Once the server returns, each pool syncs and reconciles what happened offline.',
    ],
    stack: 'Rust, Python, PostgreSQL, React, TypeScript, ESP32 with LoRa',
    status: 'In development',
    links: [
      { label: 'Backend on GitHub', href: 'https://github.com/n0th1ngg05/BIT-Mesh_backend' },
      { label: 'Dashboard on GitHub', href: 'https://github.com/n0th1ngg05/BIT-Mesh_frontend' },
    ],
  },
  {
    id: 'kontrol',
    name: 'KontrolPanel',
    what: 'An ESP32 desk console in a 3D‑printed case',
    body: [
      'Three small screens show the weather, my laptop’s vitals and whatever is playing. A Python script on the laptop finds the console over Wi-Fi and feeds it live.',
      'The buttons control the app you can hear, the lights show load at a glance, and the fan follows the temperature or the knob.',
    ],
    stack: 'ESP32, Arduino C++, Python, U8g2, Wi-Fi',
    links: [],
  },
]

/** Fields, named the way job posts name them, each with what he has actually used in it. Two columns on wide screens, read across. */
export const skills: { field: string; with: string }[] = [
  { field: 'Generative AI', with: 'LLM applications, RAG, LangChain, Ollama, OpenRouter, image and video generation with ComfyUI' },
  { field: 'Agentic AI', with: 'Autonomous coding agents, tool calling, intent routing, multi‑step workflows' },
  { field: 'Computer Vision and Machine Learning', with: 'YOLOv8 custom training, OpenCV, PyTorch, vision-language models, OCR, fuzzy logic' },
  { field: 'Voice AI', with: 'Speech to text and text to speech with Whisper, Kokoro, XTTS and Piper, streamed live' },
  { field: 'Full-Stack Development', with: 'React, TypeScript, Node.js, Hono, tRPC, Python, Flask, FastAPI, REST, WebSockets' },
  { field: 'Distributed Systems', with: 'Master and worker clusters, job queues, multi-GPU inference, peer‑to‑peer mesh, blockchain ledgers' },
  { field: 'Embedded Systems and IoT', with: 'ESP32, Arduino C++, LoRa, Wi-Fi devices, sensors, OLED displays, WLED' },
  { field: 'Electronics and PCB Design', with: 'KiCad, circuit prototyping, PWM fan control, addressable LEDs, power supplies' },
  { field: 'Rapid Prototyping and DIY', with: '3D-printed enclosures, breadboard builds, hardware teardowns, desk gadgets' },
  { field: 'Cloud, DevOps and Security', with: 'Docker, Linux, Cloudflare, Netlify, PostgreSQL, Supabase, networking, access control' },
  { field: 'Creative Technology', with: 'Live LED visuals, video production, DaVinci Resolve, Resolume Arena, Blender, Photoshop, Illustrator' },
  { field: 'Programming Languages', with: 'Python, TypeScript, JavaScript, C++, Java, Rust, SQL' },
]

/** The LED wall. `word` is what lights up; each cue has its own animation in LedWall.tsx, in this order. */
export type Cue = { id: string; word: string; name: string; title: string; body: string }
export const cues: Cue[] = [
  {
    id: 'lights',
    word: 'LIGHTS',
    name: 'Lights',
    title: 'LED walls and live visuals',
    body: 'I design what plays on the wall, then run the console while the show is on, in sync with the music and stage cues.',
  },
  {
    id: 'camera',
    word: 'CAMERA',
    name: 'Camera',
    title: 'Promo films and teasers',
    body: 'Announcements, teasers and sponsor reels, directed and edited before the doors open.',
  },
  {
    id: 'action',
    word: 'ACTION',
    name: 'Action',
    title: 'Stage animation',
    body: 'Surface-tracked graphics that fit the stage itself, timed to each performance.',
  },
  {
    id: 'replay',
    word: 'REPLAY',
    name: 'Replay',
    title: 'Aftermovies',
    body: 'The whole event retold in a few minutes, from raw footage to final delivery.',
  },
]

export const studio = {
  name: 'n0th1ng Studios',
  line: 'You imagine, we render.',
  body: 'I founded the studio in July 2025. We take on event visuals, films, branding and websites for fests, schools, creators and brands.',
  views: '500K+ views across aftermovies, social campaigns and live visuals',
  tools: 'DaVinci Resolve Studio, Resolume Arena, Photoshop, Illustrator, Blender',
}

// Months are written as year + month / 12 by ym(). `end: null` means ongoing.
export const ym = (year: number, month: number) => year + (month - 1) / 12

export type Clip = {
  id: string
  track: 'Study' | 'Work' | 'Studio' | 'Events' | 'Projects'
  row?: number
  name: string
  short?: string
  start: number
  end: number | null
  dates: string
  detail: string
}
export const clips: Clip[] = [
  { id: 'btech', track: 'Study', name: 'B.Tech Computer Science, Amity University Kolkata', start: ym(2023, 8), end: null, dates: '2023 to 2027', detail: 'Computer science and engineering, now in the final year.' },
  { id: 'atverts', track: 'Work', name: 'Atverts Production', start: ym(2024, 1), end: ym(2025, 8), dates: 'January 2024 to July 2025', detail: 'Senior post-production specialist. On-stage visuals, event planning and live execution, from raw footage to final delivery.' },
  { id: 'euphoria', track: 'Work', name: 'Euphoria GenX', short: 'Euphoria', start: ym(2026, 7), end: ym(2026, 10), dates: 'July to September 2026', detail: 'IT trainee. Applied AI with LangChain and retrieval-augmented generation.' },
  { id: 'techno', track: 'Work', name: 'Techno Exponent', short: 'Techno', start: ym(2026, 10), end: null, dates: 'October 2026 to now', detail: 'Software engineer trainee. Backend architecture, APIs and AI features.' },
  { id: 'studio', track: 'Studio', name: 'n0th1ng Studios', start: ym(2025, 7), end: null, dates: 'July 2025 to now', detail: 'Founder. Creative direction, planning and clients for a multimedia and event production studio.' },
  { id: 'ami24', track: 'Events', name: 'Amiphoria 2024', start: ym(2023, 12), end: ym(2024, 4), dates: 'December 2023 to March 2024', detail: 'Head of video. Three days of live LED visuals, promos and the aftermovie.' },
  { id: 'fest24', track: 'Events', name: 'Festhoma 2024', start: ym(2024, 6), end: ym(2024, 11), dates: 'June to October 2024', detail: 'Event video lead at St. Thomas’ School, Kidderpore.' },
  { id: 'ami25', track: 'Events', name: 'Amiphoria 2025', short: 'Amiphoria', start: ym(2025, 1), end: ym(2025, 4), dates: 'January to March 2025', detail: 'Video production head and console manager.' },
  { id: 'aicssyc', track: 'Events', name: 'AICSSYC 2025', short: 'AICSS', start: ym(2025, 9), end: ym(2025, 11), dates: 'September to October 2025', detail: 'Event manager for the IEEE Computer Society student congress.' },
  { id: 'auktave', track: 'Events', name: 'AUKTAVE 2026', start: ym(2026, 3), end: ym(2026, 7), dates: 'March to June 2026', detail: 'Core lead for the university’s tech fest.' },
  { id: 'ieee', track: 'Events', row: 1, name: 'IEEE webmaster', start: ym(2026, 2), end: ym(2026, 8), dates: 'February to July 2026', detail: 'Built and ran the website of the IEEE student branch at Amity University Kolkata.' },
  { id: 'citi', track: 'Projects', name: 'CitiFlow', start: ym(2025, 9), end: null, dates: 'September 2025 to now', detail: 'Adaptive traffic management for Smart India Hackathon. Team lead.' },
  { id: 'nai', track: 'Projects', row: 1, name: 'n0th1ng AI', start: ym(2026, 5), end: null, dates: 'May 2026 to now', detail: 'Self-hosted, distributed AI platform.' },
]
