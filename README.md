# 📊 Pusaka Rasa - POS & Management Dashboard

[![React](https://img.shields.io/badge/React-18.2.0-61dafb?style=for-the-badge&logo=react&logoColor=white)](https://reactjs.org/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth_&_Firestore-ffca28?style=for-the-badge&logo=firebase&logoColor=white)](https://firebase.google.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4.1-38bdf8?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)

Sistem manajemen operasional dan kasir (**Point of Sale**) yang dirancang khusus untuk bisnis kuliner Pusaka Rasa. Project ini membantu pemilik bisnis memantau arus kas, stok, hingga performa penjualan secara real-time.

---

## ✨ Fitur Utama

### 🛒 **Point of Sale (POS)**
- Antarmuka kasir yang cepat dan responsif.
- Kalkulasi total belanja otomatis.
- Manajemen stok bahan baku yang terintegrasi dengan setiap transaksi.

### 📈 **Analisis & Laporan Keuangan**
- **Visualisasi Data**: Grafik performa penjualan, tren arus kas, dan pengeluaran menggunakan *Recharts*.
- **Smart Insights**: Analisis otomatis mengenai kesehatan bisnis dan loyalitas pelanggan.
- **Laporan Laba/Rugi**: Pantau keuntungan harian hingga bulanan dengan detail.

### 📋 **Manajemen Produk & Resep**
- Pengaturan menu, harga jual, dan kategori produk.
- Manajemen bahan baku (ingredients) untuk setiap menu guna melacak pemakaian stok.

### 💳 **Manajemen Kasbon**
- Pencatatan piutang pelanggan secara terorganisir.
- Status pembayaran kasbon yang terpantau dengan jelas.

---

## 🛠️ Teknologi yang Digunakan

- **Frontend**: [React.js](https://reactjs.org/) & [Vite](https://vitejs.dev/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Backend & Auth**: [Firebase](https://firebase.google.com/) (Firestore & Authentication)
- **Charts/Graphs**: [Recharts](https://recharts.org/)
- **Icons**: [Hugeicons React](https://hugeicons.com/)

---

## 🚀 Panduan Instalasi & Penggunaan

### 1. Persiapan Environment
Buatlah file `.env` di root folder dan masukkan kredensial Firebase Anda:
```env
VITE_FIREBASE_API_KEY=your_key
VITE_FIREBASE_AUTH_DOMAIN=your_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### 2. Instalasi
```bash
# Clone repository
git clone https://github.com/ketsar28/pusaka-rasa-pos.git

# Masuk ke folder project
cd pusaka-rasa-pos

# Instal semua library yang dibutuhkan
npm install
```

### 3. Jalankan Aplikasi
```bash
npm run dev
```
Buka browser di `http://localhost:5173`. Anda akan langsung diarahkan ke halaman **Login Admin**.

---

## 🔐 Keamanan & Akses
Aplikasi ini dilindungi oleh **Firebase Authentication**. Hanya email yang terdaftar dalam daftar putih (*whitelist*) di dalam sistem yang dapat mengakses dashboard manajemen.

---
Dibuat dengan ❤️ oleh **Ketsar Ali**
