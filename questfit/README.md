# QuestFit – เว็บแอปเควสต์ออกกำลังกายแบบปรับระดับ

เว็บแอป (PWA) สำหรับงานวิจัย ใช้ได้ทั้ง iPhone และ Android ไม่มีค่าใช้จ่าย
**React + Vite + Tailwind** · ฐานข้อมูล **Supabase** · โฮสต์บน **Vercel**

## โครงสร้างโปรเจกต์
| โฟลเดอร์ / ไฟล์ | คืออะไร |
| --- | --- |
| `src/pages/` | หน้าจอทั้งหมด: Login, Onboarding (ยินยอม, ข้อมูลส่วนตัว, IPAQ, PSQI), Home (เควสต์), Play/Game (เกม), Checkin (การนอนรายวัน), Weight, Progress, Survey (PSQI/SUS), Me |
| `src/lib/config.ts` | **ค่าตั้งค่างานวิจัย** (จำนวนสัปดาห์, สัปดาห์ baseline, เป้า 495 MET-min, ค่า MET ของแต่ละเกม, คะแนน, แบดจ์) |
| `src/lib/staircase.ts` | สูตร Staircase Capability Model สำหรับเควสต์แรก |
| `src/lib/scoring.ts` | คำนวณ IPAQ, PSQI (7 องค์ประกอบ), SUS |
| `src/lib/api.ts` | เชื่อม Supabase (ถ้ายังไม่ตั้งค่า จะเข้า **โหมดทดลอง** เก็บข้อมูลในเครื่อง) |
| `supabase/schema.sql` | สร้างตารางทั้งหมด + ระบบสิทธิ์ (แต่ละคนเห็นแค่ข้อมูลตัวเอง) |
| `scripts/weekly_quest.py` | สคริปต์รายสัปดาห์: ทบทวนสัปดาห์ก่อน → กฎ R1/R2/R3 (+ โมเดล ML ถ้ามี) → เขียนเควสต์ใหม่ |
| `scripts/export_csv.py` | ส่งออกข้อมูลทั้งหมดเป็น CSV ไปวิเคราะห์ |

## ขั้นตอนติดตั้ง (ทำครั้งเดียว)

### 1) Supabase – ฐานข้อมูล
1. เข้า https://supabase.com → **New project** (ตั้งชื่อ เช่น `questfit`, เลือก Region: Singapore, ตั้งรหัสผ่านฐานข้อมูลแล้วจดไว้)
2. เมนูซ้าย **SQL Editor** → **New query** → เปิดไฟล์ `supabase/schema.sql` คัดลอกทั้งหมดไปวาง → **Run**
3. เมนู **Authentication → Sign In / Providers → Email**: ถ้าไม่อยากให้ผู้ใช้ต้องกดยืนยันอีเมล ให้ปิด **Confirm email** (ระบบส่งอีเมลฟรีของ Supabase ส่งได้จำนวนจำกัดต่อชั่วโมง)
4. เมนู **Project Settings → API** จดค่า 3 ตัว:
   - `Project URL`
   - `anon public` key → ใช้ในเว็บแอป
   - `service_role` key → ใช้ในสคริปต์ Python เท่านั้น **ห้ามใส่ในเว็บแอปหรือแชร์ให้ใคร**

### 2) GitHub – เก็บโค้ด
1. เข้า https://github.com → **New repository** ชื่อ `questfit` (Private ได้)
2. กด **uploading an existing file** แล้วลากไฟล์และโฟลเดอร์ทั้งหมดในโปรเจกต์นี้ลงไป (ยกเว้น `node_modules` และ `dist`) → **Commit changes**

### 3) Vercel – เปิดเว็บให้ใช้งาน
1. เข้า https://vercel.com → ล็อกอินด้วย GitHub → **Add New → Project** → เลือก repo `questfit` → Import
2. ที่ **Environment Variables** ใส่ 2 ตัว:
   - `VITE_SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_ANON_KEY` = anon public key
3. กด **Deploy** รอสักครู่ จะได้ลิงก์ เช่น `https://questfit-xxx.vercel.app`
4. กลับไปที่ Supabase → **Authentication → URL Configuration** ใส่ลิงก์นี้ใน **Site URL**

### 4) ให้ผู้เข้าร่วมติดตั้ง
- **iPhone (Safari):** เปิดลิงก์ → ปุ่มแชร์ → **เพิ่มไปยังหน้าจอโฮม**
- **Android (Chrome):** เปิดลิงก์ → เมนู ⋮ → **ติดตั้งแอป** / เพิ่มลงในหน้าจอหลัก

## ทุกวันจันทร์: สร้างเควสต์สัปดาห์ใหม่
ในโน้ตบุ๊ก (ติดตั้ง Python 3.10+ ครั้งแรก: `pip install -r scripts/requirements.txt`)

Windows PowerShell:
```powershell
cd questfit\scripts
$env:SUPABASE_URL="https://YOUR-PROJECT.supabase.co"
$env:SUPABASE_SERVICE_KEY="YOUR-SERVICE-ROLE-KEY"
python weekly_quest.py --dry-run   # ดูผลก่อน ยังไม่บันทึก
python weekly_quest.py             # บันทึกเควสต์จริง
python export_csv.py               # ส่งออกข้อมูลเป็น CSV
```
ถ้าวางไฟล์โมเดลที่เทรนแล้วไว้ที่ `scripts/model.joblib` สคริปต์จะใช้ค่าความเสี่ยงจากโมเดลมาช่วยตัดสิน (ความเสี่ยงสูงจะไม่เพิ่มระดับเควสต์) ตัวแปรที่โมเดลต้องใช้กำหนดไว้ใน `FEATURES` ใน `scripts/common.py`

## ทดลองในเครื่องตัวเอง (ไม่บังคับ)
ต้องมี Node.js 20+ แล้วรัน `npm install` และ `npm run dev` ถ้ายังไม่สร้างไฟล์ `.env.local` แอปจะเปิดในโหมดทดลอง

## สิ่งที่ต้องแก้ก่อนเก็บข้อมูลจริง
- [ ] ข้อความชี้แจงและยินยอมใน `src/pages/Onboarding.tsx` → ใช้ฉบับที่ผ่านคณะกรรมการจริยธรรม
- [ ] ข้อความคำถาม PSQI ใน `src/components/PsqiForm.tsx` → ใช้ Thai-PSQI ฉบับที่ได้รับอนุญาต (ตอนนี้เป็นข้อความสรุปสั้นๆ)
- [ ] ข้อความ SUS ใน `src/pages/Survey.tsx` → ใช้ฉบับภาษาไทยที่ผ่านการตรวจสอบ ถ้ามีข้อกำหนด
- [ ] ค่า MET ใน `src/lib/config.ts` → ตรวจกับ Compendium of Physical Activities
- [ ] `BASELINE_WEEKS`, `TOTAL_WEEKS` และเกณฑ์ใน `scripts/weekly_quest.py` → ให้ตรงกับโครงร่าง
