-- Assignment migration script (LF-103 + Overtime feature)

-- LF-103: add designation field to employee profile
ALTER TABLE data_pegawai
ADD COLUMN designation VARCHAR(50) NULL AFTER jabatan;

-- Part 1: overtime entry and approval data table
CREATE TABLE IF NOT EXISTS data_lembur (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_lembur VARCHAR(255) NOT NULL,
    pegawai_id INT NOT NULL,
    tanggal_lembur DATE NOT NULL,
    jam_lembur INT NOT NULL,
    alasan TEXT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'diajukan',
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_data_lembur_pegawai_tanggal (pegawai_id, tanggal_lembur),
    CONSTRAINT fk_data_lembur_pegawai FOREIGN KEY (pegawai_id)
        REFERENCES data_pegawai(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
);
