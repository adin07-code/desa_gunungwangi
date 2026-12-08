/**
 * Script untuk mengkonversi 4 file .docx berita KKM UMC menjadi HTML 
 * dan memasukkannya ke database berita
 * 
 * File yang diproses:
 * 1. Ciptakan Generasi Peduli Sampah...
 * 2. Dari Hasil Hidroponik Jadi Produk Bernilai Jual...
 * 3. Dukung Ketahanan Pangan...
 * 4. Sulap Sampah Jadi Ruang Hijau...
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { pool } = require('../db');
const mammoth = require('mammoth');
const fs = require('fs');
const path = require('path');

// Folder untuk menyimpan gambar yang diekstrak dari docx
const beritaImagesDir = path.join(__dirname, '..', 'public', 'images', 'berita');

// Pastikan folder gambar berita ada
if (!fs.existsSync(beritaImagesDir)) {
  fs.mkdirSync(beritaImagesDir, { recursive: true });
}

// Daftar 4 file docx yang akan diproses
const docxFiles = [
  {
    filename: 'Ciptakan Generasi Peduli Sampah Sejak Dini, KKM UMC Bentuk Duta Cilik Peduli Lingkungan di SDN Gunungwangi.docx',
    kategori: 'Kegiatan',
    slug: 'kkm-umc-duta-cilik'
  },
  {
    filename: 'Dari Hasil Hidroponik Jadi Produk Bernilai Jual, KKM UMC Bersama Ibu PKK Olah Sayuran Menjadi Nugget Sayur.docx',
    kategori: 'Kegiatan',
    slug: 'kkm-umc-nugget-sayur'
  },
  {
    filename: 'Dukung Ketahanan Pangan, KKM UMC Edukasi Warga Gunungwangi Budidaya Hidroponik dari Botol Bekas.docx',
    kategori: 'Kegiatan',
    slug: 'kkm-umc-hidroponik-botol'
  },
  {
    filename: 'Sulap Sampah Jadi Ruang Hijau, KKM UMC Hadirkan Eco Garden di Sejumlah Titik Desa Gunungwangi.docx',
    kategori: 'Kegiatan',
    slug: 'kkm-umc-eco-garden'
  }
];

async function processDocx(docxInfo) {
  const filePath = path.join(__dirname, '..', docxInfo.filename);
  
  if (!fs.existsSync(filePath)) {
    console.error(`❌ File tidak ditemukan: ${docxInfo.filename}`);
    return null;
  }

  console.log(`📄 Memproses: ${docxInfo.filename}`);

  let imageCounter = 0;
  let firstImagePath = null;

  // Konversi docx ke HTML menggunakan mammoth
  const result = await mammoth.convertToHtml(
    { path: filePath },
    {
      convertImage: mammoth.images.imgElement(function(image) {
        imageCounter++;
        const extension = image.contentType.split('/')[1] || 'png';
        const imgFilename = `${docxInfo.slug}-${imageCounter}.${extension}`;
        const imgPath = path.join(beritaImagesDir, imgFilename);
        
        return image.read("base64").then(function(imageBuffer) {
          // Simpan gambar ke folder public/images/berita
          fs.writeFileSync(imgPath, Buffer.from(imageBuffer, 'base64'));
          console.log(`  🖼️  Gambar disimpan: ${imgFilename}`);
          
          // Simpan gambar pertama sebagai thumbnail
          if (!firstImagePath) {
            firstImagePath = `/images/berita/${imgFilename}`;
          }
          
          return { src: `/images/berita/${imgFilename}` };
        });
      })
    }
  );

  const htmlContent = result.value;
  
  // Ekstrak judul dari konten HTML - ambil teks pertama dari <p><strong>...</strong></p>
  let judul = docxInfo.filename.replace('.docx', '');
  const titleMatch = htmlContent.match(/<p><strong>(.*?)<\/strong><\/p>/);
  if (titleMatch) {
    judul = titleMatch[1];
  }

  // Jika tidak ada gambar, gunakan gambar default
  const gambar = firstImagePath || 'images/hero-bg.png';

  console.log(`  📰 Judul: ${judul}`);
  console.log(`  🖼️  Thumbnail: ${gambar}`);
  console.log(`  📊 Total gambar: ${imageCounter}`);

  if (result.messages && result.messages.length > 0) {
    console.log(`  ⚠️  Peringatan mammoth:`, result.messages.map(m => m.message).join(', '));
  }

  return {
    judul,
    kategori: docxInfo.kategori,
    konten: htmlContent,
    gambar,
    tanggal: new Date().toISOString().split('T')[0],
    penulis: 'Admin'
  };
}

async function insertAllBerita() {
  try {
    console.log('='.repeat(60));
    console.log('🚀 Memulai proses konversi & insert 4 berita baru...');
    console.log('='.repeat(60));

    let successCount = 0;

    for (const docxInfo of docxFiles) {
      console.log('\n' + '-'.repeat(60));
      
      const beritaData = await processDocx(docxInfo);
      if (!beritaData) continue;

      try {
        const [result] = await pool.query(
          'INSERT INTO berita (judul, kategori, konten, gambar, tanggal, penulis, views) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [beritaData.judul, beritaData.kategori, beritaData.konten, beritaData.gambar, beritaData.tanggal, beritaData.penulis, 0]
        );
        
        console.log(`  ✅ Berita berhasil dimasukkan ke database dengan ID: ${result.insertId}`);
        successCount++;
      } catch (dbErr) {
        console.error(`  ❌ Gagal memasukkan berita ke database:`, dbErr.message);
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log(`🎉 Selesai! ${successCount} dari ${docxFiles.length} berita berhasil diproses.`);
    console.log('='.repeat(60));

  } catch (err) {
    console.error('❌ Error fatal:', err.message);
  } finally {
    process.exit();
  }
}

insertAllBerita();
