import { useState } from 'react';
import { BookOpen, Users, DollarSign, FileText, TrendingUp } from 'lucide-react';
import Dashboard from './components/Dashboard';
import Members from './components/Members';
import Books from './components/Books';
import Loans from './components/Loans';
import Transactions from './components/Transactions';

type Tab = 'dashboard' | 'members' | 'books' | 'loans' | 'transactions';

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');

  const tabs = [
    { id: 'dashboard' as Tab, label: 'Dashboard', icon: TrendingUp },
    { id: 'members' as Tab, label: 'Anggota', icon: Users },
    { id: 'books' as Tab, label: 'Buku', icon: BookOpen },
    { id: 'loans' as Tab, label: 'Peminjaman', icon: FileText },
    { id: 'transactions' as Tab, label: 'Transaksi', icon: DollarSign },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'members':
        return <Members />;
      case 'books':
        return <Books />;
      case 'loans':
        return <Loans />;
      case 'transactions':
        return <Transactions />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <nav className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <BookOpen className="w-8 h-8 text-blue-600" />
              <div>
                <h1 className="text-xl font-bold text-slate-900">Sistem Keuangan Perpustakaan</h1>
                <p className="text-xs text-slate-500">Manajemen Perpustakaan Kampus</p>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex space-x-1 bg-white p-1 rounded-lg shadow-sm mb-6">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center space-x-2 px-4 py-2.5 rounded-md transition-all ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-sm font-medium">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="bg-white rounded-lg shadow-sm">
          {renderContent()}
        </div>
      </div>
    </div>
  );
}

export default App;
