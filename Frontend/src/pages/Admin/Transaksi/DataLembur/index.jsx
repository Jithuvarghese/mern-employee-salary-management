import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import Layout from '../../../../layout';
import { Breadcrumb, ButtonOne } from '../../../../components';
import { getMe } from '../../../../config/redux/action';

const API_URL = 'http://localhost:5000';

const getDateDifference = (dateValue) => {
    const selected = new Date(`${dateValue}T00:00:00`);
    const today = new Date();
    const selectedOnly = new Date(selected.getFullYear(), selected.getMonth(), selected.getDate());
    const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return Math.floor((todayOnly - selectedOnly) / (24 * 60 * 60 * 1000));
};

const DataLembur = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { isError, user } = useSelector((state) => state.auth);

    const [pegawaiOptions, setPegawaiOptions] = useState([]);
    const [riwayatLembur, setRiwayatLembur] = useState([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errors, setErrors] = useState({});
    const [formData, setFormData] = useState({
        pegawai_id: '',
        tanggal_lembur: '',
        jam_lembur: '',
        alasan: ''
    });

    const validateForm = () => {
        const validationErrors = {};
        const hours = Number(formData.jam_lembur);

        if (!formData.pegawai_id) validationErrors.pegawai_id = 'Pilih pegawai terlebih dahulu';
        if (!formData.tanggal_lembur) validationErrors.tanggal_lembur = 'Tanggal lembur wajib diisi';
        if (!formData.jam_lembur) validationErrors.jam_lembur = 'Jam lembur wajib diisi';
        if (!formData.alasan.trim()) validationErrors.alasan = 'Alasan wajib diisi';

        if (formData.tanggal_lembur) {
            const diffDays = getDateDifference(formData.tanggal_lembur);
            if (diffDays < 0) {
                validationErrors.tanggal_lembur = 'Tanggal lembur tidak boleh di masa depan';
            } else if (diffDays > 7) {
                validationErrors.tanggal_lembur = 'Tanggal lembur tidak boleh lebih dari 7 hari yang lalu';
            }
        }

        if (formData.jam_lembur && (!Number.isInteger(hours) || hours < 1 || hours > 6)) {
            validationErrors.jam_lembur = 'Jam lembur harus antara 1 sampai 6 jam';
        }

        if (formData.alasan.trim() && formData.alasan.trim().length < 10) {
            validationErrors.alasan = 'Alasan minimal 10 karakter';
        }

        setErrors(validationErrors);
        return Object.keys(validationErrors).length === 0;
    };

    const fetchPegawai = async () => {
        try {
            const response = await axios.get(`${API_URL}/data_pegawai`);
            setPegawaiOptions(response.data);
        } catch (error) {
            setPegawaiOptions([]);
        }
    };

    const fetchDataLembur = async () => {
        try {
            const response = await axios.get(`${API_URL}/data_lembur`);
            setRiwayatLembur(response.data);
        } catch (error) {
            setRiwayatLembur([]);
        }
    };

    const onChangeForm = (event) => {
        const { name, value } = event.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    const onSubmitLembur = async (event) => {
        event.preventDefault();
        if (!validateForm()) return;

        setIsSubmitting(true);
        try {
            await axios.post(`${API_URL}/data_lembur`, {
                pegawai_id: Number(formData.pegawai_id),
                tanggal_lembur: formData.tanggal_lembur,
                jam_lembur: Number(formData.jam_lembur),
                alasan: formData.alasan.trim()
            });

            Swal.fire({
                icon: 'success',
                title: 'Berhasil',
                text: 'Data lembur berhasil disimpan',
                timer: 1500,
                showConfirmButton: false
            });

            setFormData({
                pegawai_id: '',
                tanggal_lembur: '',
                jam_lembur: '',
                alasan: ''
            });
            setErrors({});
            fetchDataLembur();
        } catch (error) {
            const message = error?.response?.data?.msg || 'Terjadi kesalahan saat menyimpan data lembur';
            Swal.fire({
                icon: 'error',
                title: 'Gagal',
                text: message
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const pegawaiById = useMemo(() => {
        const map = new Map();
        pegawaiOptions.forEach((pegawai) => {
            map.set(pegawai.id, pegawai.nama_pegawai);
        });
        return map;
    }, [pegawaiOptions]);

    useEffect(() => {
        dispatch(getMe());
    }, [dispatch]);

    useEffect(() => {
        if (isError) navigate('/login');
        if (user && user.hak_akses !== 'admin') navigate('/dashboard');
    }, [isError, user, navigate]);

    useEffect(() => {
        fetchPegawai();
        fetchDataLembur();
    }, []);

    return (
        <Layout>
            <Breadcrumb pageName='Data Lembur Pegawai' />

            <div className='rounded-sm border border-stroke bg-white shadow-default dark:border-strokedark dark:bg-boxdark'>
                <div className='border-b border-stroke py-4 px-6.5 dark:border-strokedark'>
                    <h3 className='font-medium text-black dark:text-white'>Input Lembur Pegawai</h3>
                </div>
                <form onSubmit={onSubmitLembur} className='p-6.5'>
                    <div className='mb-4.5'>
                        <label className='mb-2.5 block text-black dark:text-white'>Pegawai <span className='text-meta-1'>*</span></label>
                        <select
                            name='pegawai_id'
                            value={formData.pegawai_id}
                            onChange={onChangeForm}
                            className='w-full rounded border border-stroke bg-transparent py-3 px-5 outline-none transition focus:border-primary dark:border-form-strokedark dark:bg-form-input'
                        >
                            <option value=''>Pilih pegawai</option>
                            {pegawaiOptions.map((pegawai) => (
                                <option key={pegawai.id} value={pegawai.id}>{pegawai.nama_pegawai}</option>
                            ))}
                        </select>
                        {errors.pegawai_id && <p className='mt-1 text-meta-1'>{errors.pegawai_id}</p>}
                    </div>

                    <div className='mb-4.5'>
                        <label className='mb-2.5 block text-black dark:text-white'>Tanggal Lembur <span className='text-meta-1'>*</span></label>
                        <input
                            type='date'
                            name='tanggal_lembur'
                            value={formData.tanggal_lembur}
                            onChange={onChangeForm}
                            className='w-full rounded border border-stroke bg-transparent py-3 px-5 outline-none transition focus:border-primary dark:border-form-strokedark dark:bg-form-input'
                        />
                        {errors.tanggal_lembur && <p className='mt-1 text-meta-1'>{errors.tanggal_lembur}</p>}
                    </div>

                    <div className='mb-4.5'>
                        <label className='mb-2.5 block text-black dark:text-white'>Jam Lembur <span className='text-meta-1'>*</span></label>
                        <input
                            type='number'
                            name='jam_lembur'
                            value={formData.jam_lembur}
                            onChange={onChangeForm}
                            min='1'
                            max='6'
                            placeholder='Masukkan jam lembur (1-6)'
                            className='w-full rounded border border-stroke bg-transparent py-3 px-5 outline-none transition focus:border-primary dark:border-form-strokedark dark:bg-form-input'
                        />
                        {errors.jam_lembur && <p className='mt-1 text-meta-1'>{errors.jam_lembur}</p>}
                    </div>

                    <div className='mb-4.5'>
                        <label className='mb-2.5 block text-black dark:text-white'>Alasan <span className='text-meta-1'>*</span></label>
                        <textarea
                            name='alasan'
                            value={formData.alasan}
                            onChange={onChangeForm}
                            rows='4'
                            placeholder='Masukkan alasan lembur minimal 10 karakter'
                            className='w-full rounded border border-stroke bg-transparent py-3 px-5 outline-none transition focus:border-primary dark:border-form-strokedark dark:bg-form-input'
                        />
                        {errors.alasan && <p className='mt-1 text-meta-1'>{errors.alasan}</p>}
                    </div>

                    <ButtonOne type='submit' disabled={isSubmitting}>
                        <span>{isSubmitting ? 'Menyimpan...' : 'Simpan Lembur'}</span>
                    </ButtonOne>
                </form>
            </div>

            <div className='rounded-sm border border-stroke bg-white px-5 pt-6 pb-2.5 shadow-default dark:border-strokedark dark:bg-boxdark sm:px-7.5 xl:pb-1 mt-6'>
                <h3 className='font-medium text-black dark:text-white mb-4'>Riwayat Lembur</h3>
                <div className='max-w-full overflow-x-auto py-2'>
                    <table className='w-full table-auto'>
                        <thead>
                            <tr className='bg-gray-2 text-left dark:bg-meta-4'>
                                <th className='py-4 px-4 font-medium text-black dark:text-white'>No</th>
                                <th className='py-4 px-4 font-medium text-black dark:text-white'>Pegawai</th>
                                <th className='py-4 px-4 font-medium text-black dark:text-white'>Tanggal</th>
                                <th className='py-4 px-4 font-medium text-black dark:text-white'>Jam</th>
                                <th className='py-4 px-4 font-medium text-black dark:text-white'>Alasan</th>
                            </tr>
                        </thead>
                        <tbody>
                            {riwayatLembur.map((item, index) => (
                                <tr key={item.id}>
                                    <td className='border-b border-[#eee] py-4 px-4 dark:border-strokedark'>{index + 1}</td>
                                    <td className='border-b border-[#eee] py-4 px-4 dark:border-strokedark'>
                                        {item?.data_pegawai?.nama_pegawai || pegawaiById.get(item.pegawai_id) || '-'}
                                    </td>
                                    <td className='border-b border-[#eee] py-4 px-4 dark:border-strokedark'>{item.tanggal_lembur}</td>
                                    <td className='border-b border-[#eee] py-4 px-4 dark:border-strokedark'>{item.jam_lembur} jam</td>
                                    <td className='border-b border-[#eee] py-4 px-4 dark:border-strokedark'>{item.alasan}</td>
                                </tr>
                            ))}
                            {riwayatLembur.length === 0 && (
                                <tr>
                                    <td colSpan='5' className='py-6 text-center text-black dark:text-white'>Belum ada data lembur</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </Layout>
    );
};

export default DataLembur;