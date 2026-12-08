/*!40014 SET FOREIGN_KEY_CHECKS=0*/;
/*!40101 SET NAMES binary*/;
CREATE TABLE `bank_sampah_transaksi` (
  `id` bigint DEFAULT NULL,
  `nasabah_id` bigint DEFAULT NULL,
  `kategori_id` bigint DEFAULT NULL,
  `jenis_transaksi` varchar(512) DEFAULT NULL,
  `berat_kg` double DEFAULT NULL,
  `total_rp` bigint DEFAULT NULL,
  `catatan` varchar(512) DEFAULT NULL,
  `tanggal` date DEFAULT NULL,
  `petugas` varchar(512) DEFAULT NULL,
  `created_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
