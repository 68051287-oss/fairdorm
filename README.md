# FairDorm

เว็บรวมหอพักรอบมหาวิทยาลัย นำร่องที่ สจล. (KMITL)
ทำด้วย Next.js 16 + Supabase (ฐานข้อมูล PostgreSQL และระบบล็อกอิน) และขึ้นเว็บบน Vercel

## ตรงกับ requirement 4 ข้อของวิชา

| Requirement | อยู่ตรงไหนในโค้ด |
|---|---|
| 1. Rendered pages | ทุกหน้า render ฝั่ง server (Server Components) ใน `src/app/` |
| 2. Persisted data in a DBMS | PostgreSQL บน Supabase, ตารางและสิทธิ์อยู่ใน `supabase/schema.sql` |
| 3. Public URL | ขึ้นบน Vercel (ขั้นตอนที่ 6) |
| 4. Authorized area | ล็อกอินด้วย Google (หรืออีเมล) ที่ `/login`; หน้า `/account` ต้องล็อกอิน, หน้า `/admin` เฉพาะ role admin (เช็กทั้งในโค้ดและในฐานข้อมูลด้วย Row Level Security) |

## ทำอะไรได้แล้ว (ครึ่งแรก)

- หน้าแรก: ค้นหาหอตามมหาวิทยาลัยและงบ
- `/dorms` ผลค้นหา: กรองตามงบ, ห้องว่างที่ยืนยันใน 7 วัน, ค่าไฟตามต้นทุน, ห้องคู่, เจ้าของยืนยันเบอร์ และเรียงตามค่าใช้จ่ายจริง / ระยะทาง / รีวิว
- `/dorms/[id]` หน้าหอ:
  - ค่าใช้จ่ายที่เจ้าของประกาศ เทียบกับค่ากลางจากบิลของผู้เช่า
  - ป้ายค่าไฟ: At utility cost / Above utility cost / Estimate only
  - เช็กลิสต์สัญญาตามประกาศ สคบ. 2568 (เช็กก่อนว่าประกาศใช้กับหอนี้ไหม)
  - รีวิวแบบไม่ระบุชื่อ และสถิติคืนเงินประกัน
  - ปุ่มโทรหาเจ้าของ และปุ่ม "ติดต่อเจ้าของไม่ได้" (บันทึกลงฐานข้อมูล)
- `/login` ล็อกอินด้วย Google หรือลิงก์ทางอีเมล
- `/account` ส่งคำขอยืนยันว่าพักอยู่หอนั้น
- `/admin` คิวตรวจยืนยัน (อนุมัติ / ขอหลักฐานเพิ่ม / ปฏิเสธ), รายการหอที่โดนแจ้งว่าติดต่อไม่ได้, ตารางอัตราค่าไฟค่าน้ำ (เพิ่มอัตราใหม่ได้)

## ครึ่งหลัง (ยังไม่ได้ทำ)

- เขียนรีวิวและกรอกค่าใช้จ่ายจริง (ฐานข้อมูลและสิทธิ์พร้อมแล้ว เหลือทำหน้า)
- อัปโหลดสัญญาและบิล (Supabase Storage)
- หารูมเมท
- เจ้าของหอสมัครพร้อม OTP ทางเบอร์โทร และแดชบอร์ดเจ้าของหอ
- แจ้งเตือนคืนเงินประกัน
- หน้าภาษาไทย และล็อกอินด้วย LINE

---

## วิธีตั้งค่า (ทำครั้งเดียว ประมาณ 30 นาที)

### 1. ลองรันในเครื่องก่อน (ยังไม่ต้องมีฐานข้อมูล)

ต้องมี Node.js 20 ขึ้นไป

```bash
npm install
npm run dev
```

เปิด http://localhost:3000 เว็บจะขึ้นแถบเหลือง "Demo mode" ใช้ข้อมูลตัวอย่างจาก `supabase/sample-data.json` และยังล็อกอินไม่ได้

### 2. สร้างฐานข้อมูลบน Supabase

1. สมัครที่ https://supabase.com แล้วกด **New project** (ภูมิภาคเลือก Singapore)
2. ไปที่ **SQL Editor** > New query > วางทั้งไฟล์ `supabase/schema.sql` > กด Run
3. New query อีกอัน > วางทั้งไฟล์ `supabase/seed.sql` > Run (ใส่หอตัวอย่าง 6 หอ)
4. ไปที่ **Project Settings > API** คัดลอก **Project URL** และ **anon / publishable key**

> แพ็กเกจฟรีของ Supabase จะหยุดโปรเจกต์ชั่วคราวถ้าไม่มีคนใช้ 7 วัน ถ้าโดนหยุด กด Restore ในหน้า Supabase ได้

### 3. เปิดล็อกอินด้วย Google

1. ไปที่ https://console.cloud.google.com > สร้างโปรเจกต์ > **APIs & Services > OAuth consent screen** ตั้งค่าแบบ External
2. **Credentials > Create credentials > OAuth client ID** เลือก Web application
3. ช่อง **Authorized redirect URIs** ใส่ `https://<รหัสโปรเจกต์>.supabase.co/auth/v1/callback` (ดูได้จาก Supabase > Authentication > Providers > Google)
4. คัดลอก Client ID และ Client secret ไปใส่ใน Supabase > **Authentication > Providers > Google** แล้วเปิดใช้งาน

### 4. ใส่ key ในเครื่อง

คัดลอก `.env.example` เป็น `.env.local` แล้วใส่ค่า:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=xxxx
```

รัน `npm run dev` ใหม่ แถบ Demo mode จะหายไป และล็อกอินได้

### 5. ตั้งตัวเองเป็นแอดมิน

ล็อกอินที่เว็บ 1 ครั้งก่อน แล้วไปที่ Supabase > SQL Editor รัน:

```sql
update profiles set role = 'admin'
where id = (select id from auth.users where email = 'อีเมลของคุณ@gmail.com');
```

ออกจากระบบแล้วเข้าใหม่ จะเห็นเมนู **Admin** มุมขวาบน

### 6. ขึ้นเว็บให้มีลิงก์สาธารณะ (Vercel)

1. อัปโค้ดขึ้น GitHub (repo แบบ private ก็ได้)
2. ไปที่ https://vercel.com > **Add New > Project** > เลือก repo
3. ช่อง **Environment Variables** ใส่ 2 ค่าเดียวกับข้อ 4 > กด Deploy
4. ได้ลิงก์ เช่น `https://fairdorm.vercel.app`
5. กลับไปที่ Supabase > **Authentication > URL Configuration**:
   - **Site URL** = ลิงก์ Vercel
   - **Redirect URLs** เพิ่ม `https://<ลิงก์ vercel>/auth/callback` และ `http://localhost:3000/auth/callback`

## ลองเดโมให้อาจารย์ดู (ประมาณ 3 นาที)

1. หน้าแรก > ค้นหาหอใกล้ KMITL งบ 5,000 บาท
2. เปิดหอ **Ladkrabang Green Place**: ค่าไฟที่ผู้เช่าจ่าย 7 บาท/หน่วย เทียบกับบิลของตึก 4.40 บาท จึงขึ้นป้าย **Above utility cost** และเช็กลิสต์สัญญาผ่าน 2 ใน 3 ข้อ
3. เปิดหอ **The Studio Ladkrabang**: เป็นหอที่มีใบอนุญาต ประกาศ สคบ. จึงไม่ครอบคลุม
4. ล็อกอินด้วย Google > หน้า Account > ส่งคำขอยืนยันว่าพักอยู่หอ
5. ล็อกอินด้วยบัญชีแอดมิน > หน้า Admin > กด Approve > บัญชีแรกเปลี่ยนเป็น role `tenant`
6. ถ้ายังไม่ล็อกอินแล้วเปิด `/admin` เว็บจะพาไปหน้าล็อกอิน ส่วนบัญชีที่ไม่ใช่แอดมินจะเห็นข้อความ "Admins only"

## โครงสร้างไฟล์

```
src/app/                 หน้าเว็บ (page.tsx) และ server actions (actions.ts)
src/components/          ส่วนที่ใช้ซ้ำ: Header, Badge, DormCard
src/lib/data.ts          ดึงข้อมูลจาก Supabase (ถ้าไม่มี key จะใช้ข้อมูลตัวอย่าง)
src/lib/labels.ts        ป้ายค่าไฟ, เช็กลิสต์สัญญา, ห้องว่าง, คะแนนรีวิว
src/proxy.ts             ต่ออายุการล็อกอิน และกันคนที่ยังไม่ล็อกอินออกจาก /admin และ /account
supabase/schema.sql      ตาราง, view และสิทธิ์ (Row Level Security)
supabase/seed.sql        ข้อมูลตัวอย่าง (สร้างจาก sample-data.json ด้วย node scripts/make-seed.mjs)
```

สีและฟอนต์ตาม FairDorm Design System v3: indigo สำหรับปุ่ม, เขียว = ยืนยันแล้ว, ฟ้า (cyan) = ข้อมูล, เหลือง = ประมาณการ, แดง = เกินต้นทุน
