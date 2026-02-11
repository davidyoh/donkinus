import axios from 'axios';
import type { User, GameSummary } from '../types';

const api = axios.create({
  baseURL: '',
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to all requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export async function devLogin(displayName: string): Promise<{ token: string; user: User }> {
  const { data } = await api.post('/auth/dev/login', { displayName });
  return data;
}

export async function getMe(): Promise<User> {
  const { data } = await api.get('/auth/me');
  return data.user;
}

// Games
export async function createGame(params: {
  name: string;
  smallBlind?: number;
  bigBlind?: number;
  minBuyIn?: number;
  maxBuyIn?: number;
  maxPlayers?: number;
  turnTimeoutMs?: number;
}): Promise<GameSummary> {
  const { data } = await api.post('/game/create', params);
  return data.game;
}

export async function getMyGames(): Promise<GameSummary[]> {
  const { data } = await api.get('/game/my-games');
  return data.games;
}

export async function getGame(gameId: string): Promise<GameSummary> {
  const { data } = await api.get(`/game/${gameId}`);
  return data.game;
}

export async function joinGame(inviteCode: string, buyIn: number, seatIndex: number): Promise<{ gameId: string }> {
  const { data } = await api.post('/game/join', { inviteCode, buyIn, seatIndex });
  return data;
}

export async function deleteGame(gameId: string): Promise<void> {
  await api.delete(`/game/${gameId}`);
}

export default api;
