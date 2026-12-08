/*!40014 SET FOREIGN_KEY_CHECKS=0*/;
/*!40101 SET NAMES binary*/;
CREATE TABLE `bumdes_profil` (
  `id` bigint DEFAULT NULL,
  `nama` varchar(512) DEFAULT NULL,
  `nomor_ahu` varchar(512) DEFAULT NULL,
  `tanggal_pendirian` date DEFAULT NULL,
  `alamat` varchar(512) DEFAULT NULL,
  `visi` varchar(512) DEFAULT NULL,
  `misi` json DEFAULT NULL,
  `logo` varchar(512) DEFAULT NULL,
  `status` varchar(512) DEFAULT NULL,
  `created_at` datetime DEFAULT NULL,
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
