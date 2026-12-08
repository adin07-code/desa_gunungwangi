/*!40014 SET FOREIGN_KEY_CHECKS=0*/;
/*!40101 SET NAMES binary*/;
CREATE TABLE `bank_sampah_nasabah` (
  `id` bigint DEFAULT NULL,
  `nama` varchar(512) DEFAULT NULL,
  `alamat` varchar(512) DEFAULT NULL,
  `rt` varchar(512) DEFAULT NULL,
  `rw` varchar(512) DEFAULT NULL,
  `no_hp` varchar(512) DEFAULT NULL,
  `saldo_kg` double DEFAULT NULL,
  `saldo_rp` bigint DEFAULT NULL,
  `tanggal_daftar` date DEFAULT NULL,
  `status` varchar(512) DEFAULT NULL,
  `created_at` datetime DEFAULT NULL,
  `updated_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
