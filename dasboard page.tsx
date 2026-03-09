'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Plus, Users, User, Settings, Moon, Sun, MoreVertical,
  MessageCircle, Check, CheckCheck, Paperclip,
  Mic, Send, ArrowLeft, LogOut, X, Play, Square
} from 'lucide-react';
import { useStore, Chat, Message, User as UserType } from '@/lib/store';
import Link from 'next/link';
import io, { Socket } from 'socket.io-client';

export default function DashboardPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [messageInput, setMessageInput] = useState('');
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showContactSearch, setShowContactSearch] = useState(false);
  const [contactSearchQuery, setContactSearchQuery] = useState('');
  const [showGroupPermission, setShowGroupPermission] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const messageEndRef = useRef<HTMLDivElement>(null);
  
  // Socket & Real-time State
  const socketRef = useRef<Socket | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Voice Note State
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  const { 
    currentUser, isAuthenticated, chats, currentChat, theme, 
    toggleTheme, logout, sendMessage, setCurrentChat, searchUser,
    addContact, createChat, markAsRead, updateGroupSettings, users,
    onlineUsers, typingUsers, setUserOnline, setTypingStatus
  } = useStore();

  // --- SOCKET CONNECTION ---
  useEffect(() => {
    if (!currentUser) return;

    const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || '', {
      path: '/api/socket',
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('user-online', currentUser.id);
    });

    socket.on('status-change', ({ userId, status }) => {
      setUserOnline(userId, status);
    });

    socket.on('user-typing', ({ chatId, userId, isTyping }) => {
      setTypingStatus(chatId, userId, isTyping);
    });

    socket.on('message-read', ({ messageId }) => {
       if (currentChat) {
         markAsRead(currentChat.id, messageId);
       }
    });

    return () => {
      socket.disconnect();
    };
  }, [currentUser, setUserOnline, setTypingStatus, markAsRead, currentChat]);

  useEffect(() => {
    if (currentChat && socketRef.current) {
      socketRef.current.emit('join-chat', currentChat.id);
    }
  }, [currentChat]);

  useEffect(() => {
    if (!isAuthenticated) router.push('/');
  }, [isAuthenticated, router]);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentChat?.messages]);

  // --- HELPERS ---
  const filteredChats = chats.filter(chat => {
    const chatName = chat.type === 'group' 
      ? chat.name 
      : users.find(u => u.id === chat.participants.find(p => p !== currentUser?.id))?.name;
    return chatName?.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const foundUser = contactSearchQuery ? searchUser(contactSearchQuery) : null;

  // --- HANDLERS ---

  // Typing Indicator Handler
  const handleTyping = () => {
    if (!socketRef.current || !currentChat || !currentUser) return;

    if (!isTyping) {
      setIsTyping(true);
      socketRef.current.emit('typing', { 
        chatId: currentChat.id, 
        userId: currentUser.id, 
        isTyping: true 
      });
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socketRef.current?.emit('typing', { 
        chatId: currentChat.id, 
        userId: currentUser.id, 
        isTyping: false 
      });
    }, 2000);
  };

  // Text Message Handler
  const handleSendMessage = () => {
    if (!messageInput.trim() || !currentChat || !currentUser) return;
    
    sendMessage(currentChat.id, messageInput.trim());
    
    if (socketRef.current) {
      socketRef.current.emit('send-message', {
        id: `msg-${Date.now()}`,
        senderId: currentUser.id,
        chatId: currentChat.id,
        content: messageInput.trim(),
        timestamp: new Date(),
      });
    }

    setMessageInput('');
    setIsTyping(false);
    socketRef.current?.emit('typing', { 
      chatId: currentChat.id, 
      userId: currentUser.id, 
      isTyping: false 
    });
  };

  // Voice Note Handlers
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (e) => chunks.push(e.data);
      
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/ogg; codecs=opus' });
        sendVoiceMessage(blob);
        setRecordingTime(0);
        if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);

      // Timer for recording duration
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

    } catch (err) {
      alert('Tidak bisa mengakses mikrofon. Pastikan izin diberikan.');
      console.error(err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      setIsRecording(false);
      mediaRecorderRef.current = null;
    }
  };

  const sendVoiceMessage = (blob: Blob) => {
    if (!currentChat || !currentUser) return;
    
    // Create temporary URL for the blob
    const voiceUrl = URL.createObjectURL(blob);
    
    sendMessage(currentChat.id, 'Voice Note', 'voice', voiceUrl);
    
    if (socketRef.current) {
      // Note: Sending blob via socket needs base64 conversion or file upload logic for production
      socketRef.current.emit('send-message', {
        id: `msg-${Date.now()}`,
        senderId: currentUser.id,
        chatId: currentChat.id,
        content: 'Voice Note',
        type: 'voice',
        voiceUrl: voiceUrl,
        timestamp: new Date(),
      });
    }
  };

  const handleAddContact = () => {
    if (foundUser && currentUser) {
      addContact(foundUser.id);
      setContactSearchQuery('');
      setShowContactSearch(false);
    }
  };

  const handleCreateGroup = () => {
    if (currentUser) {
      const newChat = createChat([currentUser.id], 'group', 'Grup Baru');
      setCurrentChat(newChat);
      router.push('/create-group');
    }
  };

  const getOtherUser = (chat: Chat): UserType | undefined => {
    if (chat.type !== 'private') return undefined;
    const otherId = chat.participants.find(p => p !== currentUser?.id);
    return users.find(u => u.id === otherId);
  };

  const getChatName = (chat: Chat): string => {
    if (chat.type === 'group') return chat.name || 'Grup';
    return getOtherUser(chat)?.name || 'Unknown';
  };

  const getOnlineStatus = (chat: Chat): boolean => {
    if (chat.type === 'group') return false;
    const otherId = chat.participants.find(p => p !== currentUser?.id);
    return onlineUsers[otherId || ''] === 'online';
  };

  const getTypingStatus = (chat: Chat): boolean => {
    const otherId = chat.participants.find(p => p !== currentUser?.id);
    return typingUsers[`${chat.id}-${otherId}`] === true;
  };

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const renderMessageStatus = (msg: Message) => {
    if (msg.senderId !== currentUser?.id) return null;
    if (msg.isRead) return <CheckCheck className="w-4 h-4 text-blue-500" />;
    if (msg.status === 'delivered') return <CheckCheck className="w-4 h-4 text-gray-400" />;
    return <Check className="w-4 h-4 text-gray-400" />;
  };

  // Audio Play Logic
  const playAudio = (url: string) => {
    const audio = new Audio(url);
    audio.play();
  };

  if (!isAuthenticated || !currentUser) return null;

  return (
    <div className={`h-screen flex transition-colors duration-300 ${theme === 'dark' ? 'bg-gray-950' : 'bg-gray-100'}`}>
      
      {/* SIDEBAR */}
      <motion.div
        initial={false}
        animate={{ width: isMobile && selectedChat ? 0 : 'auto', opacity: isMobile && selectedChat ? 0 : 1 }}
        className={`w-full md:w-96 flex-shrink-0 ${theme === 'dark' ? 'bg-gray-900' : 'bg-white'} border-r ${theme === 'dark' ? 'border-gray-800' : 'border-gray-200'} flex flex-col relative overflow-hidden`}
      >
        {/* Header Sidebar */}
        <div className={`p-4 ${theme === 'dark' ? 'bg-gray-900' : 'bg-white'} border-b ${theme === 'dark' ? 'border-gray-800' : 'border-gray-200'}`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white font-bold text-lg">
                  {currentUser.name.charAt(0).toUpperCase()}
                </div>
                {currentUser.isDeveloper && (
                  <div className="absolute -bottom-1 -right-1 bg-blue-500 rounded-full p-1">
                    <Check className="w-3 h-3 text-white" strokeWidth={3} />
                  </div>
                )}
              </div>
              <div>
                <h2 className={`font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>{currentUser.name}</h2>
                {currentUser.isDeveloper && <p className="text-xs text-emerald-500">Akun developer resmi</p>}
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={toggleTheme} className={`p-2 rounded-full ${theme === 'dark' ? 'bg-gray-800 text-yellow-400' : 'bg-gray-100 text-gray-600'}`}>
                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </motion.button>
              <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => setShowSettings(!showSettings)} className={`p-2 rounded-full ${theme === 'dark' ? 'bg-gray-800 text-gray-400' : 'bg-gray-100 text-gray-600'}`}>
                <MoreVertical className="w-5 h-5" />
              </motion.button>
            </div>
          </div>
          
          <div className="relative">
            <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`} />
            <input
              type="text"
              placeholder="Cari percakapan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-10 pr-4 py-3 rounded-xl outline-none transition-all ${theme === 'dark' ? 'bg-gray-800 text-white focus:ring-2 focus:ring-emerald-500/30' : 'bg-gray-100 text-gray-900 focus:ring-2 focus:ring-emerald-500/30'}`}
            />
          </div>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto pb-20">
          {filteredChats.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center p-4">
              <MessageCircle className={`w-16 h-16 mb-4 ${theme === 'dark' ? 'text-gray-700' : 'text-gray-300'}`} />
              <p className={theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}>Belum ada percakapan</p>
            </div>
          ) : (
            <div className="p-2">
              {filteredChats.map((chat) => {
                const isOnline = getOnlineStatus(chat);
                const isTypingNow = getTypingStatus(chat);

                return (
                <motion.button
                  key={chat.id}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => { setSelectedChat(chat); setCurrentChat(chat); }}
                  className={`w-full p-3 rounded-xl flex items-center gap-3 transition-colors ${currentChat?.id === chat.id ? (theme === 'dark' ? 'bg-emerald-600/20' : 'bg-emerald-100') : (theme === 'dark' ? 'hover:bg-gray-800' : 'hover:bg-gray-50')}`}
                >
                  {/* Avatar with Indicator */}
                  <div className="relative flex-shrink-0">
                    {chat.type === 'group' ? (
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}>
                        <Users className={`w-6 h-6 ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`} />
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white font-bold">
                        {getChatName(chat).charAt(0).toUpperCase()}
                      </div>
                    )}
                    {isOnline && (
                      <motion.div 
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-gray-900 z-10" 
                      />
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0 text-left">
                    <div className="flex items-center justify-between">
                      <h3 className={`font-medium truncate ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                        {getChatName(chat)}
                      </h3>
                      {chat.lastMessage && (
                        <span className={`text-xs ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>
                          {formatTime(chat.lastMessage.timestamp)}
                        </span>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-1">
                       {isTypingNow ? (
                         <p className="text-sm text-emerald-500 italic truncate">
                           sedang mengetik...
                         </p>
                       ) : (
                        <>
                          {chat.lastMessage?.senderId === currentUser.id && renderMessageStatus(chat.lastMessage)}
                          <p className={`text-sm truncate ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                            {chat.lastMessage?.type === 'voice' ? '🎤 Voice Note' : chat.lastMessage?.content || 'Belum ada pesan'}
                          </p>
                        </>
                       )}
                    </div>
                  </div>
                </motion.button>
              )})}
            </div>
          )}
        </div>

        {/* FAB Button */}
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setShowAddMenu(!showAddMenu)}
          className="absolute bottom-6 right-6 w-14 h-14 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-full shadow-lg shadow-emerald-500/30 flex items-center justify-center text-white z-20"
        >
          <motion.div animate={{ rotate: showAddMenu ? 45 : 0 }} transition={{ duration: 0.2 }}>
            <Plus className="w-6 h-6" />
          </motion.div>
        </motion.button>
      </motion.div>

      {/* Add Menu Popup */}
      <AnimatePresence>
        {showAddMenu && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            className={`fixed bottom-24 right-6 w-56 rounded-2xl shadow-xl z-50 ${theme === 'dark' ? 'bg-gray-800 border border-gray-700' : 'bg-white border border-gray-200'}`}
          >
            <div className="p-2">
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => { setShowContactSearch(true); setShowAddMenu(false); }} className={`w-full p-3 rounded-xl flex items-center gap-3 ${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}>
                <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center"><User className="w-5 h-5 text-white" /></div>
                <div className="text-left">
                  <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Tambah Kontak</p>
                  <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>Cari @username</p>
                </div>
              </motion.button>
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleCreateGroup} className={`w-full p-3 rounded-xl flex items-center gap-3 ${theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}>
                <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center"><Users className="w-5 h-5 text-white" /></div>
                <div className="text-left">
                  <p className={`font-medium ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Buat Grup</p>
                  <p className={`text-xs ${theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>Buat grup dengan teman</p>
                </div>
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Contact Search Modal */}
      <AnimatePresence>
        {showContactSearch && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} className={`w-full max-w-md rounded-2xl p-6 ${theme === 'dark' ? 'bg-gray-900' : 'bg-white'}`}>
              <div className="flex items-center justify-between mb-4">
                <h3 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>Tambah Kontak</h3>
                <button onClick={() => setShowContactSearch(false)} className={theme === 'dark' ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-700'}><X className="w-5 h-5" /></button>
              </div>
              <div className="relative mb-4">
                <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`} />
                <input type="text" placeholder="Cari dengan @username" value={contactSearchQuery} onChange={(e) => setContactSearchQuery(e.target.value)} className={`w-fu