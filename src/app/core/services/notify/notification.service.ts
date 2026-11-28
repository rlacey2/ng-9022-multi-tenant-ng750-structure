import { Injectable, signal } from '@angular/core';

export interface ToastConfig {
  id?: number;
  header?: string;          // Optional custom header title string
  body?: string;             // The main message content block
  type?: 'success' | 'danger' | 'warning' | 'info'; // Bootstrap theme mapping
  // normalise these later
  duration?: number;        // Milliseconds before auto-dismissal (set to 0 to keep open indefinitely)
  timeOut?: number;        // Milliseconds before auto-dismissal (set to 0 to keep open indefinitely)
  positionClass?: string;  // depreated?
  
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  // Read-only public signal driving the reactive stack list
  notifications = signal<ToastConfig[]>([]);
  private counter = 0;

  /**
   * Broadcasts a fully flexible notification package onto the workspace screen framework.
   */


  warning(message: string ,config: ToastConfig): void {
       const completeConfig:  ToastConfig  = {
        id:0,
      header:  config.header || this.getDefaultHeader( 'warning'),
      body: message,
      type: "warning",
      duration: config.duration !== undefined ? config.duration : 3000
    };

    this.show(completeConfig)

  }


  success(message: string ,config: ToastConfig): void {
       const completeConfig:   ToastConfig  = {
        id:0,
      header:  config.header || this.getDefaultHeader( 'success'),
      body: config.body,
      type: "success",
      duration: config.duration !== undefined ? config.duration : 3000
    };

    this.show(completeConfig)

  }

  error(message: string ,config: ToastConfig): void {
       const completeConfig: ToastConfig  = {
        id:0,
      header:  config.header || this.getDefaultHeader( 'danger'),
      body: config.body,
      type: "danger",
      duration: config.duration !== undefined ? config.duration : 3000
    };

    this.show(completeConfig)

  }


  info(message: string ,config: ToastConfig): void {
       const completeConfig:  ToastConfig  = {
        id:0,
      header:  config.header || this.getDefaultHeader( 'info'),
      body: config.body,
      type: "info",
      duration: config.duration !== undefined ? config.duration : 3000
    };

    this.show(completeConfig)

  }








  show(config: ToastConfig): void {
    const id = this.counter++;
    
    const duration = config.timeOut || config.duration || 5000

    // Inject sensible architectural defaults if properties are omitted
    const completeConfig:  ToastConfig  = {
      id,
      header: config.header || this.getDefaultHeader(config.type || 'success'),
      body: config.body,
      type: config.type || 'success',
      duration: duration || 5000
    };

    // Append into reactive layout pipeline
    this.notifications.update( (current:any) => [...current, completeConfig]);

    // Handle auto-expiry configuration tracking
    if ( duration > 0) {
      setTimeout(() => this.dismiss(id), completeConfig.duration);
    }
  }

  dismiss(id: number): void {
    this.notifications.update( (current: any) => current.filter( (t:any) => t.id !== id));
  }

  private getDefaultHeader(type: string): string {
    switch (type) {
      case 'danger': return 'System Error';
      case 'warning': return 'Attention Required';
      case 'info': return 'Notification';
      default: return 'Success';
    }
  }
}
