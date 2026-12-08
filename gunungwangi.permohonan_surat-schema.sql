/*!40014 SET FOREIGN_KEY_CHECKS=0*/;
/*!40101 SET NAMES binary*/;
CREATE TABLE `permohonan_surat` (
  `id` bigint DEFAULT NULL,
  `jenis` varchar(512) DEFAULT NULL,
  `pemohon` varchar(512) DEFAULT NULL,
  `nik` bigint DEFAULT NULL,
  `keperluan` varchar(512) DEFAULT NULL,
  `tanggal` date DEFAULT NULL,
  `status` varchar(512) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
