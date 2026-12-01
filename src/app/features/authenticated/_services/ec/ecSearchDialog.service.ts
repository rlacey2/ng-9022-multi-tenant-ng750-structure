// common tags for search: xycu3kg8j3

// for an authenticated admin user provides the service to call the popup event search dialogs

// search on admin, draft, cms,  dbtasks?

import { Injectable, OnDestroy, inject } from '@angular/core';
import { MatDialog, MatDialogConfig } from '@angular/material/dialog';
import { Subscription, Observable } from 'rxjs';
 
import { ECSearchStoreService, ISearchStore } from './ecSearch.store.service';
import { EventSearchSecure } from '../../_dialogs/event-search-secure/event-search-secure';

@Injectable()
export class ECSearchDialogService implements OnDestroy { // calls the search popup

    subs: Subscription[] = [];

    private matDialog = inject(MatDialog)
    private esSearchStoreService = inject(ECSearchStoreService)

    constructor(

    ) {
    }
 
    initaliseMatDialogConfig(): MatDialogConfig { // could refactor this to the service from all components
        const dialogConfig = new MatDialogConfig();
        dialogConfig.disableClose = true;
        dialogConfig.autoFocus = false; // no button has the focus
        dialogConfig.minWidth = '300px';
        dialogConfig.data = {};
        return dialogConfig;
    }
 
    openDialog(envInjector: any, vcRef: any) {
      
        const dialogRef = this.matDialog.open(EventSearchSecure, {

            environmentInjector: envInjector,
            viewContainerRef: vcRef,
            disableClose: true,
            autoFocus: false, // no button has the focus
            minWidth: '400px'
            // https://material.angular.io/components/dialog/api
            // vw
            /*
            maxWidth: '70vw',
            minWidth: '70vw',
            // vh
            maxHeight: '61vh',
            minHeight: '59vh', 
            */
            //   height: '400px',
            //   width: '600px',

        } as MatDialogConfig);

         return dialogRef
    }

   
   
    select(key: any): Observable<ISearchStore> {
        // console.log('ECSearchDialogService')
        return this.esSearchStoreService.select(key); // wire to the store
      
    }

    ngOnDestroy() { 
        // this.subscription.unsubscribe();
        this.subs.forEach(sub => sub.unsubscribe());
    }

}
