# Kit 1, Step 4: Courses

## 1. Course list: Kit 1 (D-018)

All 10 robots are built on the same chassis. Each works in Picture mode (ages 6–7) and in Block mode (age 8) (D-011).

1. **Hello Robot:** hub only; faces, sounds, button games.
2. **Driver car:** drive shapes with gyro turns.
3. **Obstacle avoider:** ultrasonic sensor.
4. **Line follower:** one line sensor; the robot follows the edge of the line (D-018, 2026-12-23).
5. **Robot pet:** servo head, ultrasonic sensor, MPU6050 pick-up and shake, face reactions.
6. **Radar scanner:** a servo sweeps the ultrasonic sensor, with a radar on the screen.
7. **Gripper bot:** 2 servos, for the claw and the lift.
8. **Dancing robot:** servos, motors, buzzer and screen, synced to music.
9. **Phone remote car:** web creator mode. The lesson says to tap "Stay connected" when the phone says there is no internet (D-028 point 53).
10. **Final challenge:** robot sumo or rescue.

A getting-started note explains how to install the app and allow it past the Windows and macOS warnings, because the installers are not signed at first (D-025).

Every lesson that uploads code says a data-capable USB-C cable is needed. The kit does not include one (D-018).

Plus a **"What's inside"** lesson: kids open a sensor housing to see the real module, as a teaser for the circuits kit (D-018).

Web creator lessons are optional in every kit (D-013).

## 2. Skills for Kit 1 (curriculum map, D-018, D-015)

- **Coding:** sequences, loops, events, conditions, simple variables, debugging, parallel actions.
- **Robotics:**
  - sense, think, act;
  - motors and two-wheel steering;
  - servo angles;
  - distance, line and motion sensors;
  - sensor calibration;
  - gyro feedback.
- **Maths and science:** cm and angles, shapes, speed, time and distance; how echoes and light reflection work.
- **Engineering:** building on the grid, testing and improving, grippers and levers.
- **Digital creativity:** screen faces, phone controller design, buzzer melodies.
- **Life skills:** teamwork, planning, battery and handling safety.

## 3. Lesson structure (D-015)

The first target is classroom, teacher-led teaching. Kit sharing, session length and scheduling are left to the teacher. Lessons are organised by project and split into parts. There is no mascot.

- [ ] **Student part,** 10 sections:
  1. Goal
  2. Story (a real-life hook)
  3. What you need
  4. Build
  5. Connect (ports by colour and number)
  6. Code (built up step by step)
  7. Test and fix
  8. Understand (the idea behind it)
  9. Challenges at 3 levels: easy, medium, hard
  10. Think and tidy up
- [ ] **Teacher part:** learning objectives, preparation, common mistakes and how to help, answers, and support for different levels.

## 4. Kit-level material (D-015)

- [ ] A curriculum map for Kit 1: which skills each project teaches. This is the only kit-level teacher material.
- [ ] Assessment:
  - the 3 challenge levels in each lesson;
  - a simple rubric for the final project: does it work, creativity, code clarity, presentation;
  - a printable kit certificate, filled in by hand by the teacher.
- [ ] Competitions: **robot sumo** and **line race**. Each has a one-page rules sheet, arena and track files, and a scoring method (using the final project rubric where it fits).

## 5. Writing and screenshots (D-014 stack 10, D-024)

- [ ] Lessons live in the git-ignored `courses/kit-1/` folder, one folder per lesson (D-025). They are written once in MDX, in English first and RTL-ready (D-016).
- [ ] Each lesson folder holds `index.mdx` (the 10 class sections and the teacher notes), `starter.mihawkLab`, `solution.mihawkLab`, `media/` and `screenshots/` (D-025).
- [ ] `courses/kit-1/` also holds `curriculum-map.mdx`, `rubric.mdx`, the certificate and `competitions/` (D-025).
- [ ] Screenshots are captured with Playwright on the owner's machine, from the Windows build of the app. They are never made in CI (D-025, D-014).
- [ ] The Kit 1 UI should be stable before its lessons are written (D-024).

## 6. Lesson delivery: website (D-014, D-015)

Lessons are delivered on the Lab website only, behind teacher login (D-015).

- [ ] **Site:**
  - Next.js (React), exported as a static site, with no server rendering and no Vercel server functions;
  - plain Next.js for the public pages (Nextra dropped, D-025);
  - our own lesson viewer shows protected lessons after login (D-025);
  - browser-only components load client-side only.
- [ ] **Match the company site:**
  - next-intl;
  - the same Next.js and React versions (Next.js 16, React 19);
  - the company's Tailwind design tokens.
- [ ] **Hosting:** a separate Vercel project from `apps/website`, shown at `mihawksolutions.com/en/lab` through Vercel Multi-Zones. Until Arabic exists, `/ar/lab` redirects to `/en/lab`.
- [ ] **No changes to the company site now.** The owner makes the rewrite and matcher changes before launch.
- [ ] **Website purpose:** mainly marketing the project, demos and lessons. **Not decided yet:** which demos it offers (owner).
- [ ] **Teacher access** with Supabase (Apache-2.0):
  - Supabase Auth with email login links, sent through Resend (custom SMTP);
  - a `teachers` table with an `approved` column; the Mihawk team approves teachers with a switch in the Supabase dashboard (no admin page at first);
  - lessons are built from MDX and stored in a private Supabase Storage bucket, and access rules allow only approved teachers;
  - a script in `package.json` uploads all of `courses/` to the private bucket (D-025).
- [ ] **Search:** a small index, downloaded after login and searched in the browser with MiniSearch (MIT).
- [ ] **Check Supabase limits:** free projects pause after about a week without activity *(verify)*. Upgrade, or add a keep-alive, before launch.
- [ ] **Teacher accounts** (D-021):
  - only name, email, school and approval status are stored;
  - learners' data never touches the server;
  - a privacy page for teachers, following Egypt's Personal Data Protection Law *(verify requirements)*;
  - teachers can delete their account and all its data.
- [ ] **Personal data rules page** for parents and teachers (D-021).
- [ ] **Later:** downloading courses as PDF, made with Paged.js (D-015).
