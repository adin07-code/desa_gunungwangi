/*!40014 SET FOREIGN_KEY_CHECKS=0*/;
/*!40101 SET NAMES binary*/;
CREATE TABLE `nib_gunungwangi_2024` (
  `id` bigint DEFAULT NULL,
  `nama_pemilik` varchar(512) DEFAULT NULL,
  `nik` varchar(256) DEFAULT NULL,
  `jenis_usaha` varchar(512) DEFAULT NULL,
  `nib` varchar(256) DEFAULT NULL,
  `sertifikasi_halal` varchar(512) DEFAULT NULL,
  `pirt` varchar(512) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
