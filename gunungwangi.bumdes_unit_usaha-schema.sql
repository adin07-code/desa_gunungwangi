/*!40014 SET FOREIGN_KEY_CHECKS=0*/;
/*!40101 SET NAMES binary*/;
CREATE TABLE `bumdes_unit_usaha` (
  `id` bigint DEFAULT NULL,
  `bumdes_id` bigint DEFAULT NULL,
  `nama_unit` varchar(512) DEFAULT NULL,
  `jenis` varchar(512) DEFAULT NULL,
  `deskripsi` varchar(512) DEFAULT NULL,
  `modal` bigint DEFAULT NULL,
  `pendapatan` bigint DEFAULT NULL,
  `status` varchar(512) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
