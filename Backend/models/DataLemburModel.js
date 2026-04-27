import { Sequelize } from 'sequelize';
import db from '../config/Database.js';
import DataPegawai from './DataPegawaiModel.js';

const { DataTypes } = Sequelize;

const DataLembur = db.define('data_lembur', {
    id_lembur: {
        type: DataTypes.STRING,
        defaultValue: DataTypes.UUIDV4,
        allowNull: false,
        validate: {
            notEmpty: true
        }
    },
    pegawai_id: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    tanggal_lembur: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    jam_lembur: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    alasan: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'diajukan'
    }
}, {
    freezeTableName: true
});

DataPegawai.hasMany(DataLembur, { foreignKey: 'pegawai_id' });
DataLembur.belongsTo(DataPegawai, { foreignKey: 'pegawai_id' });

export default DataLembur;