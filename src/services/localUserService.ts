import { UserProfile, ChatSession, Message, UserRelationship } from '../types';

const API_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export const localUserService = {
  async getUser(id: string): Promise<UserProfile | null> {
    try {
      const response = await fetch(`${API_URL}/users/${id}`);
      if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error(`Error fetching user: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error("Local DB GetUser Error:", error);
      throw error;
    }
  },

  async getAllUsers(): Promise<UserProfile[]> {
    try {
      const response = await fetch(`${API_URL}/users`);
      if (!response.ok) throw new Error(`Error fetching users: ${response.statusText}`);
      return await response.json();
    } catch (error) {
      console.error("Local DB GetAllUsers Error:", error);
      throw error; // Throw instead of returning []
    }
  },

  async createUser(id: string, data: UserProfile): Promise<UserProfile> {
    try {
      const response = await fetch(`${API_URL}/users/${id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error(`Error creating user: ${response.statusText}`);
      return await response.json();
    } catch (error) {
      console.error("Local DB CreateUser Error:", error);
      throw error;
    }
  },

  async updateUser(id: string, updates: Partial<UserProfile>): Promise<UserProfile> {
    try {
      const response = await fetch(`${API_URL}/users/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      });
      if (!response.ok) throw new Error(`Error updating user: ${response.statusText}`);
      return await response.json();
    } catch (error) {
      console.error("Local DB UpdateUser Error:", error);
      throw error;
    }
  },

  async heartbeat(id: string): Promise<void> {
    try {
      await fetch(`${API_URL}/users/${id}/heartbeat`, { method: 'POST' });
    } catch (error) {
      console.error("Heartbeat Error:", error);
    }
  },

  async getRelationships(userId: string): Promise<UserRelationship[]> {
    try {
        const response = await fetch(`${API_URL}/relationships/${userId}`);
        if (!response.ok) throw new Error(`Error fetching relationships: ${response.statusText}`);
        return await response.json();
    } catch (error) {
        console.error("Local DB GetRelationships Error:", error);
        return [];
    }
  },

  async updateRelationship(sourceId: string, targetId: string, level: number): Promise<void> {
    try {
        const response = await fetch(`${API_URL}/relationships`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ sourceId, targetId, level }),
        });
        if (!response.ok) throw new Error(`Error updating relationship: ${response.statusText}`);
    } catch (error) {
        console.error("Local DB UpdateRelationship Error:", error);
        throw error;
    }
  },

  async getChats(userId: string): Promise<ChatSession[]> {
      try {
          const response = await fetch(`${API_URL}/chats/${userId}?t=${Date.now()}`);
          if (!response.ok) throw new Error(`Error fetching chats: ${response.statusText}`);
          return await response.json();
      } catch (error) {
          console.error("Local DB GetChats Error:", error);
          throw error; // Throw instead of returning []
      }
  },

  async getChatMessages(userId: string, partnerId: string): Promise<ChatSession> {
    try {
        const response = await fetch(`${API_URL}/chats/${userId}/${partnerId}?t=${Date.now()}`);
        if (!response.ok) throw new Error(`Error fetching chat messages: ${response.statusText}`);
        return await response.json();
    } catch (error) {
        console.error("Local DB GetChatMessages Error:", error);
        throw error;
    }
  },

  async sendMessage(senderId: string, receiverId: string, message: Message): Promise<any> {
      try {
          const response = await fetch(`${API_URL}/chats/message`, {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json',
              },
              body: JSON.stringify({ senderId, receiverId, message }),
          });
          if (!response.ok) throw new Error(`Error sending message: ${response.statusText}`);
          return await response.json();
      } catch (error) {
          console.error("Local DB SendMessage Error:", error);
          throw error;
      }
      },

      async markAsRead(userId: string, partnerId: string): Promise<void> {
      try {
          await fetch(`${API_URL}/chats/read`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ userId, partnerId }),
          });
      } catch (error) {
          console.error("Local DB MarkAsRead Error:", error);
      }
      },

      async updateMessageMetadata(userId: string, partnerId: string, messageId: string, updates: any): Promise<any> {
      // Force string conversion for consistent sorting
      const chatKey = [String(userId), String(partnerId)].sort().join('_');
      console.log(`[Client] Updating message. Key: ${chatKey}, MsgId: ${messageId}`);
      try {
          const response = await fetch(`${API_URL}/chats/message/update`, {
              method: 'POST',
              headers: {
                  'Content-Type': 'application/json',
              },
              body: JSON.stringify({ chatKey, messageId, updates }),
          });
          if (!response.ok) {
              const errText = await response.text();
              console.error(`[Client] Update failed: ${response.status} ${errText}`);
              throw new Error(`Error updating message: ${response.statusText}`);
          }
          const data = await response.json();
          console.log("[Client] Update success:", data);
          return data;
      } catch (error) {
          console.error("Local DB UpdateMessage Error:", error);
          throw error;
      }
  },

  async deleteUser(id: string): Promise<void> {
    try {
      const response = await fetch(`${API_URL}/users/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error(`Error deleting user: ${response.statusText}`);
    } catch (error) {
      console.error("Local DB DeleteUser Error:", error);
      throw error;
    }
  },

  async unmatch(userId: string, partnerId: string): Promise<void> {
    try {
        const response = await fetch(`${API_URL}/chats/unmatch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, partnerId }),
        });
        if (!response.ok) throw new Error(`Error unmatching: ${response.statusText}`);
    } catch (error) {
        console.error("Local DB Unmatch Error:", error);
        throw error;
    }
  }
};
