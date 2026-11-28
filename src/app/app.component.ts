import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastContainerComponent } from './core/services/notify/notification.container';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet  ],
  template: '<router-outlet></router-outlet>'
})
export class AppComponent {


  
}
