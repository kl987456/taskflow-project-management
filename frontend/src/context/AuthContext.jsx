import { createContext, useContext, useEffect, useReducer } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

const initialState = { user: null, token: null, loading: true };

function reducer(state, action) {
  switch (action.type) {
    case 'LOADED':
      return { ...state, user: action.user, token: action.token, loading: false };
    case 'LOGIN':
      return { user: action.user, token: action.token, loading: false };
    case 'LOGOUT':
      return { user: null, token: null, loading: false };
    case 'UPDATE_USER':
      return { ...state, user: { ...state.user, ...action.updates } };
    default:
      return state;
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  // Rehydrate session from localStorage on first load
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      dispatch({ type: 'LOADED', user: null, token: null });
      return;
    }

    api.get('/auth/me')
      .then(({ data }) => dispatch({ type: 'LOADED', user: data.user, token }))
      .catch(() => {
        localStorage.removeItem('token');
        dispatch({ type: 'LOADED', user: null, token: null });
      });
  }, []);

  function login(user, token) {
    localStorage.setItem('token', token);
    dispatch({ type: 'LOGIN', user, token });
  }

  function logout() {
    localStorage.removeItem('token');
    dispatch({ type: 'LOGOUT' });
  }

  function updateUser(updates) {
    dispatch({ type: 'UPDATE_USER', updates });
  }

  return (
    <AuthContext.Provider value={{ ...state, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
