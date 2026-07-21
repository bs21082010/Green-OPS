import { useEffect, useRef, useState, useCallback } from 'react';
import { connectWS, type WSEvent } from '../lib/api.js';

export interface Notification {
  id: string;
  event: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: number;
}

export function useWebSocket() {
  const [events, setEvents] = useState<WSEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const eventsRef = useRef<WSEvent[]>([]);

  const onEvent = useCallback((event: WSEvent) => {
    if (event.event === 'connected') {
      setConnected(true);
      return;
    }
    eventsRef.current = [event, ...eventsRef.current].slice(0, 100);
    setEvents([...eventsRef.current]);
  }, []);

  useEffect(() => {
    connectWS(onEvent);
    return () => {};
  }, [onEvent]);

  return { events, connected };
}

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const addNotification = useCallback((event: string, data: Record<string, unknown>) => {
    const n: Notification = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      event,
      title: getEventTitle(event),
      message: getEventMessage(event, data),
      type: getEventType(event),
      timestamp: Date.now(),
    };
    setNotifications((prev) => [n, ...prev].slice(0, 20));
    // Auto-dismiss after 8s
    setTimeout(() => {
      setNotifications((prev) => prev.filter((x) => x.id !== n.id));
    }, 8000);
  }, []);

  const dismiss = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  return { notifications, addNotification, dismiss };
}

function getEventTitle(event: string): string {
  const map: Record<string, string> = {
    'scan:progress': 'Scanning...',
    'scan:complete': 'Scan Complete',
    'scan:all-complete': 'All Scans Complete',
    'action:executed': 'Action Executed',
    'action:blocked': 'Action Blocked',
    'action:approved': 'Action Approved',
    'action:rejected': 'Action Rejected',
    'optimize:complete': 'Optimization Complete',
    'cycle:start': 'Cycle Started',
    'cycle:complete': 'Cycle Complete',
  };
  return map[event] ?? event;
}

function getEventMessage(event: string, data: Record<string, unknown>): string {
  if (event === 'scan:complete') return `${data.account}: ${data.resources} resources, ${data.waste} waste found`;
  if (event === 'scan:all-complete') return `Scanned ${data.accounts} accounts, ${data.totalResources} resources, ${data.totalWaste} waste`;
  if (event === 'action:executed') return `${data.type} on ${data.resource}: $${Number(data.savings).toFixed(2)}/mo saved`;
  if (event === 'action:blocked') return `${data.resource}: ${data.reason}`;
  if (event === 'optimize:complete') return `${data.executed} executed, ${data.blocked} blocked, $${Number(data.totalSavings).toFixed(2)}/mo`;
  if (event === 'cycle:complete') return 'Full autonomous cycle finished';
  return JSON.stringify(data).slice(0, 100);
}

function getEventType(event: string): 'info' | 'success' | 'warning' | 'error' {
  if (event.includes('blocked') || event.includes('rejected')) return 'warning';
  if (event.includes('executed') || event.includes('complete') || event.includes('approved')) return 'success';
  if (event.includes('error') || event.includes('fail')) return 'error';
  return 'info';
}
