/*!40014 SET FOREIGN_KEY_CHECKS=0*/;
/*!40101 SET NAMES binary*/;
CREATE TABLE `bumdes_pengurus` (
  `id` bigint DEFAULT NULL,
  `bumdes_id` bigint DEFAULT NULL,
  `nama` varchar(512) DEFAULT NULL,
  `jabatan` varchar(512) DEFAULT NULL,
  `periode` varchar(512) DEFAULT NULL,
  `foto` varchar(512) DEFAULT NULL,
  `no_hp` bigint DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
