import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import styled from 'styled-components';
import { IconAlertTriangle, IconCheck, IconShieldAlert, IconX } from './Icons';

const ToastContext = createContext(null);

const Stack = styled.div`
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 380px;
  width: calc(100vw - 40px);
  pointer-events: none;
`;

const Item = styled.div`
  pointer-events: auto;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 12px;
  background: #0f172a;
  color: #f8fafc;
  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.28);
  border: 1px solid
    ${({ $type }) =>
      $type === 'success'
        ? 'rgba(16, 185, 129, 0.45)'
        : $type === 'error'
          ? 'rgba(239, 68, 68, 0.5)'
          : $type === 'warning'
            ? 'rgba(245, 158, 11, 0.45)'
            : 'rgba(148, 163, 184, 0.28)'};
  animation: tosSlideUp 0.2s ease-out both;
  font-size: 0.85rem;
`;

const IconWrap = styled.span`
  flex-shrink: 0;
  margin-top: 1px;
  color: ${({ $type }) =>
    $type === 'success'
      ? '#34d399'
      : $type === 'error'
        ? '#f87171'
        : $type === 'warning'
          ? '#fbbf24'
          : '#93c5fd'};
`;

const Body = styled.div`
  flex: 1;
  min-width: 0;
`;

const Title = styled.div`
  font-weight: 600;
  color: #ffffff;
  line-height: 1.3;
`;

const Message = styled.div`
  font-size: 0.8rem;
  color: #cbd5e1;
  margin-top: 2px;
  line-height: 1.4;
`;

const CloseBtn = styled.button`
  background: transparent;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  padding: 2px;
  display: inline-flex;
  border-radius: 6px;
  &:hover {
    color: #ffffff;
    background: rgba(255, 255, 255, 0.1);
  }
`;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    ({ title, message, type = 'info', duration = 3800 }) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-4), { id, title, message, type }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
      return id;
    },
    [removeToast]
  );

  const api = useMemo(
    () => ({
      toast: addToast,
      success: (message, title = 'Success') => addToast({ title, message, type: 'success' }),
      error: (message, title = 'Request failed') => addToast({ title, message, type: 'error', duration: 5000 }),
      warning: (message, title = 'Notice') => addToast({ title, message, type: 'warning' }),
      info: (message, title = 'Info') => addToast({ title, message, type: 'info' }),
      dismiss: removeToast,
    }),
    [addToast, removeToast]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <Stack aria-live="polite" aria-label="Notifications">
        {toasts.map((item) => (
          <Item key={item.id} $type={item.type}>
            <IconWrap $type={item.type}>
              {item.type === 'success' ? (
                <IconCheck size={16} />
              ) : item.type === 'error' ? (
                <IconShieldAlert size={16} />
              ) : (
                <IconAlertTriangle size={16} />
              )}
            </IconWrap>
            <Body>
              {item.title && <Title>{item.title}</Title>}
              {item.message && <Message>{item.message}</Message>}
            </Body>
            <CloseBtn type="button" onClick={() => removeToast(item.id)} aria-label="Dismiss notification">
              <IconX size={14} />
            </CloseBtn>
          </Item>
        ))}
      </Stack>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside a ToastProvider.');
  }
  return ctx;
}
