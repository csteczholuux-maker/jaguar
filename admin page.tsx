'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Users, UserX, UserCheck, AlertTriangle, Menu, X,
  Search, Calendar, Check, Ban, RefreshCw, MessageSquare, Image
} from 'lucide-react';
import { useStore, BanRecord, Report } from '@/lib/store';

export default function AdminPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'ban' | 'unban' | 'reports'>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [banUsername, setBanUsername] = useState('');
  const [banType, setBanType] = useState<'permanent' | 'temporary' | 'spam'>('permanent');
  const [banDate, setBanDate] = useState('');
  const [unbanUsername, setUnbanUsername] = useState('');
  const [unbanDate, setUnbanDate] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  
  const { 
    currentUser, isAuthenticated, theme, banRecords, reports,
    banUser, unbanUser, getStats, resolveReport, users
  } = useStore();

  const stats = getStats();

  useEffect(() => {
    if (!isAuthenticated || !currentUser?.isDeveloper) {
      router.push('/');
    }
  }, [isAuthenticated, currentUser, router]);

  const handleBanUser = async () => {
    if (!banUsername) return;
    
    const result = await banUser(
      banUsername, 
      banType, 
      banDate ? new Date(banDate) : undefined
    );
    
    if (result.success) {
      setSuccessMessage('User berhasil dibanned');
      setShowSuccess(true);
      setBanUsername('');
      setTimeout(() => setShowSuccess(false), 2000);
    } else {
      alert(result.error);
    }
  };

  const handleUnbanUser = async () => {
    if (!unbanUsername) return;
    
    const result = await unbanUser(unbanUsername);
    
    if (result.success) {
      setSuccessMessage('User berhasil dipulihkan');
      setShowSuccess(true);
      setUnbanUsername('');
      setTimeout(() => setShowSuccess(false), 2000);
    }
  };

  if (!isAuthenticated || !currentUser?.isDeveloper) return null;

  const statCards = [
    { label: 'Jumlah User', value: stats.totalUsers, icon: Users, color: 'from-blue-500 to-blue-600' },
    { label: 'User Ban', value: stats.bannedUsers, icon: UserX, color: 'from-red-500 to-red-600' },
    { label: 'User Normal', value: stats.normalUsers, icon: UserCheck, color: 'from-emerald-500 to-emerald-600' },
    { label: 'User Pulih', value: stats.recoveredUsers, icon: RefreshCw, color: 'from-purple-500 to-purple-600' },
    { label: 'Pelanggaran', value: stats.violations, icon: AlertTriangle, color: 'from-orange-500 to-orange-600' },
  ];

  return (
    <div className={`min-h-screen flex transition-colors duration-300 ${
      theme === 'dark' ? 'bg-gray-950' : 'bg-gray-100'
    }`}>
      {/* Sidebar */}
      <AnimatePresence>
        {(sidebarOpen || !sidebarOpen) && (
          <motion.div
            initial={{ x: -280 }}
            animate={{ x: sidebarOpen ? 0 : 0 }}
            exit={{ x: -280 }}
            className={`fixed md:relative z-30 w-64 h-full ${
              theme === 'dark' ? 'bg-gray-900' : 'bg-white'
            } border-r ${theme === 'dark' ? 'border-gray-800' : 'border-gray-200'} ${
              sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
            } transition-transform`}
          >
            <div className="p-4">
              <div className="flex items-center justify-between mb-6">
                <h2 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  Panel Admin
                </h2>
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="md:hidden"
                >
                  <X className={theme === 'dark' ? 'text-white' : 'text-gray-900'} />
                </button>
              </div>
              
              <nav className="space-y-2">
                {[
                  { id: 'dashboard', label: 'Dashboard', icon: Users },
                  { id: 'ban', label: 'Banned User', icon: UserX },
                  { id: 'unban', label: 'Pulih Akun', icon: UserCheck },
                  { id: 'reports', label: 'Laporan', icon: MessageSquare },
                ].map((item) => (
                  <motion.button
                    key={item.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setActiveTab(item.id as typeof activeTab);
                      setSidebarOpen(false);
                    }}
                    className={`w-full p-3 rounded-xl flex items-center gap-3 transition-colors ${
                      activeTab === item.id
                        ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white'
                        : theme === 'dark' 
                          ? 'bg-gray-800 text-gray-300 hover:bg-gray-700' 
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <item.icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </motion.button>
                ))}
              </nav>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className={`sticky top-0 z-20 p-4 ${
          theme === 'dark' ? 'bg-gray-900' : 'bg-white'
        } border-b ${theme === 'dark' ? 'border-gray-800' : 'border-gray-200'}`}>
          <div className="flex items-center gap-3">
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className={`p-2 rounded-full md:hidden ${
                theme === 'dark' ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-900'
              }`}
            >
              <Menu className="w-5 h-5" />
            </motion.button>
            
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center">
                <Users className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  {activeTab === 'dashboard' ? 'Dashboard' : 
                   activeTab === 'ban' ? 'Banned User' :
                   activeTab === 'unban' ? 'Pulih Akun User' : 'Laporan'}
                </h1>
                <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                  {currentUser.name} - Akun Developer Resmi
                </p>
              </div>
            </div>
            
            <div className="ml-auto">
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => router.push('/dashboard')}
                className={`p-2 rounded-full ${
                  theme === 'dark' ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-900'
                }`}
              >
                <ArrowLeft className="w-5 h-5" />
              </motion.button>
            </div>
          </div>
        </div>

        {/* Success Modal */}
        <AnimatePresence>
          {showSuccess && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.8 }}
                className="flex flex-col items-center"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                  className="w-24 h-24 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/30"
                >
                  <Check className="w-12 h-12 text-white" strokeWidth={3} />
                </motion.div>
                <p className={`mt-4 text-lg font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  {successMessage}
                </p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Content */}
        <div className="flex-1 p-4 overflow-y-auto">
          {/* Dashboard Tab */}
          {activeTab === 'dashboard' && (
            <div className="max-w-6xl mx-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
                {statCards.map((stat, index) => (
                  <motion.div
                    key={stat.label}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    whileHover={{ scale: 1.02 }}
                    className={`p-4 rounded-2xl bg-gradient-to-br ${stat.color} text-white`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <stat.icon className="w-8 h-8 opacity-80" />
                      <span className="text-3xl font-bold">{stat.value}</span>
                    </div>
                    <p className="text-sm opacity-80">{stat.label}</p>
                  </motion.div>
                ))}
              </div>
              
              {/* Recent Activity */}
              <div className={`p-6 rounded-2xl ${
                theme === 'dark' ? 'bg-gray-900' : 'bg-white'
              }`}>
                <h3 className={`text-lg font-semibold mb-4 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  Aktivitas Terbaru
                </h3>
                
                {banRecords.length === 0 ? (
                  <p className={`text-center py-8 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>
                    Belum ada aktivitas
                  </p>
                ) : (
                  <div className="space-y-3">
                    {banRecords.slice(-5).reverse().map((record) => (
                      <div
                        key={record.id}
                        className={`p-3 rounded-xl flex items-center gap-3 ${
                          theme === 'dark' ? 'bg-gray-800' : 'bg-gray-100'
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          record.unbannedAt 
                            ? 'bg-emerald-500/20' 
                            : 'bg-red-500/20'
                        }`}>
                          {record.unbannedAt ? (
                            <UserCheck className="w-5 h-5 text-emerald-500" />
                          ) : (
                            <Ban className="w-5 h-5 text-red-500" />
                          )}
                        </div>
                        <div className="flex-1">
                          <p className={theme === 'dark' ? 'text-white' : 'text-gray-900'}>
                            @{record.username}
                          </p>
                          <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                            {record.unbannedAt ? 'Dipulihkan' : `Dibanned - ${record.type}`}
                          </p>
                        </div>
                        <span className={`text-xs ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>
                          {new Date(record.bannedAt).toLocaleDateString('id-ID')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Ban User Tab */}
          {activeTab === 'ban' && (
            <div className="max-w-2xl mx-auto">
              <div className={`p-6 rounded-2xl ${
                theme === 'dark' ? 'bg-gray-900' : 'bg-white'
              }`}>
                <h3 className={`text-lg font-semibold mb-6 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  Banned User
                </h3>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className={`text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                      @username
                    </label>
                    <div className="relative">
                      <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 ${
                        theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
                      }`} />
                      <input
                        type="text"
                        value={banUsername}
                        onChange={(e) => setBanUsername(e.target.value)}
                        placeholder="Masukkan @username"
                        className={`w-full pl-10 pr-4 py-3 rounded-xl outline-none transition-all ${
                          theme === 'dark'
                            ? 'bg-gray-800 text-white focus:ring-2 focus:ring-red-500/30'
                            : 'bg-gray-100 text-gray-900 focus:ring-2 focus:ring-red-500/30'
                        }`}
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <label className={`text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                      Jenis Banned
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'permanent', label: 'Permanen' },
                        { id: 'temporary', label: 'Sementara' },
                        { id: 'spam', label: 'Spam' },
                      ].map((type) => (
                        <motion.button
                          key={type.id}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setBanType(type.id as typeof banType)}
                          className={`p-3 rounded-xl border transition-colors ${
                            banType === type.id
                              ? 'bg-red-500 border-red-500 text-white'
                              : theme === 'dark'
                                ? 'bg-gray-800 border-gray-700 text-gray-300'
                                : 'bg-gray-100 border-gray-200 text-gray-700'
                          }`}
                        >
                          {type.label}
                        </motion.button>
                      ))}
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <label className={`text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                      Tanggal Banned
                    </label>
                    <div className="relative">
                      <Calendar className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 ${
                        theme === 'dark' ? 'text-gray-500' : 'text-gray-400'
                      }`} />
                      <input
                        type="date"
                        value={banDate}
                        onChange={(e) => setBanDate(e.target.value)}
                        className={`w-full pl-10 pr-4 py-3 rounded-xl outline-none transition-all ${
                          theme === 'dark'
                            ? 'bg-gray-800 text-white focus:ring-2 focus:ring-red-500/30'
                            : 'bg-gray-100 text-gray-900 focus:ring-2 focus:ring-red-500/30'
                        }`}
                      />
                    </div>
                  </div>
                  
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleBanUser}
                    className="w-full py-4 bg-gradient-to-r from-red-500 to-red-600 text-white font-semibold rounded-xl shadow-lg shadow-red-500/30 flex items-center justify-center gap-2"
                  >
                    <Ban className="w-5 h-5" />
                    Banned User
                  </motion.button>
                </div>
              </div>
              
              {/* Ban Records Table */}
              <div className={`mt-6 p-6 rounded-2xl ${
                theme === 'dark' ? 'bg-gray-900' : 'bg-white'
              }`}>
                <h3 className={`text-lg font-semibold mb-4 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                  Riwayat Banned
                </h3>
                
                {banRecords.filter(b => !b.unbannedAt).length === 0 ? (
                  <p className={`text-center py-8 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>
                    Belum ada user yang dibanned
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className={theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}>
                          <th className="text-left p-2 text-sm">Username</th>
                          <th className="text-left p-2 text-sm">Tipe</th>
                          <th className="text-left p-2 text-sm">Tanggal</th>
                          <th className="text-left p-2 text-sm">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {banRecords.filter(b => !b.unbannedAt).map((record) => (
                          <tr key={record.id} className={`border-t ${
                            theme === 'dark' ? 'border-gray-800' : 'border-gray-200'
                          }`}>
                            <td className={`p-3 ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                              @{record.username}
                            </td>
                            <td className="p-3">
                              <span className={`px-2 py-1 rounded-full text-xs ${
                                record.type === 'permanent' ? 'bg-red-500/20 text-red-500' :
                                record.type === 'temporary' ? 'bg-yellow-500/20 text-yellow-500' :
                                'bg-orange-500/20 text-orange-500'
                              }`}>
                                {record.type}
                              </span>
                            </td>
                            <td className={`p-3 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                              {new Date(record.bannedAt).toLocaleDateString('id-ID')}
                            </td>
                            <td className="p-3">
                              <span className="px-2 py-1 rounded-full text-xs bg-red-500/20 text-red-500">
                                Banned
                              </span>
                            </td>
                          </tr>
                        ))}
         