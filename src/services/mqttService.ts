function getCsrfToken(): string {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.split('; ').find((row) => row.startsWith('simoa_csrf='));
  return match ? decodeURIComponent(match.split('=')[1] || '') : '';
}

async function mqttFetch(url: string, init?: RequestInit): Promise<Response> {
  const method = (init?.method || 'GET').toUpperCase();
  const headers: Record<string, string> = {
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (method !== 'GET' && method !== 'HEAD') {
    const csrf = getCsrfToken();
    if (csrf) headers['X-CSRF-Token'] = csrf;
  }
  return fetch(url, {
    ...init,
    credentials: 'include',
    headers,
  });
}

export interface MqttStatusDTO {
  running: boolean;
  connected: boolean;
  subscribed: boolean;
  broker: string;
  topics: string[];
  queue_size: number;
  dlq_queue_size: number;
  received_count: number;
  accepted_count: number;
  rejected_count: number;
  routed_count: number;
  reconnect_count: number;
  latencia_p95_ms: number;
  last_error?: string | null;
  last_connected_at?: string | null;
  last_message_at?: string | null;
}

export interface MqttRoutedEventDTO {
  event_id: string;
  topic: string;
  codigo: string;
  dispositivo_id: string;
  ubicacion_id?: string | null;
  sensor_id: string;
  sensor_modelo: string;
  configuracion_id?: string | null;
  captured_at: string;
  simulado?: boolean;
  origen?: string | null;
  received_at?: string;
  processing_ms?: number;
  magnitudes?: Record<string, number>;
  unidades?: Record<string, string>;
}

export interface MqttRejectedMessageDTO {
  id_rechazo: number;
  topico: string;
  codigo_dispositivo?: string | null;
  motivo: string;
  detalle: string;
  payload_resumido: string;
  fecha_hora: string;
}

export async function fetchMqttStatus(): Promise<MqttStatusDTO> {
  const res = await mqttFetch('/api/mqtt/status');
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body?.detail || 'No se pudo consultar el estado del servicio MQTT.');
  }
  return body as MqttStatusDTO;
}

export async function fetchMqttRouted(): Promise<{ items: MqttRoutedEventDTO[]; total: number }> {
  const res = await mqttFetch('/api/mqtt/enrutados');
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body?.detail || 'No se pudieron consultar los mensajes MQTT recientes.');
  }
  return body as { items: MqttRoutedEventDTO[]; total: number };
}

export async function fetchMqttRejected(params?: {
  motivo?: string;
  limit?: number;
}): Promise<{ items: MqttRejectedMessageDTO[]; total: number }> {
  const qs = new URLSearchParams();
  if (params?.motivo) qs.set('motivo', params.motivo);
  if (params?.limit) qs.set('limit', String(params.limit));
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const res = await mqttFetch(`/api/mqtt/rechazos${suffix}`);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body?.detail || 'No se pudo consultar la cola de mensajes rechazados (DLQ).');
  }
  return body as { items: MqttRejectedMessageDTO[]; total: number };
}

export async function invalidateMqttCache(): Promise<{ message: string }> {
  const res = await mqttFetch('/api/mqtt/cache/invalidate', { method: 'POST' });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body?.detail || 'No se pudo invalidar la caché de metadatos MQTT.');
  }
  return body as { message: string };
}
