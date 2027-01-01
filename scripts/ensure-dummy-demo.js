// =====================================================
// Auto-Sanitizer Demo Data - Desa Gunungwangi
// Memastikan database publik hanya berisi 100% data dummy sintetis
// (Zero real SIAK/Dukcapil citizen PII)
// =====================================================

const DEMO_NIK_PREFIX = '321000000000';
const DEMO_PHONE_PREFIX = '08000000';

const DUMMY_RESIDENTS = [
  // KK 1001 — Blok Rabu, RT 010 / RW 005 (Akun Demo Warga Biasa = #1)
  { nik: '3210000000000001', nama: 'Budi Santoso (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Majalengka', tgl_lahir: '1988-05-14', agama: 'ISLAM', status: 'KAWIN', shdk: 'KEPALA KELUARGA', pendidikan: 'SLTA/SEDERAJAT', pekerjaan: 'WIRASWASTA', nama_ibu: 'Siti Aminah (Demo)', nama_ayah: 'Hendra Wijaya (Demo)', no_kk: '3210000000001001', alamat: 'Blok Rabu (Demo) Desa Gunungwangi', rw: '005', rt: '010' },
  { nik: '3210000000000002', nama: 'Dewi Lestari (Demo)', jk: 'PEREMPUAN', tempat_lahir: 'Majalengka', tgl_lahir: '1990-08-22', agama: 'ISLAM', status: 'KAWIN', shdk: 'ISTRI', pendidikan: 'SLTA/SEDERAJAT', pekerjaan: 'MENGURUS RUMAH TANGGA', nama_ibu: 'Nining Kurniasih (Demo)', nama_ayah: 'Slamet Riyadi (Demo)', no_kk: '3210000000001001', alamat: 'Blok Rabu (Demo) Desa Gunungwangi', rw: '005', rt: '010' },
  { nik: '3210000000000003', nama: 'Raka Pratama (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Majalengka', tgl_lahir: '2014-03-10', agama: 'ISLAM', status: 'BELUM KAWIN', shdk: 'ANAK', pendidikan: 'SD', pekerjaan: 'PELAJAR/MAHASISWA', nama_ibu: 'Dewi Lestari (Demo)', nama_ayah: 'Budi Santoso (Demo)', no_kk: '3210000000001001', alamat: 'Blok Rabu (Demo) Desa Gunungwangi', rw: '005', rt: '010' },

  // KK 1002 — Blok Rabu, RT 010 / RW 005
  { nik: '3210000000000004', nama: 'Ahmad Fauzi (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Cirebon', tgl_lahir: '1982-11-05', agama: 'ISLAM', status: 'KAWIN', shdk: 'KEPALA KELUARGA', pendidikan: 'DIPLOMA IV/STRATA I', pekerjaan: 'GURU', nama_ibu: 'Kartini Sari (Demo)', nama_ayah: 'Umar Bakri (Demo)', no_kk: '3210000000001002', alamat: 'Blok Rabu (Demo) Desa Gunungwangi', rw: '005', rt: '010' },
  { nik: '3210000000000005', nama: 'Rina Marlina (Demo)', jk: 'PEREMPUAN', tempat_lahir: 'Majalengka', tgl_lahir: '1985-04-19', agama: 'ISLAM', status: 'KAWIN', shdk: 'ISTRI', pendidikan: 'DIPLOMA IV/STRATA I', pekerjaan: 'KARYAWAN SWASTA', nama_ibu: 'Yayah Rokayah (Demo)', nama_ayah: 'Tatang Sopandi (Demo)', no_kk: '3210000000001002', alamat: 'Blok Rabu (Demo) Desa Gunungwangi', rw: '005', rt: '010' },
  { nik: '3210000000000006', nama: 'Nadia Putri (Demo)', jk: 'PEREMPUAN', tempat_lahir: 'Majalengka', tgl_lahir: '2011-09-12', agama: 'ISLAM', status: 'BELUM KAWIN', shdk: 'ANAK', pendidikan: 'SLTP/SEDERAJAT', pekerjaan: 'PELAJAR/MAHASISWA', nama_ibu: 'Rina Marlina (Demo)', nama_ayah: 'Ahmad Fauzi (Demo)', no_kk: '3210000000001002', alamat: 'Blok Rabu (Demo) Desa Gunungwangi', rw: '005', rt: '010' },

  // KK 1003 — Blok Rabu, RT 009 / RW 005
  { nik: '3210000000000007', nama: 'Dedi Kurniawan (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Majalengka', tgl_lahir: '1979-01-25', agama: 'ISLAM', status: 'KAWIN', shdk: 'KEPALA KELUARGA', pendidikan: 'SLTA/SEDERAJAT', pekerjaan: 'PETANI/PEKEBUN', nama_ibu: 'Euis Komariah (Demo)', nama_ayah: 'Nana Suryana (Demo)', no_kk: '3210000000001003', alamat: 'Blok Rabu (Demo) Desa Gunungwangi', rw: '005', rt: '009' },
  { nik: '3210000000000008', nama: 'Siti Nurjanah (Demo)', jk: 'PEREMPUAN', tempat_lahir: 'Majalengka', tgl_lahir: '1983-06-30', agama: 'ISLAM', status: 'KAWIN', shdk: 'ISTRI', pendidikan: 'SLTP/SEDERAJAT', pekerjaan: 'MENGURUS RUMAH TANGGA', nama_ibu: 'Iis Aisyah (Demo)', nama_ayah: 'Endang Suhendar (Demo)', no_kk: '3210000000001003', alamat: 'Blok Rabu (Demo) Desa Gunungwangi', rw: '005', rt: '009' },
  { nik: '3210000000000009', nama: 'Dimas Saputra (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Majalengka', tgl_lahir: '2006-07-17', agama: 'ISLAM', status: 'BELUM KAWIN', shdk: 'ANAK', pendidikan: 'SLTA/SEDERAJAT', pekerjaan: 'PELAJAR/MAHASISWA', nama_ibu: 'Siti Nurjanah (Demo)', nama_ayah: 'Dedi Kurniawan (Demo)', no_kk: '3210000000001003', alamat: 'Blok Rabu (Demo) Desa Gunungwangi', rw: '005', rt: '009' },

  // KK 1004 — Blok Senin, RT 001 / RW 001
  { nik: '3210000000000010', nama: 'Agus Setiawan (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Majalengka', tgl_lahir: '1976-08-11', agama: 'ISLAM', status: 'KAWIN', shdk: 'KEPALA KELUARGA', pendidikan: 'SLTA/SEDERAJAT', pekerjaan: 'PETANI/PEKEBUN', nama_ibu: 'Lilis Suryani (Demo)', nama_ayah: 'Asep Saepudin (Demo)', no_kk: '3210000000001004', alamat: 'Blok Senin (Demo) Desa Gunungwangi', rw: '001', rt: '001' },
  { nik: '3210000000000011', nama: 'Sri Wahyuni (Demo)', jk: 'PEREMPUAN', tempat_lahir: 'Kuningan', tgl_lahir: '1980-12-03', agama: 'ISLAM', status: 'KAWIN', shdk: 'ISTRI', pendidikan: 'SLTP/SEDERAJAT', pekerjaan: 'PEDAGANG', nama_ibu: 'Eni Rohaeni (Demo)', nama_ayah: 'Darmawan (Demo)', no_kk: '3210000000001004', alamat: 'Blok Senin (Demo) Desa Gunungwangi', rw: '001', rt: '001' },
  { nik: '3210000000000012', nama: 'Fajar Nugroho (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Majalengka', tgl_lahir: '2003-02-14', agama: 'ISLAM', status: 'BELUM KAWIN', shdk: 'ANAK', pendidikan: 'SLTA/SEDERAJAT', pekerjaan: 'KARYAWAN SWASTA', nama_ibu: 'Sri Wahyuni (Demo)', nama_ayah: 'Agus Setiawan (Demo)', no_kk: '3210000000001004', alamat: 'Blok Senin (Demo) Desa Gunungwangi', rw: '001', rt: '001' },
  { nik: '3210000000000013', nama: 'Aulia Rahma (Demo)', jk: 'PEREMPUAN', tempat_lahir: 'Majalengka', tgl_lahir: '2009-10-28', agama: 'ISLAM', status: 'BELUM KAWIN', shdk: 'ANAK', pendidikan: 'SLTP/SEDERAJAT', pekerjaan: 'PELAJAR/MAHASISWA', nama_ibu: 'Sri Wahyuni (Demo)', nama_ayah: 'Agus Setiawan (Demo)', no_kk: '3210000000001004', alamat: 'Blok Senin (Demo) Desa Gunungwangi', rw: '001', rt: '001' },

  // KK 1005 — Blok Senin, RT 002 / RW 001
  { nik: '3210000000000014', nama: 'Ujang Hermawan (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Majalengka', tgl_lahir: '1972-03-09', agama: 'ISLAM', status: 'KAWIN', shdk: 'KEPALA KELUARGA', pendidikan: 'SD', pekerjaan: 'PETANI/PEKEBUN', nama_ibu: 'Cucu Nurhasanah (Demo)', nama_ayah: 'Maman Suherman (Demo)', no_kk: '3210000000001005', alamat: 'Blok Senin (Demo) Desa Gunungwangi', rw: '001', rt: '002' },
  { nik: '3210000000000015', nama: 'Yeti Suryati (Demo)', jk: 'PEREMPUAN', tempat_lahir: 'Majalengka', tgl_lahir: '1975-09-16', agama: 'ISLAM', status: 'KAWIN', shdk: 'ISTRI', pendidikan: 'SD', pekerjaan: 'MENGURUS RUMAH TANGGA', nama_ibu: 'Tuti Alawiyah (Demo)', nama_ayah: 'Cecep Supriadi (Demo)', no_kk: '3210000000001005', alamat: 'Blok Senin (Demo) Desa Gunungwangi', rw: '001', rt: '002' },
  { nik: '3210000000000016', nama: 'Ilham Ramadhan (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Majalengka', tgl_lahir: '2001-11-21', agama: 'ISLAM', status: 'BELUM KAWIN', shdk: 'ANAK', pendidikan: 'DIPLOMA IV/STRATA I', pekerjaan: 'WIRASWASTA', nama_ibu: 'Yeti Suryati (Demo)', nama_ayah: 'Ujang Hermawan (Demo)', no_kk: '3210000000001005', alamat: 'Blok Senin (Demo) Desa Gunungwangi', rw: '001', rt: '002' },

  // KK 1006 — Blok Selasa, RT 003 / RW 002
  { nik: '3210000000000017', nama: 'Heri Susanto (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Bandung', tgl_lahir: '1984-07-04', agama: 'ISLAM', status: 'KAWIN', shdk: 'KEPALA KELUARGA', pendidikan: 'DIPLOMA IV/STRATA I', pekerjaan: 'KARYAWAN SWASTA', nama_ibu: 'Ratna Dewi (Demo)', nama_ayah: 'Bambang Haryanto (Demo)', no_kk: '3210000000001006', alamat: 'Blok Selasa (Demo) Desa Gunungwangi', rw: '002', rt: '003' },
  { nik: '3210000000000018', nama: 'Fitri Handayani (Demo)', jk: 'PEREMPUAN', tempat_lahir: 'Majalengka', tgl_lahir: '1987-02-27', agama: 'ISLAM', status: 'KAWIN', shdk: 'ISTRI', pendidikan: 'SLTA/SEDERAJAT', pekerjaan: 'PEDAGANG', nama_ibu: 'Wati Sulastri (Demo)', nama_ayah: 'Jajang Nurjaman (Demo)', no_kk: '3210000000001006', alamat: 'Blok Selasa (Demo) Desa Gunungwangi', rw: '002', rt: '003' },
  { nik: '3210000000000019', nama: 'Zahra Maulida (Demo)', jk: 'PEREMPUAN', tempat_lahir: 'Majalengka', tgl_lahir: '2015-05-08', agama: 'ISLAM', status: 'BELUM KAWIN', shdk: 'ANAK', pendidikan: 'SD', pekerjaan: 'PELAJAR/MAHASISWA', nama_ibu: 'Fitri Handayani (Demo)', nama_ayah: 'Heri Susanto (Demo)', no_kk: '3210000000001006', alamat: 'Blok Selasa (Demo) Desa Gunungwangi', rw: '002', rt: '003' },

  // KK 1007 — Blok Selasa, RT 004 / RW 002
  { nik: '3210000000000020', nama: 'Eko Prasetyo (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Majalengka', tgl_lahir: '1991-10-12', agama: 'ISLAM', status: 'KAWIN', shdk: 'KEPALA KELUARGA', pendidikan: 'SLTA/SEDERAJAT', pekerjaan: 'WIRASWASTA', nama_ibu: 'Mulyani (Demo)', nama_ayah: 'Sutarman (Demo)', no_kk: '3210000000001007', alamat: 'Blok Selasa (Demo) Desa Gunungwangi', rw: '002', rt: '004' },
  { nik: '3210000000000021', nama: 'Maya Sari (Demo)', jk: 'PEREMPUAN', tempat_lahir: 'Majalengka', tgl_lahir: '1993-01-19', agama: 'ISLAM', status: 'KAWIN', shdk: 'ISTRI', pendidikan: 'SLTA/SEDERAJAT', pekerjaan: 'MENGURUS RUMAH TANGGA', nama_ibu: 'Rukmini (Demo)', nama_ayah: 'Wahyu Hidayat (Demo)', no_kk: '3210000000001007', alamat: 'Blok Selasa (Demo) Desa Gunungwangi', rw: '002', rt: '004' },
  { nik: '3210000000000022', nama: 'Alif Maulana (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Majalengka', tgl_lahir: '2019-06-15', agama: 'ISLAM', status: 'BELUM KAWIN', shdk: 'ANAK', pendidikan: 'BELUM SEKOLAH', pekerjaan: 'BELUM/TIDAK BEKERJA', nama_ibu: 'Maya Sari (Demo)', nama_ayah: 'Eko Prasetyo (Demo)', no_kk: '3210000000001007', alamat: 'Blok Selasa (Demo) Desa Gunungwangi', rw: '002', rt: '004' },

  // KK 1008 — Blok Pahing, RT 005 / RW 003
  { nik: '3210000000000023', nama: 'Taufik Hidayat (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Majalengka', tgl_lahir: '1968-04-02', agama: 'ISLAM', status: 'KAWIN', shdk: 'KEPALA KELUARGA', pendidikan: 'SLTP/SEDERAJAT', pekerjaan: 'PETANI/PEKEBUN', nama_ibu: 'Onih (Demo)', nama_ayah: 'Suharta (Demo)', no_kk: '3210000000001008', alamat: 'Blok Pahing (Demo) Desa Gunungwangi', rw: '003', rt: '005' },
  { nik: '3210000000000024', nama: 'Neng Tita Rosita (Demo)', jk: 'PEREMPUAN', tempat_lahir: 'Majalengka', tgl_lahir: '1971-08-18', agama: 'ISLAM', status: 'KAWIN', shdk: 'ISTRI', pendidikan: 'SD', pekerjaan: 'MENGURUS RUMAH TANGGA', nama_ibu: 'Epon (Demo)', nama_ayah: 'Diding (Demo)', no_kk: '3210000000001008', alamat: 'Blok Pahing (Demo) Desa Gunungwangi', rw: '003', rt: '005' },
  { nik: '3210000000000025', nama: 'Reza Pahlevi (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Majalengka', tgl_lahir: '1998-12-09', agama: 'ISLAM', status: 'BELUM KAWIN', shdk: 'ANAK', pendidikan: 'DIPLOMA IV/STRATA I', pekerjaan: 'KARYAWAN SWASTA', nama_ibu: 'Neng Tita Rosita (Demo)', nama_ayah: 'Taufik Hidayat (Demo)', no_kk: '3210000000001008', alamat: 'Blok Pahing (Demo) Desa Gunungwangi', rw: '003', rt: '005' },

  // KK 1009 — Blok Pahing, RT 006 / RW 003
  { nik: '3210000000000026', nama: 'Yusuf Mansur (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Majalengka', tgl_lahir: '1986-09-23', agama: 'ISLAM', status: 'KAWIN', shdk: 'KEPALA KELUARGA', pendidikan: 'SLTA/SEDERAJAT', pekerjaan: 'PEDAGANG', nama_ibu: 'Sariah (Demo)', nama_ayah: 'Oman (Demo)', no_kk: '3210000000001009', alamat: 'Blok Pahing (Demo) Desa Gunungwangi', rw: '003', rt: '006' },
  { nik: '3210000000000027', nama: 'Laila Rahmawati (Demo)', jk: 'PEREMPUAN', tempat_lahir: 'Sumedang', tgl_lahir: '1989-11-11', agama: 'ISLAM', status: 'KAWIN', shdk: 'ISTRI', pendidikan: 'SLTA/SEDERAJAT', pekerjaan: 'PEDAGANG', nama_ibu: 'Komala (Demo)', nama_ayah: 'Yaya (Demo)', no_kk: '3210000000001009', alamat: 'Blok Pahing (Demo) Desa Gunungwangi', rw: '003', rt: '006' },
  { nik: '3210000000000028', nama: 'Salsa Bila (Demo)', jk: 'PEREMPUAN', tempat_lahir: 'Majalengka', tgl_lahir: '2016-01-30', agama: 'ISLAM', status: 'BELUM KAWIN', shdk: 'ANAK', pendidikan: 'SD', pekerjaan: 'PELAJAR/MAHASISWA', nama_ibu: 'Laila Rahmawati (Demo)', nama_ayah: 'Yusuf Mansur (Demo)', no_kk: '3210000000001009', alamat: 'Blok Pahing (Demo) Desa Gunungwangi', rw: '003', rt: '006' },

  // KK 1010 — Blok Manis, RT 007 / RW 004
  { nik: '3210000000000029', nama: 'Asep Supriatna (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Majalengka', tgl_lahir: '1974-05-06', agama: 'ISLAM', status: 'KAWIN', shdk: 'KEPALA KELUARGA', pendidikan: 'SLTP/SEDERAJAT', pekerjaan: 'PETANI/PEKEBUN', nama_ibu: 'Eem (Demo)', nama_ayah: 'Udin (Demo)', no_kk: '3210000000001010', alamat: 'Blok Manis (Demo) Desa Gunungwangi', rw: '004', rt: '007' },
  { nik: '3210000000000030', nama: 'Anisa Nurul (Demo)', jk: 'PEREMPUAN', tempat_lahir: 'Majalengka', tgl_lahir: '1978-07-14', agama: 'ISLAM', status: 'KAWIN', shdk: 'ISTRI', pendidikan: 'SLTP/SEDERAJAT', pekerjaan: 'MENGURUS RUMAH TANGGA', nama_ibu: 'Tati (Demo)', nama_ayah: 'Mamat (Demo)', no_kk: '3210000000001010', alamat: 'Blok Manis (Demo) Desa Gunungwangi', rw: '004', rt: '007' },
  { nik: '3210000000000031', nama: 'Bayu Anggara (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Majalengka', tgl_lahir: '2004-04-20', agama: 'ISLAM', status: 'BELUM KAWIN', shdk: 'ANAK', pendidikan: 'SLTA/SEDERAJAT', pekerjaan: 'PELAJAR/MAHASISWA', nama_ibu: 'Anisa Nurul (Demo)', nama_ayah: 'Asep Supriatna (Demo)', no_kk: '3210000000001010', alamat: 'Blok Manis (Demo) Desa Gunungwangi', rw: '004', rt: '007' },
  { nik: '3210000000000032', nama: 'Putri Ayu (Demo)', jk: 'PEREMPUAN', tempat_lahir: 'Majalengka', tgl_lahir: '2012-08-03', agama: 'ISLAM', status: 'BELUM KAWIN', shdk: 'ANAK', pendidikan: 'SLTP/SEDERAJAT', pekerjaan: 'PELAJAR/MAHASISWA', nama_ibu: 'Anisa Nurul (Demo)', nama_ayah: 'Asep Supriatna (Demo)', no_kk: '3210000000001010', alamat: 'Blok Manis (Demo) Desa Gunungwangi', rw: '004', rt: '007' },

  // KK 1011 — Blok Manis, RT 008 / RW 004
  { nik: '3210000000000033', nama: 'Daniel Pratama (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Cirebon', tgl_lahir: '1985-10-10', agama: 'KRISTEN', status: 'KAWIN', shdk: 'KEPALA KELUARGA', pendidikan: 'DIPLOMA IV/STRATA I', pekerjaan: 'WIRASWASTA', nama_ibu: 'Maria Magdalena (Demo)', nama_ayah: 'Yohanes Gunawan (Demo)', no_kk: '3210000000001011', alamat: 'Blok Manis (Demo) Desa Gunungwangi', rw: '004', rt: '008' },
  { nik: '3210000000000034', nama: 'Clara Wijaya (Demo)', jk: 'PEREMPUAN', tempat_lahir: 'Bandung', tgl_lahir: '1988-03-25', agama: 'KRISTEN', status: 'KAWIN', shdk: 'ISTRI', pendidikan: 'DIPLOMA IV/STRATA I', pekerjaan: 'GURU', nama_ibu: 'Esther (Demo)', nama_ayah: 'Lukas (Demo)', no_kk: '3210000000001011', alamat: 'Blok Manis (Demo) Desa Gunungwangi', rw: '004', rt: '008' },
  { nik: '3210000000000035', nama: 'Kevin Pratama (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Majalengka', tgl_lahir: '2013-11-01', agama: 'KRISTEN', status: 'BELUM KAWIN', shdk: 'ANAK', pendidikan: 'SD', pekerjaan: 'PELAJAR/MAHASISWA', nama_ibu: 'Clara Wijaya (Demo)', nama_ayah: 'Daniel Pratama (Demo)', no_kk: '3210000000001011', alamat: 'Blok Manis (Demo) Desa Gunungwangi', rw: '004', rt: '008' },

  // KK 1012 — Blok Cibeureum, RT 009 / RW 005
  { nik: '3210000000000036', nama: 'Hendra Gunawan (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Majalengka', tgl_lahir: '1965-02-12', agama: 'ISLAM', status: 'KAWIN', shdk: 'KEPALA KELUARGA', pendidikan: 'SD', pekerjaan: 'PETANI/PEKEBUN', nama_ibu: 'Mimin (Demo)', nama_ayah: 'Karta (Demo)', no_kk: '3210000000001012', alamat: 'Blok Cibeureum (Demo) Desa Gunungwangi', rw: '005', rt: '009' },
  { nik: '3210000000000037', nama: 'Nani Suryani (Demo)', jk: 'PEREMPUAN', tempat_lahir: 'Majalengka', tgl_lahir: '1969-06-07', agama: 'ISLAM', status: 'KAWIN', shdk: 'ISTRI', pendidikan: 'SD', pekerjaan: 'MENGURUS RUMAH TANGGA', nama_ibu: 'Ooy (Demo)', nama_ayah: 'Suha (Demo)', no_kk: '3210000000001012', alamat: 'Blok Cibeureum (Demo) Desa Gunungwangi', rw: '005', rt: '009' },
  { nik: '3210000000000038', nama: 'Rendi Saputra (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Majalengka', tgl_lahir: '1997-09-18', agama: 'ISLAM', status: 'BELUM KAWIN', shdk: 'ANAK', pendidikan: 'SLTA/SEDERAJAT', pekerjaan: 'KARYAWAN SWASTA', nama_ibu: 'Nani Suryani (Demo)', nama_ayah: 'Hendra Gunawan (Demo)', no_kk: '3210000000001012', alamat: 'Blok Cibeureum (Demo) Desa Gunungwangi', rw: '005', rt: '009' },

  // KK 1013 — Lansia / Cerai Mati, Blok Cibeureum, RT 010 / RW 005
  { nik: '3210000000000039', nama: 'Kartika Sari (Demo)', jk: 'PEREMPUAN', tempat_lahir: 'Majalengka', tgl_lahir: '1958-12-20', agama: 'ISLAM', status: 'CERAI MATI', shdk: 'KEPALA KELUARGA', pendidikan: 'SD', pekerjaan: 'MENGURUS RUMAH TANGGA', nama_ibu: 'Entin (Demo)', nama_ayah: 'Sama (Demo)', no_kk: '3210000000001013', alamat: 'Blok Cibeureum (Demo) Desa Gunungwangi', rw: '005', rt: '010' },
  { nik: '3210000000000040', nama: 'Galih Permana (Demo)', jk: 'LAKI-LAKI', tempat_lahir: 'Majalengka', tgl_lahir: '1995-07-29', agama: 'ISLAM', status: 'BELUM KAWIN', shdk: 'ANAK', pendidikan: 'DIPLOMA IV/STRATA I', pekerjaan: 'WIRASWASTA', nama_ibu: 'Kartika Sari (Demo)', nama_ayah: 'Subagja (Demo)', no_kk: '3210000000001013', alamat: 'Blok Cibeureum (Demo) Desa Gunungwangi', rw: '005', rt: '010' }
];

async function tableExists(pool, tableName) {
  const [rows] = await pool.query('SHOW TABLES LIKE ?', [tableName]);
  return rows.length > 0;
}

async function sanitizeSiakTable(pool) {
  if (!(await tableExists(pool, 'siak_gunungwangi'))) return;

  const [cols] = await pool.query('SHOW COLUMNS FROM siak_gunungwangi');
  const byNumber = {};
  for (const col of cols) {
    const m = /^col[\s_]?(\d+)$/i.exec(col.Field);
    if (m) byNumber[Number(m[1])] = col.Field;
  }

  const cNik = byNumber[1];
  if (!cNik) {
    console.warn('[DEMO-SANITIZER] Kolom NIK pada siak_gunungwangi tidak dikenali, dilewati.');
    return;
  }

  const [[stats]] = await pool.query(
    `SELECT COUNT(*) AS total, SUM(CASE WHEN \`${cNik}\` NOT LIKE '${DEMO_NIK_PREFIX}%' THEN 1 ELSE 0 END) AS real_cnt FROM siak_gunungwangi`
  );
  const total = Number(stats?.total || 0);
  const realCnt = Number(stats?.real_cnt || 0);

  if (realCnt === 0 && total >= DUMMY_RESIDENTS.length) {
    console.log(`[DEMO-SANITIZER] siak_gunungwangi sudah bersih (${total} data dummy sintetis).`);
    return;
  }

  console.log(`[DEMO-SANITIZER] Membersihkan siak_gunungwangi (total=${total}, non-dummy=${realCnt}) → mengganti dengan ${DUMMY_RESIDENTS.length} data dummy sintetis...`);
  await pool.query('DELETE FROM siak_gunungwangi');

  const mapping = [
    [1, 'nik'],
    [2, 'nama'],
    [3, 'jk'],
    [4, 'tempat_lahir'],
    [5, 'tgl_lahir'],
    [7, 'agama'],
    [8, 'status'],
    [9, 'shdk'],
    [11, 'pendidikan'],
    [12, 'pekerjaan'],
    [13, 'nama_ibu'],
    [14, 'nama_ayah'],
    [15, 'no_kk'],
    [17, 'alamat'],
    [24, 'rw'],
    [25, 'rt']
  ].filter(([num]) => Boolean(byNumber[num]));

  const colNamesSql = mapping.map(([num]) => `\`${byNumber[num]}\``).join(', ');
  const placeholders = mapping.map(() => '?').join(', ');

  for (const r of DUMMY_RESIDENTS) {
    const values = mapping.map(([, key]) => r[key] || '');
    await pool.query(`INSERT INTO siak_gunungwangi (${colNamesSql}) VALUES (${placeholders})`, values);
  }
  console.log(`[DEMO-SANITIZER] ✅ siak_gunungwangi berhasil disanitasi (${DUMMY_RESIDENTS.length} warga dummy sintetis).`);
}

async function sanitizeBansosTable(pool) {
  if (!(await tableExists(pool, 'bansos_penerima')) || !(await tableExists(pool, 'bansos_program'))) return;

  const [[stats]] = await pool.query(
    `SELECT COUNT(*) AS total, SUM(CASE WHEN nik NOT LIKE '${DEMO_NIK_PREFIX}%' THEN 1 ELSE 0 END) AS real_cnt FROM bansos_penerima`
  );
  const total = Number(stats?.total || 0);
  const realCnt = Number(stats?.real_cnt || 0);

  if (realCnt === 0 && total > 0) {
    console.log(`[DEMO-SANITIZER] bansos_penerima sudah bersih (${total} penerima dummy).`);
    return;
  }

  console.log(`[DEMO-SANITIZER] Membersihkan bansos_penerima (total=${total}, non-dummy=${realCnt})...`);
  await pool.query('DELETE FROM bansos_penerima');

  const [programs] = await pool.query('SELECT id, singkatan FROM bansos_program ORDER BY id');
  if (programs.length === 0) return;

  const bySingkatan = Object.fromEntries(programs.map((p) => [p.singkatan, p.id]));
  const pickProgram = (key, fallbackIdx) => bySingkatan[key] || programs[fallbackIdx % programs.length].id;

  const seeds = [
    ...DUMMY_RESIDENTS.slice(0, 4).map((r, i) => ({
      program_id: pickProgram('PKH', 0),
      r,
      status_penyaluran: i < 3 ? 'Sudah Disalurkan' : 'Belum Disalurkan',
      tanggal_penyaluran: i < 3 ? '2026-07-15' : null,
      periode: 'Triwulan III 2026'
    })),
    ...DUMMY_RESIDENTS.slice(4, 8).map((r, i) => ({
      program_id: pickProgram('BPNT/Sembako', 1),
      r,
      status_penyaluran: i < 3 ? 'Sudah Disalurkan' : 'Belum Disalurkan',
      tanggal_penyaluran: i < 3 ? '2026-08-20' : null,
      periode: 'Agustus 2026'
    })),
    ...DUMMY_RESIDENTS.slice(8, 12).map((r, i) => ({
      program_id: pickProgram('BLT-DD', 2),
      r,
      status_penyaluran: i < 3 ? 'Sudah Disalurkan' : 'Belum Disalurkan',
      tanggal_penyaluran: i < 3 ? '2026-07-20' : null,
      periode: 'Tahap II 2026'
    })),
    ...DUMMY_RESIDENTS.slice(12, 15).map((r) => ({
      program_id: pickProgram('PBI-JKN', 3),
      r,
      status_penyaluran: 'Sudah Disalurkan',
      tanggal_penyaluran: '2026-01-01',
      periode: 'Tahun 2026'
    }))
  ];

  for (const s of seeds) {
    await pool.query(
      `INSERT INTO bansos_penerima (program_id, nik, nama, alamat, rt, rw, status_penyaluran, tanggal_penyaluran, tahun_anggaran, periode)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [s.program_id, s.r.nik, s.r.nama, s.r.alamat, s.r.rt, s.r.rw, s.status_penyaluran, s.tanggal_penyaluran, 2026, s.periode]
    );
  }
  console.log(`[DEMO-SANITIZER] ✅ bansos_penerima berhasil disanitasi (${seeds.length} penerima dummy sintetis).`);
}

async function sanitizeBankSampahTables(pool) {
  if (!(await tableExists(pool, 'bank_sampah_nasabah'))) return;

  const [[stats]] = await pool.query(
    `SELECT COUNT(*) AS total, SUM(CASE WHEN COALESCE(no_hp, '') NOT LIKE '${DEMO_PHONE_PREFIX}%' OR nama NOT LIKE '%(Demo)%' THEN 1 ELSE 0 END) AS real_cnt FROM bank_sampah_nasabah`
  );
  const total = Number(stats?.total || 0);
  const realCnt = Number(stats?.real_cnt || 0);

  if (realCnt === 0 && total > 0 && total <= 50) {
    console.log(`[DEMO-SANITIZER] bank_sampah_nasabah sudah bersih (${total} nasabah dummy).`);
    return;
  }

  console.log(`[DEMO-SANITIZER] Membersihkan bank_sampah_nasabah (total=${total}, non-dummy=${realCnt})...`);
  if (await tableExists(pool, 'bank_sampah_transaksi')) {
    await pool.query('DELETE FROM bank_sampah_transaksi');
  }
  await pool.query('DELETE FROM bank_sampah_nasabah');

  const demoNasabah = DUMMY_RESIDENTS.slice(0, 12);
  const insertedIds = [];
  for (let i = 0; i < demoNasabah.length; i++) {
    const r = demoNasabah[i];
    const phone = `${DEMO_PHONE_PREFIX}${String(i + 1).padStart(4, '0')}`;
    const tanggal = `2026-0${(i % 6) + 1}-${String(10 + i).padStart(2, '0')}`;
    const [res] = await pool.query(
      'INSERT INTO bank_sampah_nasabah (nama, alamat, rt, rw, no_hp, tanggal_daftar) VALUES (?, ?, ?, ?, ?, ?)',
      [r.nama, r.alamat, r.rt, r.rw, phone, tanggal]
    );
    insertedIds.push(res.insertId);
  }

  if ((await tableExists(pool, 'bank_sampah_transaksi')) && (await tableExists(pool, 'bank_sampah_kategori'))) {
    const [kategoris] = await pool.query('SELECT id, harga_per_kg FROM bank_sampah_kategori ORDER BY id');
    if (kategoris.length > 0 && insertedIds.length > 0) {
      const sampleTx = [
        { nIdx: 0, kIdx: 0, berat: 4.5, tgl: '2026-02-12' },
        { nIdx: 0, kIdx: 2, berat: 3.0, tgl: '2026-03-08' },
        { nIdx: 1, kIdx: 1, berat: 2.5, tgl: '2026-03-14' },
        { nIdx: 2, kIdx: 0, berat: 5.0, tgl: '2026-04-02' },
        { nIdx: 3, kIdx: 3, berat: 2.0, tgl: '2026-04-18' },
        { nIdx: 4, kIdx: 2, berat: 6.0, tgl: '2026-05-05' },
        { nIdx: 5, kIdx: 0, berat: 3.5, tgl: '2026-05-20' },
        { nIdx: 6, kIdx: 4, berat: 4.0, tgl: '2026-06-03' },
        { nIdx: 7, kIdx: 1, berat: 5.0, tgl: '2026-06-19' },
        { nIdx: 8, kIdx: 0, berat: 7.0, tgl: '2026-07-11' },
        { nIdx: 9, kIdx: 2, berat: 4.0, tgl: '2026-07-25' },
        { nIdx: 10, kIdx: 3, berat: 1.5, tgl: '2026-08-06' },
        { nIdx: 11, kIdx: 0, berat: 6.5, tgl: '2026-08-22' }
      ];
      for (const tx of sampleTx) {
        const nasabahId = insertedIds[tx.nIdx % insertedIds.length];
        const kat = kategoris[tx.kIdx % kategoris.length];
        const totalRp = Math.round(tx.berat * Number(kat.harga_per_kg || 2000));
        await pool.query(
          'INSERT INTO bank_sampah_transaksi (nasabah_id, kategori_id, jenis_transaksi, berat_kg, total_rp, tanggal, petugas) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [nasabahId, kat.id, 'setor', tx.berat, totalRp, tx.tgl, 'Petugas Demo']
        );
        await pool.query(
          'UPDATE bank_sampah_nasabah SET saldo_kg = saldo_kg + ?, saldo_rp = saldo_rp + ? WHERE id = ?',
          [tx.berat, totalRp, nasabahId]
        );
      }
    }
  }
  console.log(`[DEMO-SANITIZER] ✅ bank_sampah_nasabah berhasil disanitasi (${insertedIds.length} nasabah dummy sintetis).`);
}

async function sanitizeAuxiliaryTables(pool) {
  const nikTables = ['permohonan_surat', 'permohonan_pindah_masuk'];
  for (const tbl of nikTables) {
    try {
      if (!(await tableExists(pool, tbl))) continue;
      const [cols] = await pool.query(`SHOW COLUMNS FROM \`${tbl}\` LIKE 'nik'`);
      if (cols.length === 0) continue;
      const [res] = await pool.query(
        `DELETE FROM \`${tbl}\` WHERE nik IS NOT NULL AND nik != '' AND nik NOT LIKE '${DEMO_NIK_PREFIX}%' AND nik NOT LIKE '320901010195%'`
      );
      if (res.affectedRows > 0) {
        console.log(`[DEMO-SANITIZER] Menghapus ${res.affectedRows} baris non-dummy dari ${tbl}.`);
      }
    } catch (err) {
      console.warn(`[DEMO-SANITIZER] Lewati pembersihan ${tbl}:`, err.message);
    }
  }
}

async function ensureDummyDemoData(pool) {
  const tasks = [
    ['siak_gunungwangi', () => sanitizeSiakTable(pool)],
    ['bansos_penerima', () => sanitizeBansosTable(pool)],
    ['bank_sampah', () => sanitizeBankSampahTables(pool)],
    ['auxiliary', () => sanitizeAuxiliaryTables(pool)]
  ];
  for (const [label, fn] of tasks) {
    try {
      await fn();
    } catch (err) {
      console.error(`[DEMO-SANITIZER] Gagal sanitasi ${label}:`, err.message);
    }
  }
}

module.exports = {
  ensureDummyDemoData,
  DUMMY_RESIDENTS,
  DEMO_NIK_PREFIX
};
