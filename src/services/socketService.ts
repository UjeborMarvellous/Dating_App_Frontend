import { io, Socket } from 'socket.io-client';
import { Message } from '../types';

const SOCKET_URL = window.location.hostname === 'localhost' ? 'http://localhost:3001' : '/';

class SocketClientService {
  private socket: Socket | null = null;
  private listeners: { [key: string]: Function[] } = {};

  connect(userId: string) {
    if (this.socket) return;
    
    console.log('[SOCKET] Connecting to:', SOCKET_URL, 'for user:', userId);

    this.socket = io(SOCKET_URL, {
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 10
    });

    this.socket.on('connect', () => {
      console.log('[SOCKET] Connected to server! ID:', this.socket?.id);
      this.socket?.emit('identify', userId);
    });

    this.socket.on('connect_error', (err) => {
        console.error('[SOCKET] Connection error:', err.message);
    });

    this.socket.on('new_message', (data: { chatKey: string, message: Message, xpGain?: number, level?: number }) => {
      this.trigger('new_message', data);
    });

    this.socket.on('message_updated', (data: { chatKey: string, messageId: string, updates: any }) => {
      this.trigger('message_updated', data);
    });

    this.socket.on('unread_update', (data: { chatKey: string, unreadCount: number }) => {
      this.trigger('unread_update', data);
    });

    this.socket.on('user_status', (data: { userId: string, status: string, lastSeen?: number }) => {
      this.trigger('user_status', data);
    });

    this.socket.on('typing_status', (data: { chatKey: string, userId: string, isTyping: boolean }) => {
      this.trigger('typing_status', data);
    });

    this.socket.on('xp_update', (data: { chatKey: string, xp: number, level: number, xpGain: number }) => {
      this.trigger('xp_update', data);
    });

    this.socket.on('unmatched', (data: { userId: string, partnerId: string }) => {
        this.trigger('unmatched', data);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  joinChat(chatKey: string) {
    this.socket?.emit('join_chat', chatKey);
  }

  setTyping(chatKey: string, userId: string, isTyping: boolean) {
    this.socket?.emit('typing', { chatKey, userId, isTyping });
  }

  on(event: string, callback: Function) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    if (!this.listeners[event].includes(callback)) {
        this.listeners[event].push(callback);
    }
  }

  off(event: string, callback: Function) {
    if (this.listeners[event]) {
        this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
    }
  }

  private trigger(event: string, data: any) {
    if (this.listeners[event]) {
        this.listeners[event].forEach(cb => cb(data));
    }
  }
}

export const socketService = new SocketClientService();
