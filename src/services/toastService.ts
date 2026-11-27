export type ToastType = 'success' | 'info' | 'warning' | 'error';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  durationMs?: number;
}

type ToastListener = (toasts: ToastMessage[]) => void;

export class ToastService {
  private static instance: ToastService;
  private toasts: ToastMessage[] = [];
  private listeners: ToastListener[] = [];

  private constructor() {}

  public static getInstance(): ToastService {
    if (!ToastService.instance) {
      ToastService.instance = new ToastService();
    }
    return ToastService.instance;
  }

  public subscribe(listener: ToastListener): () => void {
    this.listeners.push(listener);
    listener([...this.toasts]);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((listener) => listener([...this.toasts]));
  }

  public show(type: ToastType, title: string, message?: string, durationMs: number = 3500): string {
    const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    const newToast: ToastMessage = { id, type, title, message, durationMs };

    this.toasts.push(newToast);
    this.notify();

    if (durationMs > 0) {
      setTimeout(() => {
        this.dismiss(id);
      }, durationMs);
    }

    return id;
  }

  public success(title: string, message?: string) {
    return this.show('success', title, message);
  }

  public info(title: string, message?: string) {
    return this.show('info', title, message);
  }

  public warning(title: string, message?: string) {
    return this.show('warning', title, message);
  }

  public error(title: string, message?: string) {
    return this.show('error', title, message, 5000);
  }

  public dismiss(id: string) {
    this.toasts = this.toasts.filter((t) => t.id !== id);
    this.notify();
  }
}

export const toastService = ToastService.getInstance();
