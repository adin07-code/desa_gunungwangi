/*!40014 SET FOREIGN_KEY_CHECKS=0*/;
/*!40101 SET NAMES binary*/;
CREATE TABLE `bumdes_dokumen` (
  `id` bigint DEFAULT NULL,
  `bumdes_id` bigint DEFAULT NULL,
  `nama` varchar(512) DEFAULT NULL,
  `jenis` varchar(512) DEFAULT NULL,
  `file_path` varchar(512) DEFAULT NULL,
  `tanggal_upload` date DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
