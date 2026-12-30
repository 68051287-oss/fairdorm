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

## ทำอะไรได้แล้ว

- หน้าแรก: ค้นหาหอตามมหาวิทยาลัยและงบ
- `/dorms` ผลค้นหา: กรองตามงบ, ห้องว่างที่ยืนยันใน 7 วัน, ค่าไฟตามต้นทุน, ห้องคู่, เจ้าของยืนยันเบอร์ และเรียงตามค่าใช้จ่ายจริง / ระยะทาง / รีวิว
- `/dorms/[id]` หน้าหอ: ค่าที่ประกาศเทียบกับบิลจริง, ป้ายค่าไฟ, เช็กลิสต์สัญญา สคบ. 2568, รีวิว, สถิติคืนเงินประกัน, ปุ่มโทร และปุ่ม "ติดต่อเจ้าของไม่ได้"
- `/dorms/[id]/review` เขียนรีวิว + กรอกค่าใช้จ่ายจริงจากบิล (เฉพาะผู้เช่าที่ยืนยันแล้ว, 1 รีวิวต่อคนต่อหอ)
- `/roommates` หารูมเมท: กรองตามประเภทโพสต์ เพศ คณะ เวลานอน และงบ, ไม่มีเปอร์เซ็นต์แมตช์, โพสต์ได้เฉพาะนักศึกษาที่ยืนยันแล้ว, ผู้เช่าที่ยืนยันแล้วโพสต์ห้องที่จะแชร์ได้, ขอเชื่อมต่อแล้วต้องตอบรับทั้งสองฝ่ายก่อนจะแชต (`/roommates/chat/[id]`) และเห็น LINE ID
- `/owners` เจ้าของหอสมัคร: ยืนยันเบอร์ด้วยรหัส 6 หลัก (ยังไม่ต่อ SMS จริง ช่วงเดโมรหัสขึ้นบนจอ) แล้วกรอกข้อมูลหอ ส่งให้แอดมินตรวจ
- `/owner` แดชบอร์ดเจ้าของหอ: ยืนยันห้องว่าง (ทุก 7 วัน), แก้ราคา, ตอบรีวิว (ลบรีวิวไม่ได้)
- `/login` ล็อกอินด้วย Google หรือลิงก์ทางอีเมล
- `/account` ขอยืนยันการพัก, ลิงก์ไปเขียนรีวิว, และ **Demo tools** สลับบทบาทตัวเองตอนพรีเซนต์
- `/admin` คิวตรวจยืนยัน (อนุมัติเจ้าของ = หอขึ้นเว็บ), รายงานติดต่อไม่ได้, อัตราค่าไฟ, ซ่อนรีวิวที่ผิดกฎ, เปิด/ปิด Demo tools

ฐานข้อมูลกันโกงเองด้วย Row Level Security: เจ้าของหอเปลี่ยนสถานะหอเป็น "เผยแพร่" เองไม่ได้, ให้ป้าย "ยืนยันเบอร์" ตัวเองไม่ได้, แก้หรือลบรีวิวไม่ได้

- อัปโหลดเอกสารยืนยัน (เก็บแบบส่วนตัว แอดมินเปิดดูได้คนเดียว ลบทิ้งเมื่อตัดสินแล้ว) และรูปหอ
- แอดมินเช็กสัญญาตามประกาศ สคบ. ได้จากหน้า Admin
- ผู้ใช้รายงานรีวิวที่ผิดกฎได้ แอดมินเลือก "Keep" หรือ "Hide"
- หอที่โดนแจ้ง "ติดต่อไม่ได้" ครบ 3 ครั้งใน 30 วัน จะขึ้นป้ายเตือนและถูกเลื่อนลงท้ายผลค้นหาอัตโนมัติ
- ปุ่ม Open map ในหน้าหอ

## ยังไม่ได้ทำ

- ส่ง SMS จริง (ตอนนี้รหัสขึ้นบนจอเมื่อเปิด Demo tools)
- แจ้งเตือนคืนเงินประกัน
- หน้าภาษาไทย และล็อกอินด้วย LINE

## สคริปต์เดโมให้อาจารย์ (ประมาณ 5 นาที)

1. หน้าแรก > ค้นหาหอใกล้ สจล. > เปิดหอ ดูค่าใช้จ่ายจริง, ป้ายค่าไฟ, เช็กลิสต์สัญญา
2. ล็อกอินด้วย Google
3. `/account` > Demo tools > เลือก "Tenant of a dorm" + หอ > Switch > เขียนรีวิวและกรอกบิล > กลับหน้าหอเห็นรีวิวใหม่
4. `/roommates` > โพสต์โปรไฟล์ > กรองผู้หญิง/ผู้ชาย
5. Demo tools > "Owner of a sample dorm" > แดชบอร์ด: ยืนยันห้องว่าง, ตอบรีวิว
6. `/owners` > ยืนยันเบอร์ (รหัสขึ้นบนจอ) > ลงหอใหม่ > สถานะ "รอแอดมินตรวจ"
7. Demo tools > "Admin" > `/admin` อนุมัติหอใหม่ > หอขึ้นในผลค้นหา
8. หลังเดโม: `/admin` > Demo tools > Turn off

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
4. New query อีกอัน > วางทั้งไฟล์ `supabase/update-2.sql` > Run (รูมเมท, เจ้าของหอ, Demo tools)
5. New query อีกอัน > วางทั้งไฟล์ `supabase/update-3.sql` > Run (อัปโหลดเอกสารและรูป, เช็กสัญญา, รายงานรีวิว)
6. New query อีกอัน > วางทั้งไฟล์ `supabase/update-4.sql` > Run (หอจริงรอบ สจล. 8 แห่งจากประกาศสาธารณะ ไม่มีรีวิวหรือบิลปลอม)
7. New query อีกอัน > วางทั้งไฟล์ `supabase/update-5.sql` > Run (อัปโหลดได้หลายไฟล์ และลบไฟล์ที่ใส่ผิด)
8. New query อีกอัน > วางทั้งไฟล์ `supabase/update-6.sql` > Run (รูมเมท: ขอเชื่อมต่อ ตอบรับ แชต และโพสต์ห้องที่จะแชร์)
9. New query อีกอัน > วางทั้งไฟล์ `supabase/update-7.sql` > Run (ปุ่มรายงานคำหยาบ ภาพโป๊ การคุกคาม และบล็อกคำหยาบตอนโพสต์)
10. New query อีกอัน > วางทั้งไฟล์ `supabase/update-8.sql` > Run (ปิดแชทรูมเมท และรวมแชทที่ซ้ำ)
11. New query อีกอัน > วางทั้งไฟล์ `supabase/update-9.sql` > Run (ประเภทบัญชี: นักศึกษา / เจ้าของหอ / ผู้ใช้ทั่วไป)
12. ไปที่ **Project Settings > API** คัดลอก **Project URL** และ **anon / publishable key**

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
