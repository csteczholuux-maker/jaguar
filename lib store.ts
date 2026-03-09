import { create } from 'zustand';
import { supabase } from './supabase'; // Import jembatan yang tadi dibuat

export interface User {
  id: string;
  email: string;
  name: string;
  username: string;
  avatar?: string;
  isDeveloper: boolean;
  isBanned: boolean;
}

export interface Message {
  id: string;
  sender_id: string;
  chat_id: string;
  content: string;
  type: 'text' | 'voice';
  voice_url?: string;
  is_read: boolean;
  created_at: string;
}

export interface Chat {
  id: string;
  type: 'private' | 'group';
  name?: string;
  participants: string[];
  messages: Message[];
  lastMessage?: Message;
}

interface AppState {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  
  currentUser: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<{ error?: string }>;
  register: (name: string, email: string, password: string) => Promise<{ error?: string }>;
  logout: () => void;
  
  chats: Chat[];
  currentChat: Chat | null;
  fetchChats: () => Promise<void>;
  setCurrentChat: (chat: Chat | null) => void;
  sendMessage: (chatId: string, content: string, type?: 'text' | 'voice', voiceUrl?: string) => Promise<void>;
  
  onlineUsers: Record<string, 'online' | 'offline'>;
  typingUsers: Record<string, boolean>;
  setUserOnline: (userId: string, status: 'online' | 'offline') => void;
  setTypingStatus: (chatId: string, userId: string, isTyping: boolean) => void;
}

export const useStore = create<AppState>((set, get) => ({
  theme: 'dark',
  toggleTheme: () => set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),
  
  currentUser: null,
  isAuthenticated: false,
  
  // LOGIN BENERAN KE SUPABASE
  login: async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    
    // Ambil data profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.user.id)
      .single();
    
    if (profile?.is_banned) {
      await supabase.auth.signOut();
      return { error: 'Akun ini telah dibanned' };
    }

    const userData: User = {
      id: data.user.id,
      email: data.user.email!,
      name: profile?.full_name || 'User',
      username: profile?.username || 'user',
      avatar: profile?.avatar_url,
      isDeveloper: profile?.is_developer || false,
      isBanned: false,
    };

    set({ currentUser: userData, isAuthenticated: true });
    return {};
  },
  
  // REGISTER BENERAN KE SUPABASE
  register: async (name, email, password) => {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return { error: error.message };
    
    if (data.user) {
      await supabase.from('profiles').insert({
        id: data.user.id,
        full_name: name,
        username: email.split('@')[0] + Math.floor(Math.random() * 1000),
      });
    }
    return {};
  },
  
  logout: async () => {
    await supabase.auth.signOut();
    set({ currentUser: null, isAuthenticated: false, chats: [], currentChat: null });
  },
  
  chats: [],
  currentChat: null,
  
  // AMBIL DATA CHAT DARI DATABASE
  fetchChats: async () => {
    const user = get().currentUser;
    if (!user) return;

    const { data: participations } = await supabase
      .from('participants')
      .select('chat_id')
      .eq('user_id', user.id);

    if (!participations || participations.length === 0) return;
    const chatIds = participations.map(p => p.chat_id);

    const { data: chatsData } = await supabase
      .from('chats')
      .select('*')
      .in('id', chatIds);

    const formattedChats: Chat[] = [];
    
    for (const chat of chatsData || []) {
      const { data: messages } = await supabase
        .from('messages')
        .select('*')
        .eq('chat_id', chat.id)
        .order('created_at', { ascending: true });

      const { data: participants } = await supabase
        .from('participants')
        .select('user_id')
        .eq('chat_id', chat.id);

      formattedChats.push({
        id: chat.id,
        type: chat.type,
        name: chat.name,
        participants: participants?.map(p => p.user_id) || [],
        messages: messages || [],
        lastMessage: messages?.[messages.length - 1],
      });
    }

    set({ chats: formattedChats });
  },
  
  setCurrentChat: (chat) => set({ currentChat: chat }),
  
  // KIRIM PESAN KE DATABASE
  sendMessage: async (chatId, content, type = 'text', voiceUrl) => {
    const user = get().currentUser;
    if (!user) return;

    await supabase
      .from('messages')
      .insert({
        chat_id: chatId,
        sender_id: user.id,
        content,
        type,
        voice_url: voiceUrl,
      });
  },
  
  onlineUsers: {},
  typingUsers: {},
  setUserOnline: (userId, status) => set((state) => ({
    onlineUsers: { ...state.onlineUsers, [userId]: status }
  })),
  setTypingStatus: (chatId, userId, isTyping) => {
    const key = `${chatId}-${userId}`;
    set((state) => ({
      typingUsers: { ...state.typingUsers, [key]: isTyping }
    }));
  },
}));

// LISTENER REALTIME: Ini yang bikin chat masuk otomatis tanpa refresh
supabase.channel('public:messages')
  .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
    const newMsg = payload.new as Message;
    
    useStore.setState((prev) => ({
      chats: prev.chats.map(c => 
        c.id === newMsg.chat_id 
          ? { ...c, messages: [...c.messages, newMsg], lastMessage: newMsg }
          : c
      ),
      currentChat: prev.currentChat?.id === newMsg.chat_id
        ? { ...prev.currentChat, messages: [...prev.currentChat.messages, newMsg], lastMessage: newMsg }
        : prev.currentChat
    }));
  })
  .subscribe();