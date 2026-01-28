import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, Search, Filter, Download } from 'lucide-react';
import type { Database } from '../types/database';

type Transaction = Database['public']['Tables']['transactions']['Row'];
type Member = Database['public']['Tables']['members']['Row'];

interface TransactionWithMember extends Transaction {
  member?: Member;
}

export default function Transactions() {
  const [transactions, setTransactions] = useState<TransactionWithMember[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    member_id: '',
    type: 'membership',
    amount: 0,
    description: '',
    payment_method: 'cash',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [transactionsRes, membersRes] = await Promise.all([
        supabase
          .from('transactions')
          .select('*, members(*)')
          .order('transaction_date', { ascending: false }),
        supabase.from('members').select('*').eq('status', 'active'),
      ]);

      if (transactionsRes.error) throw transactionsRes.error;
      if (membersRes.error) throw membersRes.error;

      const transactionsWithMember = transactionsRes.data?.map(transaction => ({
        ...transaction,
        member: Array.isArray(transaction.members) ? transaction.members[0] : transaction.members,
      })) || [];

      setTransactions(transactionsWithMember);
      setMembers(membersRes.data || []);
      setLoading(false);
    } catch (error) {
      console.error('Error loading data:', error);
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { error } = await supabase.from('transactions').insert([{
        ...formData,
        status: 'paid',
      }]);

      if (error) throw error;
      resetForm();
      loadData();
    } catch (error) {
      console.error('Error creating transaction:', error);
      alert('Gagal membuat transaksi');
    }
  };

  const resetForm = () => {
    setFormData({
      member_id: '',
      type: 'membership',
      amount: 0,
      description: '',
      payment_method: 'cash',
    });
    setShowForm(false);
  };

  const filteredTransactions = transactions.filter((transaction) => {
    const memberName = transaction.member?.name?.toLowerCase() || '';
    const search = searchTerm.toLowerCase();
    const matchesSearch = memberName.includes(search) || transaction.description.toLowerCase().includes(search);
    const matchesType = filterType === 'all' || transaction.type === filterType;
    const matchesStatus = filterStatus === 'all' || transaction.status === filterStatus;
    return matchesSearch && matchesType && matchesStatus;
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const getTotalRevenue = () => {
    return transactions
      .filter(t => t.status === 'paid')
      .reduce((sum, t) => sum + Number(t.amount), 0);
  };

  const getPendingRevenue = () => {
    return transactions
      .filter(t => t.status === 'pending')
      .reduce((sum, t) => sum + Number(t.amount), 0);
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="text-slate-500">Memuat data...</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-slate-900">Transaksi Keuangan</h2>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Transaksi</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg p-6 text-white shadow-md">
          <p className="text-sm opacity-90 mb-2">Total Pendapatan</p>
          <p className="text-3xl font-bold">{formatCurrency(getTotalRevenue())}</p>
          <p className="text-xs opacity-75 mt-2">Transaksi yang sudah dibayar</p>
        </div>
        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg p-6 text-white shadow-md">
          <p className="text-sm opacity-90 mb-2">Pendapatan Tertunggak</p>
          <p className="text-3xl font-bold">{formatCurrency(getPendingRevenue())}</p>
          <p className="text-xs opacity-75 mt-2">Menunggu pembayaran</p>
        </div>
      </div>

      {showForm && (
        <div className="mb-6 bg-slate-50 border border-slate-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Transaksi Baru</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Anggota</label>
              <select
                required
                value={formData.member_id}
                onChange={(e) => setFormData({ ...formData, member_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Pilih Anggota</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} ({member.student_id})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Tipe Transaksi</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="membership">Keanggotaan</option>
                <option value="fine">Denda</option>
                <option value="other">Lainnya</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Jumlah</label>
              <input
                type="number"
                required
                min="0"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="0"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Metode Pembayaran</label>
              <select
                value={formData.payment_method}
                onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="cash">Tunai</option>
                <option value="transfer">Transfer</option>
                <option value="card">Kartu</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Deskripsi</label>
              <textarea
                required
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows={3}
                placeholder="Masukkan deskripsi transaksi"
              />
            </div>
            <div className="md:col-span-2 flex space-x-3">
              <button
                type="submit"
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Simpan
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="px-6 py-2 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="mb-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Cari transaksi..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
          >
            <option value="all">Semua Tipe</option>
            <option value="membership">Keanggotaan</option>
            <option value="fine">Denda</option>
            <option value="other">Lainnya</option>
          </select>
        </div>
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
          >
            <option value="all">Semua Status</option>
            <option value="paid">Dibayar</option>
            <option value="pending">Tertunggak</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50 border-y border-slate-200">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Tanggal</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Anggota</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Tipe</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Deskripsi</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Jumlah</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Metode</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredTransactions.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  Tidak ada data transaksi
                </td>
              </tr>
            ) : (
              filteredTransactions.map((transaction) => (
                <tr key={transaction.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 text-sm text-slate-600">
                    {new Date(transaction.transaction_date).toLocaleDateString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="px-4 py-3 text-sm font-medium text-slate-900">
                    {transaction.member?.name || 'Unknown'}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-block px-2 py-1 text-xs font-medium rounded-full bg-slate-100 text-slate-700 capitalize">
                      {transaction.type === 'fine' ? 'Denda' : transaction.type === 'membership' ? 'Keanggotaan' : 'Lainnya'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600 max-w-xs truncate">
                    {transaction.description}
                  </td>
                  <td className="px-4 py-3 text-sm font-semibold text-green-600">
                    {formatCurrency(transaction.amount)}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600 capitalize">
                    {transaction.payment_method === 'cash' ? 'Tunai' : transaction.payment_method === 'transfer' ? 'Transfer' : transaction.payment_method === 'card' ? 'Kartu' : transaction.payment_method}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block px-2 py-1 text-xs font-medium rounded-full ${
                        transaction.status === 'paid'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-orange-100 text-orange-700'
                      }`}
                    >
                      {transaction.status === 'paid' ? 'Dibayar' : 'Tertunggak'}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
