'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, ArrowRight, Check, X, Users, Camera, ChevronRight
} from 'lucide-react';
import { useStore } from '@/lib/store';

export default function CreateGroupPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [groupName, setGroupName] = useState('');
  const [groupAvatar, setGroupAvatar] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  
  const { currentUser, users, chats, createChat, setCurrentChat } = useStore();
  const theme = useStore(state => state.theme);

  const availableUsers = users.filter(u => u.id !== currentUser?.id && !u.isBanned);

  useEffect(() => {
    if (!currentUser) {
      router.push('/');
    }
  }, [currentUser, router]);

  const toggleMember = (userId: string) => {
    setSelectedMembers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleCreateGroup = () => {
    if (!currentUser) return;
    
    const newChat = createChat(
      [currentUser.id, ...selectedMembers],
      'group',
      groupName || 'Grup Baru',
      groupAvatar || undefined
    );
    
    setShowSuccess(true);
    
    setTimeout(() => {
      setCurrentChat(newChat);
      router.push('/dashboard');
    }, 2000);
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      theme === 'dark' ? 'bg-gray-950' : 'bg-gray-50'
    }`}>
      {/* Header */}
      <div className={`sticky top-0 z-10 p-4 ${
        theme === 'dark' ? 'bg-gray-900' : 'bg-white'
      } border-b ${theme === 'dark' ? 'border-gray-800' : 'border-gray-200'}`}>
        <div className="flex items-center gap-3">
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => step > 1 ? setStep(step - 1) : router.back()}
            className={`p-2 rounded-full ${
              theme === 'dark' ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-900'
            }`}
          >
            <ArrowLeft className="w-5 h-5" />
          </motion.button>
          
          <div>
            <h1 className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
              {step === 1 ? 'Pilih Anggota' : step === 2 ? 'Nama Grup' : 'Izin Grup'}
            </h1>
            <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
              {selectedMembers.length} anggota dipilih
            </p>
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {showSuccess ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center h-[80vh]"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              className="relative w-32 h-32"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-full" />
              <motion.div
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ delay: 0.3, duration: 0.5 }}
                className="absolute inset-0 flex items-center justify-center"
              >
                <Check className="w-16 h-16 text-white" strokeWidth={3} />
              </motion.div>
              
              {/* Ripple effects */}
              {[1, 2].map((i) => (
                <motion.div
                  key={i}
                  initial={{ scale: 1, opacity: 0.5 }}
                  animate={{ scale: 2.5, opacity: 0 }}
                  transition={{ delay: 0.3 + i * 0.2, duration: 0.8 }}
                  className="absolute inset-0 bg-emerald-400 rounded-full"
                />
              ))}
            </motion.div>
            
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className={`mt-6 text-xl font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}
            >
              Grup Berhasil Dibuat!
            </motion.p>
          </motion.div>
        ) : (
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            {/* Step 1: Select Members */}
            {step === 1 && (
              <div className="p-4">
                {availableUsers.length === 0 ? (
                  <div className="text-center py-12">
                    <Users className={`w-16 h-16 mx-auto mb-4 ${
                      theme === 'dark' ? 'text-gray-700' : 'text-gray-300'
                    }`} />
                    <p className={theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}>
                      Belum ada kontak
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {availableUsers.map((user) => (
                      <motion.button
                        key={user.id}
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.99 }}
                        onClick={() => toggleMember(user.id)}
                        className={`w-full p-3 rounded-xl flex items-center gap-3 transition-colors ${
                          selectedMembers.includes(user.id)
                            ? theme === 'dark' ? 'bg-emerald-600/20 border border-emerald-500' : 'bg-emerald-100 border border-emerald-500'
                            : theme === 'dark' ? 'bg-gray-900 hover:bg-gray-800' : 'bg-white hover:bg-gray-50 border border-gray-200'
                        }`}
                      >
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white font-bold">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        
                        <div className="flex-1 text-left">
                          <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                            {user.name}
                          </p>
                          <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                            @{user.username}
                          </p>
                        </div>
                        
                        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                          selectedMembers.includes(user.id)
                            ? 'bg-emerald-500 border-emerald-500'
                            : theme === 'dark' ? 'border-gray-600' : 'border-gray-300'
                        }`}>
                          {selectedMembers.includes(user.id) && (
                            <Check className="w-4 h-4 text-white" />
                          )}
                        </div>
                      </motion.button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Group Name */}
            {step === 2 && (
              <div className="p-6">
                <div className="flex flex-col items-center mb-6">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="relative mb-4"
                  >
                    <div className={`w-28 h-28 rounded-full flex items-center justify-center ${
                      theme === 'dark' ? 'bg-gray-800' : 'bg-gray-200'
                    }`}>
                      {groupAvatar ? (
                        <img src={groupAvatar} alt="Avatar" className="w-full h-full rounded-full object-cover" />
                      ) : (
                        <Camera className={`w-10 h-10 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`} />
                      )}
                    </div>
                    <div className="absolute bottom-0 right-0 w-9 h-9 bg-emerald-500 rounded-full flex items-center justify-center border-4 border-gray-950">
                      <Camera className="w-4 h-4 text-white" />
                    </div>
                  </motion.button>
                  
                  <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                    Tap untuk mengubah foto
                  </p>
                </div>
                
                <div className="space-y-2">
                  <label className={`text-sm font-medium ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Nama grup (opsional)
                  </label>
                  <input
                    type="text"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="Masukkan nama grup"
                    className={`w-full px-4 py-4 rounded-xl outline-none transition-all ${
                      theme === 'dark'
                        ? 'bg-gray-800 text-white focus:ring-2 focus:ring-emerald-500/30'
                        : 'bg-gray-100 text-gray-900 focus:ring-2 focus:ring-emerald-500/30'
                    }`}
                  />
                </div>
                
                {/* Selected Members Preview */}
                <div className="mt-6">
                  <p className={`text-sm font-medium mb-3 ${theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>
                    Anggota ({selectedMembers.length})
                  </p>
                  <div className="flex -space-x-2 overflow-hidden">
                    {selectedMembers.slice(0, 5).map((userId, index) => {
                      const user = users.find(u => u.id === userId);
                      return (
                        <div
                          key={userId}
                          className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white font-bold text-sm border-2 border-gray-950"
                          style={{ zIndex: 5 - index }}
                        >
                          {user?.name.charAt(0).toUpperCase()}
                        </div>
                      );
                    })}
                    {selectedMembers.length > 5 && (
                      <div className="w-10 h-10 rounded-full bg-gray-600 flex items-center justify-center text-white text-xs font-bold border-2 border-gray-950">
                        +{selectedMembers.length - 5}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Group Permissions */}
            {step === 3 && (
              <div className="p-4 space-y-3">
                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  className={`w-full p-4 rounded-xl flex items-center gap-4 ${
                    theme === 'dark' ? 'bg-gray-900' : 'bg-white border border-gray-200'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center">
                    <Check className="w-5 h-5 text-emerald-500" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                      Edit pengaturan grup
                    </p>
                    <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                      Nama, ikon, deskripsi, timer, pesan sementara
                    </p>
                  </div>
                  <ChevronRight className={`w-5 h-5 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`} />
                </motion.button>
                
                <motion.button
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  className={`w-full p-4 rounded-xl flex items-center gap-4 ${
                    theme === 'dark' ? 'bg-gray-900' : 'bg-white border border-gray-200'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                    <Users className="w-5 h-5 text-blue-500" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                      Mengirim pesan baru
                    </p>
                    <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                      Kontrol siapa yang bisa mengirim pesan
                    </p>
                  </div>
                  <ChevronRight className={`w-5 h-5 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`} />
                </motion.button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Action */}
      {!showSuccess && (
        <div className={`fixed bottom-0 left-0 right-0 p-4 ${
          theme === 'dark' ? 'bg-gray-900' : 'bg-white'
        } border-t ${theme === 'dark' ? 'border-gray-800' : 'border-gray-200'}`}>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              if (step < 3) {
                setStep(step + 1);
              } else {
                handleCreateGroup();
              }
            }}
            disabled={step === 1 && selectedMembers.length === 0}
            className="w-full py-4 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-semibold rounded-xl shadow-lg shadow-emerald-500/30 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {step === 3 ? (
              <>
                <Check className="w-5 h-5" />
                Buat Grup
              </>
            ) : (
              <>
                Lanjutkan
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </motion.button>
        </div>
      )}
    </div>
  );
}