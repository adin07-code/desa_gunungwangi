/*!40014 SET FOREIGN_KEY_CHECKS=0*/;
/*!40101 SET NAMES binary*/;
CREATE TABLE `pengaduan` (
  `id` bigint DEFAULT NULL,
  `nama` varchar(512) DEFAULT NULL,
  `subjek` varchar(512) DEFAULT NULL,
  `isi` varchar(512) DEFAULT NULL,
  `kategori` varchar(512) DEFAULT NULL,
  `tanggal` date DEFAULT NULL,
  `status` varchar(512) DEFAULT NULL,
  `balasan` varchar(512) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
