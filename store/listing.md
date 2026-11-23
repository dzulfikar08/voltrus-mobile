# Store listing: Voltrus ERP 0.1.0

Texts for App Store Connect and Play Console. Indonesian is the primary language, English the second.
`node store/check-lengths.mjs` checks the character limits.

## Names

| Field | Limit | Indonesian | English |
|---|---|---|---|
| App Store name | 30 | Voltrus ERP | Voltrus ERP |
| App Store subtitle | 30 | Setujui perubahan dari ponsel | Approvals on your phone |
| Play title | 30 | Voltrus ERP: Persetujuan | Voltrus ERP: Approvals |
| Play short description | 80 | Setujui perubahan ERP, lihat laporan, dan tanya Asisten dari ponsel Anda. | Approve ERP changes, read reports and ask the Assistant from your phone. |
| App Store keywords | 100 | erp,persetujuan,approval,laporan,stok,penjualan,pembelian,pabrik,akuntansi,voltrus | erp,approval,reports,inventory,sales,purchasing,manufacturing,accounting,voltrus |

## Promotional text (App Store, 170)

ID: Perubahan yang menunggu persetujuan Anda langsung muncul di ponsel. Buka, periksa, lalu setujui atau tolak di tempat.

EN: Changes waiting for your approval reach your phone right away. Open one, check it, then approve or reject it on the spot.

## Description (4000)

### Indonesian

Voltrus ERP untuk ponsel adalah pendamping Voltrus ERP milik perusahaan Anda. Masuk dengan akun yang diberikan perusahaan Anda.

Persetujuan
- Setiap perubahan dari Asisten, integrasi, atau rekan kerja yang perlu disetujui muncul di daftar Persetujuan.
- Lihat apa yang berubah: kolom lama dan baru, perubahan status, atau panggilan API yang diminta.
- Setujui (catatan opsional) atau tolak dengan alasan. Hasilnya langsung tercatat di ERP.
- Notifikasi memberi tahu Anda begitu ada yang menunggu, lengkap dengan nama data dan alasannya.

Laporan
- Angka hari ini: nilai stok, pesanan terbuka, perawatan jatuh tempo.
- Piutang dan utang, laba rugi bulan ini dibanding bulan lalu, dan barang di bawah titik pesan ulang.

Asisten
- Tanyakan data perusahaan dengan kalimat biasa, misalnya "stok mana yang di bawah titik pesan ulang?".
- Asisten hanya membaca dan mengusulkan. Setiap perubahan tetap menunggu persetujuan.

Tanpa iklan, tanpa pelacakan. Aplikasi ini membutuhkan akun Voltrus ERP dari perusahaan Anda.

### English

Voltrus ERP for phones is the companion to your company's Voltrus ERP. Sign in with the account your company gave you.

Approvals
- Every change from the Assistant, an integration or a colleague that needs approval shows up in Approvals.
- See what changes: old and new fields, a status change, or the API call that was asked for.
- Approve it (a note is optional) or reject it with a reason. The result is recorded in the ERP right away.
- A notification tells you as soon as something is waiting, with the record's name and the reason.

Reports
- Today's figures: stock value, open orders, maintenance due.
- Receivables and payables, this month's income statement against last month, and items below their reorder point.

Assistant
- Ask about your company's data in plain words, for example "which items are below their reorder point?".
- The Assistant only reads and proposes. Every change still waits for approval.

No ads, no tracking. The app needs a Voltrus ERP account from your company.

## URLs

- Privacy policy: https://voltrus.id/privacy/#voltrus-erp
- Support / marketing: https://voltrus.id/voltrus-erp/
- Support email: support@voltrus.id

## Categories and rating

- App Store: Business (primary), Productivity (secondary). Age rating: 4+ (no objectionable content).
- Play: Business. Content rating questionnaire: no violence, no user-generated content shared publicly, no gambling.
  Target audience: 18+. Ads: no.

## App Store privacy ("Data used to track you": none)

Data linked to the user, not used for tracking, purpose App Functionality:
- Contact info: name, email address (the company account).
- Identifiers: user ID; device ID (the push token).
- User content: other user content (Assistant questions, approval notes).

## Play data safety

- Collects: name, email address, user IDs (Personal info); app interactions are not collected; device or other IDs (push token).
  Also "Other user-generated content" (Assistant questions, approval notes).
- Shared with third parties: no. Processing by service providers (Expo push, Apple, Google, the company's chosen AI
  provider) is not "sharing" under Play's definition.
- Encrypted in transit: yes. Deletion: users can ask for deletion (company administrator or support@voltrus.id).
- Account creation: the app has no sign-up; accounts come from the company. Account deletion URL:
  https://voltrus.id/privacy/#voltrus-erp

## Review notes (both stores)

ID/EN in English for the reviewers:

> Voltrus ERP is a business app. Accounts are created by each company, so the app has no sign-up.
> Demo account on the demo company:
> - Company: type app.erp.voltrus.id on the first screen, then tap Continue
> - Username: review
> - Password: (see ~/.config/voltrus-erp-mobile/review-password; paste it into the store forms, never into git)
>
> Try: Approvals > open a proposal > Approve or Reject. Reports shows the demo figures. The Assistant answers
> questions about the demo data. Notifications arrive when a new proposal is made in the demo company.

## Encryption (App Store)

HTTPS only, standard encryption: `ITSAppUsesNonExemptEncryption = false` (app.json `usesNonExemptEncryption`).
