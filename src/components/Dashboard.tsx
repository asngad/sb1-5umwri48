import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Users, BookOpen, Clock, DollarSign, AlertCircle, TrendingUp } from 'lucide-react';

interface Stats {
  totalMembers: number;
  totalBooks: number;
  activeLoans: number;
  overdueLoans: number;
  totalRevenue: number;
  pendingFines: number;
}

interface RecentTransaction {
  id: string;
  member_name: string;
  amount: number;
  type: string;
  transaction_date: string;
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({
    totalMembers: 0,
    totalBooks: 0,
    activeLoans: 0,
    overdueLoans: 0,
    totalRevenue: 0,
    pendingFines: 0,
  });
  const [recentTransactions, setRecentTransactions] = useState<RecentTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [membersRes, booksRes, loansRes, transactionsRes] = await Promise.all([
        supabase.from('members').select('*', { count: 'exact', head: true }),
        supabase.from('books').select('*', { count: 'exact', head: true }),
        supabase.from('loans').select('*'),
        supabase.from('transactions').select('*, members(name)').order('transaction_date', { ascending: false }).limit(5),
      ]);

      const activeLoans = loansRes.data?.filter(l => l.status === 'borrowed').length || 0;
      const overdueLoans = loansRes.data?.filter(l => l.status === 'overdue').length || 0;

      const allTransactions = await supabase.from('transactions').select('amount, status');
      const totalRevenue = allTransactions.data?.filter(t => t.status === 'paid')
        .reduce((sum, t) => sum + Number(t.amount), 0) || 0;

      const unpaidFines = loansRes.data?.filter(l => !l.fine_paid && l.fine_amount > 0)
        .reduce((sum, l) => sum + Number(l.fine_amount), 0) || 0;

      setStats({
        totalMembers: membersRes.count || 0,
        totalBooks: booksRes.count || 0,
        activeLoans,
        overdueLoans,
        totalRevenue,
        pendingFines: unpaidFines,
      });

      setRecentTransactions(
        transactionsRes.data?.map(t => ({
          id: t.id,
          member_name: (t.members as any)?.name || 'Unknown',
          amount: t.amount,
          type: t.type,
          transaction_date: t.transaction_date,
        })) || []
      );

      setLoading(false);
    } catch (error) {
      console.error('Error loading dashboard:', error);
      setLoading(false);
    }
  };

  const statCards = [
    { label: 'Total Anggota', value: stats.totalMembers, icon: Users, color: 'blue' },
    { label: 'Total Buku', value: stats.totalBooks, icon: BookOpen, color: 'green' },
    { label: 'Peminjaman Aktif', value: stats.activeLoans, icon: Clock, color: 'yellow' },
    { label: 'Terlambat', value: stats.overdueLoans, icon: AlertCircle, color: 'red' },
  ];

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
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
      <h2 className="text-2xl font-bold text-slate-900 mb-6">Dashboard Keuangan</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((card) => {
          const Icon = card.icon;
          const colors = {
            blue: 'bg-blue-50 text-blue-600',
            green: 'bg-green-50 text-green-600',
            yellow: 'bg-yellow-50 text-yellow-600',
            red: 'bg-red-50 text-red-600',
          };
          return (
            <div key={card.label} className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 mb-1">{card.label}</p>
                  <p className="text-3xl font-bold text-slate-900">{card.value}</p>
                </div>
                <div className={`p-3 rounded-lg ${colors[card.color as keyof typeof colors]}`}>
                  <Icon className="w-6 h-6" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-900">Ringkasan Keuangan</h3>
            <TrendingUp className="w-5 h-5 text-green-600" />
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
              <div>
                <p className="text-sm text-green-700">Total Pendapatan</p>
                <p className="text-2xl font-bold text-green-900">{formatCurrency(stats.totalRevenue)}</p>
              </div>
              <DollarSign className="w-8 h-8 text-green-600" />
            </div>
            <div className="flex items-center justify-between p-4 bg-orange-50 rounded-lg">
              <div>
                <p className="text-sm text-orange-700">Denda Tertunggak</p>
                <p className="text-2xl font-bold text-orange-900">{formatCurrency(stats.pendingFines)}</p>
              </div>
              <AlertCircle className="w-8 h-8 text-orange-600" />
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Transaksi Terbaru</h3>
          <div className="space-y-3">
            {recentTransactions.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">Belum ada transaksi</p>
            ) : (
              recentTransactions.map((transaction) => (
                <div key={transaction.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{transaction.member_name}</p>
                    <p className="text-xs text-slate-500 capitalize">{transaction.type}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-green-600">{formatCurrency(transaction.amount)}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(transaction.transaction_date).toLocaleDateString('id-ID')}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
