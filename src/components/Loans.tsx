import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, Search, CheckCircle, AlertCircle, DollarSign } from 'lucide-react';
import type { Database } from '../types/database';

type Loan = Database['public']['Tables']['loans']['Row'];
type Member = Database['public']['Tables']['members']['Row'];
type Book = Database['public']['Tables']['books']['Row'];

interface LoanWithDetails extends Loan {
  member?: Member;
  book?: Book;
}

export default function Loans() {
  const [loans, setLoans] = useState<LoanWithDetails[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    member_id: '',
    book_id: '',
    due_date: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [loansRes, membersRes, booksRes] = await Promise.all([
        supabase
          .from('loans')
          .select('*, members(*), books(*)')
          .order('created_at', { ascending: false }),
        supabase.from('members').select('*').eq('status', 'active'),
        supabase.from('books').select('*').gt('available', 0),
      ]);

      if (loansRes.error) throw loansRes.error;
      if (membersRes.error) throw membersRes.error;
      if (booksRes.error) throw booksRes.error;

      const loansWithDetails = loansRes.data?.map(loan => ({
        ...loan,
        member: Array.isArray(loan.members) ? loan.members[0] : loan.members,
        book: Array.isArray(loan.books) ? loan.books[0] : loan.books,
      })) || [];

      setLoans(loansWithDetails);
      setMembers(membersRes.data || []);
      setBooks(booksRes.data || []);
      setLoading(false);
    } catch (error) {
      console.error('Error loading data:', error);
      setLoading(false);
    }
  };

  const calculateFine = (dueDate: string): number => {
    const due = new Date(dueDate);
    const today = new Date();
    const diffTime = today.getTime() - due.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays > 0) {
      return diffDays * 5000;
    }
    return 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { error: loanError } = await supabase.from('loans').insert([formData]);
      if (loanError) throw loanError;

      const { error: bookError } = await supabase.rpc('decrement_book_available', {
        book_id: formData.book_id,
      });

      if (bookError) {
        const book = books.find(b => b.id === formData.book_id);
        if (book) {
          await supabase
            .from('books')
            .update({ available: book.available - 1 })
            .eq('id', formData.book_id);
        }
      }

      resetForm();
      loadData();
    } catch (error) {
      console.error('Error creating loan:', error);
      alert('Gagal membuat peminjaman');
    }
  };

  const handleReturn = async (loan: LoanWithDetails) => {
    try {
      const fine = calculateFine(loan.due_date);
      const returnDate = new Date().toISOString();
      const status = fine > 0 ? 'returned' : 'returned';

      const { error: loanError } = await supabase
        .from('loans')
        .update({
          return_date: returnDate,
          status,
          fine_amount: fine,
        })
        .eq('id', loan.id);

      if (loanError) throw loanError;

      if (loan.book) {
        await supabase
          .from('books')
          .update({ available: loan.book.available + 1 })
          .eq('id', loan.book_id);
      }

      if (fine > 0) {
        await supabase.from('transactions').insert([{
          member_id: loan.member_id,
          loan_id: loan.id,
          type: 'fine',
          amount: fine,
          description: `Denda keterlambatan pengembalian buku`,
          payment_method: 'pending',
          status: 'pending',
        }]);
      }

      loadData();
    } catch (error) {
      console.error('Error returning book:', error);
      alert('Gagal mengembalikan buku');
    }
  };

  const handlePayFine = async (loan: LoanWithDetails) => {
    try {
      const { error: loanError } = await supabase
        .from('loans')
        .update({ fine_paid: true })
        .eq('id', loan.id);

      if (loanError) throw loanError;

      await supabase
        .from('transactions')
        .update({ status: 'paid', payment_method: 'cash' })
        .eq('loan_id', loan.id)
        .eq('type', 'fine');

      loadData();
    } catch (error) {
      console.error('Error paying fine:', error);
      alert('Gagal membayar denda');
    }
  };

  const resetForm = () => {
    setFormData({
      member_id: '',
      book_id: '',
      due_date: '',
    });
    setShowForm(false);
  };

  const filteredLoans = loans.filter((loan) => {
    const memberName = loan.member?.name?.toLowerCase() || '';
    const bookTitle = loan.book?.title?.toLowerCase() || '';
    const search = searchTerm.toLowerCase();
    return memberName.includes(search) || bookTitle.includes(search);
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const getMinDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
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
        <h2 className="text-2xl font-bold text-slate-900">Peminjaman Buku</h2>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Pinjam Buku</span>
        </button>
      </div>

      {showForm && (
        <div className="mb-6 bg-slate-50 border border-slate-200 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Pinjam Buku Baru</h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
              <label className="block text-sm font-medium text-slate-700 mb-1">Buku</label>
              <select
                required
                value={formData.book_id}
                onChange={(e) => setFormData({ ...formData, book_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Pilih Buku</option>
                {books.map((book) => (
                  <option key={book.id} value={book.id}>
                    {book.title} (Tersedia: {book.available})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Tanggal Jatuh Tempo</label>
              <input
                type="date"
                required
                min={getMinDate()}
                value={formData.due_date}
                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="md:col-span-3 flex space-x-3">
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

      <div className="mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Cari peminjaman..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50 border-y border-slate-200">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Anggota</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Buku</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Tanggal Pinjam</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Jatuh Tempo</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Status</th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">Denda</th>
              <th className="px-4 py-3 text-center text-sm font-semibold text-slate-700">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {filteredLoans.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  Tidak ada data peminjaman
                </td>
              </tr>
            ) : (
              filteredLoans.map((loan) => (
                <tr key={loan.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 text-sm text-slate-900">{loan.member?.name}</td>
                  <td className="px-4 py-3 text-sm text-slate-900">{loan.book?.title}</td>
                  <td className="px-4 py-3 text-sm text-slate-600">
                    {new Date(loan.loan_date).toLocaleDateString('id-ID')}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600">
                    {new Date(loan.due_date).toLocaleDateString('id-ID')}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${
                        loan.status === 'returned'
                          ? 'bg-green-100 text-green-700'
                          : loan.status === 'overdue'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {loan.status === 'returned' ? (
                        <>
                          <CheckCircle className="w-3 h-3" />
                          <span>Dikembalikan</span>
                        </>
                      ) : loan.status === 'overdue' ? (
                        <>
                          <AlertCircle className="w-3 h-3" />
                          <span>Terlambat</span>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-3 h-3" />
                          <span>Dipinjam</span>
                        </>
                      )}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {loan.fine_amount > 0 ? (
                      <div className="flex items-center space-x-2">
                        <span className={loan.fine_paid ? 'text-green-600' : 'text-red-600'}>
                          {formatCurrency(loan.fine_amount)}
                        </span>
                        {loan.fine_paid && (
                          <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                            Lunas
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center space-x-2">
                      {loan.status === 'borrowed' && (
                        <button
                          onClick={() => handleReturn(loan)}
                          className="px-3 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                        >
                          Kembalikan
                        </button>
                      )}
                      {loan.fine_amount > 0 && !loan.fine_paid && (
                        <button
                          onClick={() => handlePayFine(loan)}
                          className="flex items-center space-x-1 px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                        >
                          <DollarSign className="w-3 h-3" />
                          <span>Bayar</span>
                        </button>
                      )}
                    </div>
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
