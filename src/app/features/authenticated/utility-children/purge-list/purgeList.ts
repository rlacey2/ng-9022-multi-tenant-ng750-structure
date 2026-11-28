
import { Component, computed, inject, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';

import { take } from 'rxjs';
import { MatExpansionModule } from "@angular/material/expansion";
import { DatePipe } from '@angular/common';
import { StatusService } from '../../_services/status.service';
 
@Component({
  standalone: true,
  selector: 'purgelist', // <purgelist> </purgelist> <purgelist></purgelist></purgelist>
  templateUrl: './purgeList.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [MatExpansionModule, DatePipe],
})

export class PurgeListComponent implements OnInit {
  statusArchivedWithData: Array<Object> = [] // 20260213 was used in a getter, which was contantly checked removed 

  // getters infinite cycle of change detection hence use SIGNALS
  statusArchivedWithData2 = signal<any>(null); // 20260213

  // get via signal
  gvs_statusArchivedWithData2 = computed<any[]>( () => { // used in @for()
    console.log('gvs_statusArchivedWithData');
    // @ts-ignore 
    return this.statusArchivedWithData }
  );

  private statusService = inject(StatusService)
  private router = inject(Router)
  constructor() { }

  ngOnInit() {

    console.log('NOT OPTIMISED YET for signals ???')
    this.requery()
  }

  loadView(view:any, eventId:any) {
    // this.clearPreviousEC() let the watch error handler do it
    // prior 20240624  this.router.navigate([view, eventId]); // cascades a component chang
     if (eventId) {
      this.router.navigate([view, eventId]); // 20240624 cascades a component change
    }
    else {
      this.router.navigate([view]);
    }
  }
 

requery() {
      // 2
   //   setTimeout(() => {
 
        this.statusService.requery2ToArchive()
          .pipe( 
            take(1) // unsubscribe afterwards
          ).subscribe({
            next: (response: any) => {
           //   console.log('statusArchivedWithData', response)
              this.statusArchivedWithData = response.statusArchivedWithData;
              this.statusArchivedWithData2.set(response.statusArchivedWithData);
            },
            error: (err: any) => { 
              console.log(err.statusText);  // let siblings catch the serious error
              /*
              if (err.error.status >= 400) {
                this.router.navigateByUrl('/login');
                this.store.dispatch(new ActionAuthLogout());
              }
                */
            }
          }
          );
   //   }, 0); // normally hidden so will not be urgent and placebo space holder
}

/*
get need_statusArchivedWithData():any {
  console.log('need_statusArchivedWithData')
  return this.statusArchivedWithData
}
*/
}

 