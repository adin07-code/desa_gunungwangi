/*!40014 SET FOREIGN_KEY_CHECKS=0*/;
/*!40101 SET NAMES binary*/;
CREATE TABLE `bank_sampah_kategori` (
  `id` bigint DEFAULT NULL,
  `nama_kategori` varchar(512) DEFAULT NULL,
  `satuan` varchar(512) DEFAULT NULL,
  `harga_per_kg` bigint DEFAULT NULL,
  `deskripsi` varchar(512) DEFAULT NULL,
  `icon` varchar(512) DEFAULT NULL,
  `warna` varchar(512) DEFAULT NULL,
  `created_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
