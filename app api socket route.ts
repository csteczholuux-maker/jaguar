// app/api/socket/route.ts
import { NextApiRequest, NextApiResponse } from 'next';
import { Server } from 'socket.io';
import type { User, Message } from '@/lib/store';

// Global variable to store the server instance
let io: Server;

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!io) {
    // @ts-ignore
    io = new Server(res.socket.server, {
      path: '/api/socket',
      addTrailingSlash: false,
    });

    io.on('connection', (socket) => {
      console.log('A user connected:', socket.id);

      // 1. User Online Status
      socket.on('user-online', (userId: string) => {
        socket.join(`user-${userId}`);
        socket.data.userId = userId;
        // Broadcast to all clients that this user is online
        io.emit('status-change', { userId, status: 'online' });
      });

      // 2. Typing Indicator
      socket.on('typing', ({ chatId, userId, isTyping }) => {
        // Broadcast to specific chat room except sender
        socket.to(chatId).emit('user-typing', { userId, isTyping });
      });

      // 3. Send Message (Real-time)
      socket.on('send-message', (message: Message) => {
        // Add message to the chat room
        io.to(message.chatId).emit('receive-message', message);
        
        // Update last message preview in chat list
        io.emit('chat-updated', { chatId: message.chatId, lastMessage: message });
      });

      // 4. Read Receipts (Blue Tick)
      socket.on('mark-read', ({ chatId, messageId, userId }) => {
        io.to(chatId).emit('message-read', { messageId, userId });
      });

      // 5. Join Chat Room
      socket.on('join-chat', (chatId: string) => {
        socket.join(chatId);
        console.log(`User joined chat: ${chatId}`);
      });

      // 6. Handle Disconnect (User Offline)
      socket.on('disconnect', () => {
        const userId = socket.data.userId;
        if (userId) {
          io.emit('status-change', { userId, status: 'offline' });
          console.log('User disconnected:', userId);
        }
      });
    });

    // @ts-ignore
    res.socket.server.io = io;
  }
  res.end();
}