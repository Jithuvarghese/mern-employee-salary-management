import { Op } from 'sequelize';
import DataLembur from '../models/DataLemburModel.js';
import DataPegawai from '../models/DataPegawaiModel.js';

const DAY_IN_MS = 24 * 60 * 60 * 1000;

const normalizeDate = (dateInput) => {
    if (!dateInput) return null;
    const date = new Date(`${dateInput}T00:00:00`);
    return Number.isNaN(date.getTime()) ? null : date;
};

const getDayDifference = (fromDate, toDate) => {
    const from = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
    const to = new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
    return Math.floor((to - from) / DAY_IN_MS);
};

export const getDataLembur = async (req, res) => {
    try {
        const dataLembur = await DataLembur.findAll({
            attributes: [
                'id',
                'pegawai_id',
                'tanggal_lembur',
                'jam_lembur',
                'alasan',
                'status',
                'createdAt'
            ],
            include: [{
                model: DataPegawai,
                attributes: ['id', 'nama_pegawai', 'nik']
            }],
            order: [['tanggal_lembur', 'DESC']]
        });

        return res.status(200).json(dataLembur);
    } catch (error) {
        return res.status(500).json({ msg: error.message });
    }
};

export const createDataLembur = async (req, res) => {
    const { pegawai_id, tanggal_lembur, jam_lembur, alasan } = req.body;

    if (!pegawai_id || !tanggal_lembur || !jam_lembur || !alasan) {
        return res.status(400).json({ msg: 'Semua field wajib diisi' });
    }

    const overtimeHours = Number(jam_lembur);
    if (!Number.isInteger(overtimeHours) || overtimeHours < 1 || overtimeHours > 6) {
        return res.status(400).json({ msg: 'Jam lembur harus antara 1 sampai 6 jam' });
    }

    const overtimeDate = normalizeDate(tanggal_lembur);
    if (!overtimeDate) {
        return res.status(400).json({ msg: 'Tanggal lembur tidak valid' });
    }

    const today = new Date();
    const dayDiff = getDayDifference(overtimeDate, today);
    if (dayDiff < 0) {
        return res.status(400).json({ msg: 'Tanggal lembur tidak boleh di masa depan' });
    }

    if (dayDiff > 7) {
        return res.status(400).json({ msg: 'Tanggal lembur tidak boleh lebih dari 7 hari yang lalu' });
    }

    const reason = alasan.trim();
    if (reason.length < 10) {
        return res.status(400).json({ msg: 'Alasan lembur minimal 10 karakter' });
    }

    try {
        const pegawai = await DataPegawai.findOne({
            where: { id: pegawai_id },
            attributes: ['id', 'nama_pegawai']
        });

        if (!pegawai) {
            return res.status(404).json({ msg: 'Pegawai tidak ditemukan' });
        }

        const duplicateLembur = await DataLembur.findOne({
            where: {
                pegawai_id: pegawai_id,
                tanggal_lembur: tanggal_lembur
            }
        });

        if (duplicateLembur) {
            return res.status(409).json({ msg: 'Data lembur untuk pegawai dan tanggal tersebut sudah ada' });
        }

        const startOfMonth = new Date(overtimeDate.getFullYear(), overtimeDate.getMonth(), 1);
        const endOfMonth = new Date(overtimeDate.getFullYear(), overtimeDate.getMonth() + 1, 0);

        const monthlyTotal = await DataLembur.sum('jam_lembur', {
            where: {
                pegawai_id: pegawai_id,
                tanggal_lembur: {
                    [Op.between]: [
                        startOfMonth.toISOString().slice(0, 10),
                        endOfMonth.toISOString().slice(0, 10)
                    ]
                }
            }
        });

        const monthlyHours = Number(monthlyTotal || 0);
        if (monthlyHours + overtimeHours > 60) {
            return res.status(400).json({ msg: 'Total lembur bulanan tidak boleh melebihi 60 jam' });
        }

        await DataLembur.create({
            pegawai_id,
            tanggal_lembur,
            jam_lembur: overtimeHours,
            alasan: reason,
            status: 'diajukan'
        });

        return res.status(201).json({ msg: 'Data lembur berhasil disimpan' });
    } catch (error) {
        return res.status(500).json({ msg: error.message });
    }
};