// common tags for search: xycu3kg8j3
/*
authenticated searching for events for search dialogs or location path direct calls
*/

import { Injectable, OnDestroy, inject } from '@angular/core';
import { Observable, ReplaySubject, Subscription } from 'rxjs';
import { distinctUntilChanged, skip, switchMap, take } from 'rxjs/operators';

import { MatDialog } from '@angular/material/dialog';
import { ECSearchStoreService } from './ecSearch.store.service';
 
// import { OverlayService } from '../../../shared/services/overlay.service';
 
import { FormBuilder, FormGroup } from '@angular/forms';
import { SecureAPIService } from '../../../../core/services/secure-api.service';
import { NotificationService } from '../../../../core/services/notify/notification.service';
import { TenantService } from '../../../../core/http/tenant.service';
 

@Injectable()
export class ECSearchService implements OnDestroy {
    // we need to store the state between caller visits (search dialog)
    searchPageNo = { n: 1 };

    searchCriteria: any = {};

    searchSorting = { name: 'asc' };
    // searchPages = { p: 1, n: 10 };

    searchResults$ = new ReplaySubject<any>(1); // only relay the last value

    canRequery$: Observable<any> | undefined;

    serverFilter: any = {};

    subs: Subscription[] = [];

    eventSearchFormFG: FormGroup | undefined

    notificationService = inject(NotificationService)
    private fb = inject(FormBuilder)
    private tenantService: any = inject(TenantService)
    //   private overlayService = inject(OverlayService)
    private ecSearchStoreService = inject(ECSearchStoreService)
    private secureAPIService = inject(SecureAPIService)
    private matDialog = inject(MatDialog)

    private singletonGuard = inject(ECSearchService, { skipSelf: true, optional: true, });

    constructor() {

        if (this.singletonGuard) {
            throw new Error('ECSearchService is already loaded')
        }
        //      console.log('ECSearchService->constructor() -----------------------------------------------------');

        this.searchCriteria = this.ecSearchStoreService.defaults();

        // this.watch_filter();
        this.watch_paginator();

        this.create_searchFormFG({})
    }

    /* 20240613
    watch_filter() {

        this.subs.push( // detect ongoing changes after the load
            this.ecSearchStoreService.select('filters')
                .pipe(skip(1))
                .subscribe({
                    next: (filters) => {
                        //      console.log('filters n:', JSON.stringify(filters));
                        this.searchCriteria.filters = filters;
                    }
                }
                )
        );
    }
        */

    watch_paginator() {
        this.subs.push(
            this.ecSearchStoreService.select('pages')
                .pipe(skip(1))
                .subscribe({
                    // detect a pagination change and requery data immediately
                    next: (pages) => {
                        //    console.log('pages changed:', pages);     
                        this.searchCriteria.pages = pages;
                    }
                }
                )
        );
    }

    initialise() {
        this.requery();
    }

    searchForm() {
        return this.eventSearchFormFG
    }

    create_searchFormFG(data: any) {

        this.eventSearchFormFG = this.fb.group(
            {
                eventId: [data.eventId, []],
                name: [data.name || "", []],
                startDate: [data.startDate, []],
                finishDate: [data.finishDate, []],
                model_type: [data.model_type || "All", []],
                paymentRequired: [data.paymentRequired || "+1", []],
                eventStatus: [data.eventStatus || "All", []],
            }
        )

    }

    reset_searchFormFG() {

        // remember to PATCH rather than set when updating less than all the controls

        this.eventSearchFormFG?.patchValue(
            {
                eventId: null,
                name: "",
                startDate: null,
                finishDate: null,
                model_type: "All",
                paymentRequired: "+1",
                eventStatus: "All"
            }
        )
        this.eventSearchFormFG?.markAsPristine()
    }

    requery() {
        // get fresh data from the server
        //console.log('eventSearchCriteria ', this.searchCriteria);
        //       this.overlayService.show(true);


        this.searchCriteria.filters = { ...this.searchCriteria.filters, ...this.eventSearchFormFG?.getRawValue() }
        this.applyFilters(); // sets this.serverFilter for interface legacy nosql->sql
        const body = {
            'fCache': true,
            'model_type': 'All',
            'filter': this.serverFilter
        };
   
        this.secureAPIService.eventsList(body)
            .subscribe(
                {
                    next: results => {
                        //console.log('ECSearchService->initialise(): ', results);
                        this.searchResults$.next(results);
                        this.eventSearchFormFG?.markAsPristine()

                    },
                    complete: () => {
                        //          this.overlayService.show(false);
                    }
                }

            )

        /*
    return
    this.ecSearchStoreService.getState().pipe(
        take(1), // need this or catches subsequent changes
        switchMap((searchOptions) => {
            this.searchCriteria = searchOptions; //
            this.applyFilters(); // sets this.serverFilter
            const body = {
                'fCache': true,
                'model_type': 'All',
                'filter': this.serverFilter
            };
            return this.secureAPIService.eventsList(body); // this.searchBackEndEvents(body);
        }),
        take(1) // only call the backend once in initialise
    ).subscribe({
        next: results => {
            //console.log('ECSearchService->initialise(): ', results);
            this.searchResults$.next(results);
            this.overlayService.show(false);
        }
    }
    );
    */
    }

    applyFilters() {
        // specific to event searching
        // place the filters from the dialog into the stucture to be passed to the server via a req.body
        // this.searchCriteria is the memory state used to populate the dialog's search filters et.
        // this allows for closing/reopening of the dialog
        // these values are placed into  this.serverFilter to be sent as the body in the server call

        this.serverFilter = this.filterMasterTemplate(); // a new data structure, then overwrite with current dialog field values

        if (this.searchCriteria.filters.eventStatus !== 'All') { // 20211224 as 02 and 04 have the 0 0 for active available
            this.serverFilter.constraints.equalTo.push({ 'eventStatus': this.searchCriteria.filters.eventStatus });
        }

        if (this.searchCriteria.filters.model_type !== 'All') {
            this.serverFilter.constraints.equalTo.push({ 'model_type': this.searchCriteria.filters.model_type });
        }

        if (this.searchCriteria.filters.eventId > '') {
            this.serverFilter.constraints.equalTo.push({ 'eventId': this.searchCriteria.filters.eventId });
        }

        /* deprecated for event status
        this.applyFilter2('active');
        this.applyFilter2('available');
        this.applyFilter2('archived');
        */
        this.applyFilter2('paymentRequired');

        if (this.searchCriteria.filters.startDate) {
            this.serverFilter.constraints.gte = [{ 'active_start_date': this.searchCriteria.filters.startDate }];
        }
        if (this.searchCriteria.filters.finishDate) {
            this.serverFilter.constraints.lte = [{ 'active_finish_date': this.searchCriteria.filters.finishDate }];
        }

        //  "gte":[{"createdAt":"2018-01-01 10:00:01"}],
        //  "lte":[{"createdAt":"2019-11-02 00:00:00"}]},

        // add another constraint type
        if (this.searchCriteria.filters.name.length > 0) {

            this.serverFilter.constraints.contains = []; // promote outside???? to top
            this.serverFilter.constraints.contains.push({
                'nameLowercase': this.searchCriteria.filters.name.toLowerCase()
            }); // hidden field
        }

        this.serverFilter.currentPage = this.searchCriteria.pages.p;
        this.serverFilter.pageSize = 9000; // donot confuse returning a large server page set with client side
        // and paging client side once the data has arrived
        // optionsEvents.filter = filter;
    }

    applyFilter2(key: any) {
        const v: any = {};
        switch (this.searchCriteria.filters[key]) { // ignore +1
            case '-1':
                v[key] = true;
                this.serverFilter.constraints.equalTo.push(v);
                break;
            case '0':
                v[key] = false;
                this.serverFilter.constraints.equalTo.push(v);
                break;
        }
    }

    filterMasterTemplate() { // this becomes the initial state for the filter object of server body call
      
        const cId = this.tenantService.cId()
        const versiondb = this.tenantService.versiondb() 
        
        return {
            'cId': cId,
            'versiondb': versiondb, // 20220528 to ignore v1 ng1 events

         //   'targetClass': 'eventConfigurations',
            'currentPage': 1,
            'pageSize': 10,
            // constraints was an array in the parse.com pagination code, using keys here
            'constraints': {
                'equalTo': [

                    {    // these must be here due to the way the sql where clause is assembled on the server side to be generic to filters
                        'cId': cId,
                        'version': versiondb, // 20220528 to ignore v1 ng1 events
                    }

                ],
                'contains': []
            },
            //       "select": ["objectId", "name", "active", "available", "model_type", "archived", "paymentRequired", "offerings"],
            'sorting': [{
                'ascending': 'nameLowercase'
            }]
        };
    }

    getData(): Observable<any> { // clients subscribe to the function return and not the subject directly
        return (this.searchResults$.pipe(distinctUntilChanged()));
    }

    getEvent(optionsBody: any) {
        // given a specific eventId, get it from the server so it can be rendered/CRUD actions
        this.secureAPIService.getEventById(optionsBody).pipe(take(1))
            .subscribe({
                next: (ec: any) => {
                    // 20230531
                    // pasted raw records between test and live etc
                    // cId is at the record level and within the json_meta of eventConfiguration
                    // hence manual changes get out of sync
                    // next line ensures the meta matches the promoted value
                    // may causes issues in other use cases if not tidied
                    ec.cId = this.tenantService.cId()
                    this.ecSearchStoreService.setState({
                        selected: ec
                    })
                    // console.log('name  = ' + ec.name)
                    // console.log('asd   = ' + ec.active_start_date)
                },
                error: (e: any) => {
                    console.log('error from  secureAPIService.getEvent') // 20240819
                    console.log(e) // 20240819

                    this.ecSearchStoreService.setState({
                        // 20240819 saving dates error is this because of below 20240623
                        // saved works to database but not the ui sometimes if refreshed,
                        // does the refresh come from the store and previous state???
                        // d

                        // put in 20240623
                        // clear the store of any stored EC - need for status to prevent double firing of store subscribe
                        // on component init to any previous EC only for it to observe the change to the new EC choice
                        selected: {}
                    });

                    this.notificationService.error('Event not found', { timeOut: 5000 });
                    //  console.log(e)
                }
            })
    }

    ngOnDestroy() {
        // this.canRequery$.;
        this.subs.forEach(sub => sub.unsubscribe());
    }

}
