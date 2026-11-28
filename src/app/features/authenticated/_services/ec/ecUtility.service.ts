
// common tags for search:
/*
only to be available to authenticated users for:    cms, admin, draft, dbtasks

supports and provides various housekeeping functions
*/
import { BehaviorSubject, of, Subscription } from 'rxjs';
import { Injectable, OnDestroy, inject } from '@angular/core';
import { MatDialogConfig } from '@angular/material/dialog';
 
import { FormGroup } from '@angular/forms';
 
import { ActivatedRoute, Router } from '@angular/router';
 
import { ECT3CurrentService } from '../../../public/_services/ec-t3-current.service';
import { DialogService } from '../../../public/_services/dialog.service';
import { ECAttendeesService } from '../../../public/_services/ec-attendees.service';

@Injectable()
export class ECUtilityService implements OnDestroy {

    // also see MultipleClassesPipe

    eventStatus_optionsV = [  	// for CMS / Admin / DBTasks SELECT 
        {
            value: 'draft01',
            label: '1) Draft Not Public ',
            fb: 'text-bg-light fw900'
        }, {
            value: 'ready02',
            label: '2) Ready, Not Public',
            fb: 'bg-info-subtle text-black fw900'
        }, {
            value: 'public03',                 // used on server side sql also
            label: '3) Released To Public',
            fb: ' bg-light-green text-black fw900'
         }, {
            value: 'promotion03',                 // used on server side sql also
            label: '3) Released as Promotion',
            fb: ' bg-light-green text-primary fw900' 
        },  
        
        {
            value: 'closed04',                 // used on server side sql also
            label: '4) Closed',
             //  label: '4) Closed (allows promotions)',
            fb: 'bg-warning text-black fw900'
        }, {
            value: 'archived05',
            label: '5) Archived',
            fb: ' bg-light-red text-white fw900'
        },
        {
            value: 'template06',
            label: '6) Template',
            fb: 'bg-primary  text-white fw900'
        }
    ];

    eventStatus_optionsVSearch = [  	// search dialog only	 
        {
            value: 'All',
            label: 'All',
            fb: 'text-primary fw900'
        },
        ...this.eventStatus_optionsV   // 20230608 refactored to this
    ]

    // 20251222 
    eventIdDialogRequest_source$: BehaviorSubject<Object> = new BehaviorSubject({}); //  
    eventIdDialogRequest$ = this.eventIdDialogRequest_source$.asObservable();

    public route = inject(ActivatedRoute)
    private router = inject(Router)
  
    private ecT3CurrentService = inject(ECT3CurrentService)
    private ecAttendeesService = inject(ECAttendeesService)
    private dialogService = inject(DialogService)
    private singletonGuard = inject(ECUtilityService, { skipSelf: true, optional: true, });

    constructor() {

        if (this.singletonGuard) {
            throw new Error('ECUtilityService is already loaded')
        }

        //   console.log('ECUtilityService->constructor() -----------------------------------------------------');
    }

    ngOnDestroy() {
        // this.canRequery$.;
    }

    triggerCustomReports(options: any) {
        this.eventIdDialogRequest_source$.next({ target: 'custom reports' })
    }

    state2(cmsForm: FormGroup) {
        // code in draft and cms controllers	 
        // remember ZULU/ISOString() dates have T while SQL DOES NOT
        // var currentDate = new Date().toISOString().split("T")[0];
        // PICKER can provide undefined dates during keying input
        //  console.log("state2")
        let sDate;
        let fDate;

        let ec: any = {};
        // it is
        // console.log('check if this is over called?')

        //  const currentDate = new Date().toISOString().slice(0, 19).replace('T', ' ');
        // 20240821 removed as cmsForm dates have a T
        //  const currentDate = new Date().toISOString() // .slice(0, 19).replace('T', ' '); // 20240821
        const currentDate = new Date().getTime() // 20240822
        sDate = cmsForm.get("active_start_date")?.value   // assign value or undefined
        fDate = cmsForm.get("active_finish_date")?.value  // assign value or undefined

        // 20240822 more generic than 20240821

        sDate = (new Date(sDate).getTime())
        fDate = (new Date(fDate).getTime())

        // 20240821 old date issue chest nut, come back as isoString from database
        // but a dp returns moment object, so need to catch and convert
        /*
        if (typeof sDate !== 'string' ) {
            sDate = sDate.toISOString()
        }
        if (typeof fDate !== 'string' ) {
            fDate = fDate.toISOString()
        }
            */



        // event passed in may be in a presave state this is the will be part
        // v1   let isORwillbe = ec.archived === false && ec.active && ec.available;
        // 20261003
      //  let isORwillbe = cmsForm.get("eventStatus")?.value === 'public03';
         let isORwillbe = cmsForm.get("eventStatus")?.value === 'public03' || cmsForm.get("eventStatus")?.value === 'promotion03';
        if (sDate) {
            isORwillbe = isORwillbe && sDate <= currentDate;
        }
        if (fDate) {
            isORwillbe = isORwillbe && fDate >= currentDate;
        }
        // isORwillbe = isORwillbe &&  sDate <= currentDate && fDate >= currentDate;
        return isORwillbe;
    }

    eventStatus_Set2(cmsForm: FormGroup) {  // map the new eventStatus to the 3 legacy fields used in database and mysql
        // REACTIVE CONTROL VERSION
        // THESE ARE CONTROLS, not the value
        const available: any = cmsForm.get("available");
        const active: any = cmsForm.get("active");
        const archived: any = cmsForm.get("archived");
        const eventStatus: any = cmsForm.get("eventStatus");

        // archive is false mostly, but coding this way to may later examination obvious
        switch (eventStatus.value) {
            case 'draft01':
                available.setValue(false);
                active.setValue(false);
                archived.setValue(false);
                break;
            case 'ready02':
                available.setValue(true);
                active.setValue(false);
                archived.setValue(false);
                break;
            case 'public03':               // used on server side sql also
                available.setValue(true);
                active.setValue(true);
                archived.setValue(false);
                break;
            case 'promotion03':               // used on server side sql also
                available.setValue(true);
                active.setValue(true);
                archived.setValue(false);
                break;              
            case 'closed04':                // used on server side sql als
                available.setValue(true);;
                active.setValue(false);
                archived.setValue(false);
                break;
            case 'archived05':
            case 'template06':
                available.setValue(true);
                active.setValue(false);
                archived.setValue(true);
                break;
            default:
                available.setValue(false);
                active.setValue(false);
                archived.setValue(false);
        }
    }

    eventStatus_SetSearch(eventStatus: any) {  // SEARCH FILTERS ONLY map the new eventStatus to the 3 legacy fields used in database and mysql
        const older = { available: '', active: '', archived: '' };
        switch (eventStatus) {
            case 'draft01':
                older.available = '0';
                older.active = '0';
                older.archived = '0';
                break;
            case 'ready02':
                older.available = '-1';
                older.active = '0';
                older.archived = '0';
                break;
            case 'public03':      // used on server side sql also
                older.available = '-1';
                older.active = '-1';
                older.archived = '0';
                break;
            case 'promotion03':      // used on server side sql also
                older.available = '-1';
                older.active = '-1';
                older.archived = '0';
                break;
            case 'closed04':      // used on server side sql also
                older.available = '-1';
                older.active = '0';
                older.archived = '0';
                break;
            case 'archived05':
            case 'template06':
                older.available = '-1';
                older.active = '0';
                older.archived = '-1';
                break;
            default:
                older.available = '+1';
                older.active = '+1';
                older.archived = '+1';
        }
        return older;
    }

    eventStatus_options(): Array<object> { return this.eventStatus_optionsV; } // multiple clients, the 5 choices
    eventStatus_optionsSearch(): Array<object> { return this.eventStatus_optionsVSearch; } // + All

    notOnStatusViewPromo(ec: any, formMeta0: any) { // 20200308 there might be more than one promotion and need to find one enabled
        let x = false;
        if (formMeta0) {
            x = (formMeta0.livePromotionsActiveCount > 0) && !formMeta0.publicCanSubmitNow && !ec.livepromotions;
            formMeta0.notOnStatusViewPromo = x;
        }
        return x;
    }

    eventStatusAfterUpdate(cmsForm: FormGroup, formMeta0: any) {
        alert('2027 fix me eventStatusAfterUpdate')
/*
        // console.log('eventStatusAfterUpdate2 REACTIVE');
        // 20200308  UI Feedback
        // normalising 3 fields on the cms to one user input
        // allowing the one field populate the original 3
        // THESE ARE REFERNCES
        // this path will always set the cmsForm to dirty and and ther
        // console.log('this.formMeta0.fState.pristine = ' + formMeta0.fState.pristine);

        const cmsFormPristineOnWayIn = formMeta0.fState.pristine;
        const available: any = cmsForm.get("available");
        const active: any = cmsForm.get("active");
        const archived: any = cmsForm.get("archived");
        const eventStatus: any = cmsForm.get("eventStatus");
        // STORE VALUES IN CASE NEED TO RESET
        const availableVal: any = cmsForm.get("available")?.value;
        const activeVal: any = cmsForm.get("active")?.value;
        const archivedVal: any = cmsForm.get("archived")?.value;
        const eventStatusVal: any = cmsForm.get("eventStatus")?.value;

        // ????   console.log('is the next call updating ec object, STORE action required here better');
        this.eventStatus_Set2(cmsForm); // 20200309
        let previous_liveAfterSave = formMeta0.liveAfterSave;

        if (eventStatus.value === 'public03' || eventStatus.value === 'promotion03') { // going live after save, subject to backdoor via promotions
            const dialogConfig = new MatDialogConfig();
            dialogConfig.disableClose = true;
            dialogConfig.autoFocus = true;
            dialogConfig.data = {};
            dialogConfig.data.title = '<span id="dialog_label" class="bg-success text-white text-center roundedHeader px-1">May Be Public, After a Save</span>';
            dialogConfig.data.message = '<span class="text-success">Subject to related settings</span><br><br><span class="text-success">Are you sure?</span>';

            formMeta0.liveAfterSave = true; // may change below
            //formMeta0.released = true; // 20240821

            const dialogRef = this.dialogService.confirm(dialogConfig);
            dialogRef.afterClosed()
                .subscribe({
                    next: (value: any) => {
                        // console.log(`Dialog sent: ${value}`);
                        if (value === true) {  // accept the change to true
                            formMeta0.eventStatusPrevious = eventStatusVal // record we have accepted the change for the next time
                        } else {   // put the values back and try rest the state
                            eventStatus.setValue(formMeta0.eventStatusPrevious); // $scope.formMeta0.eventStatusPrevious;
                            available.setValue(availableVal);
                            active.setValue(activeVal);
                            archived.setValue(archivedVal);
                            formMeta0.liveAfterSave = previous_liveAfterSave;
                            formMeta0.fState.pristine = cmsFormPristineOnWayIn;
                            if (formMeta0.fState.pristine) {
                                cmsForm.markAsPristine();
                            }
                        }
                        this.willBeLiveAfterSave2(cmsForm, formMeta0); // put here rather than in if/else
                    }
                }
                );
        } else { // one of the other 4 so not going live so not prompting for confirmation
            formMeta0.eventStatusPrevious = eventStatusVal;
            this.willBeLiveAfterSave2(cmsForm, formMeta0);
            // formMeta0.released = false; // 20240821
        }
        */
    }

    // rxjs this/these?
    willBeLiveAfterSave2(cmsForm: FormGroup, formMeta0: any) {// is the event live on the training page AFTER A SAVE
        //  console.log('willBeLiveAfterSave2');
        formMeta0.liveAfterSave = this.state2(cmsForm); // liveStatus();
        this.setOfferingsCountForUIFeedback2(cmsForm, formMeta0);
        return formMeta0.liveAfterSave;
    }

    isLiveOnTrainingView2(fg: FormGroup, formMeta0: any) { // is the event live on the training page
        // console.log('isLiveOnTrainingView2')
        formMeta0.publicCanSubmitNow = this.state2(fg); // liveStatus();
        return formMeta0.publicCanSubmitNow;
    }

    deepCopy(input: any) {
        return JSON.parse(JSON.stringify(input));
    }

    setOfferingsCountForUIFeedback2(ecFormFG: FormGroup, formMeta0: any) { // and for cms feedback essentialy setting	userChoicesCount 
        //  console.log('setOfferingsCountForUIFeedback');

        let ec: any = ecFormFG?.getRawValue() || {};
        formMeta0.offeringsDataCount = ec.offerings?.data.length || 0

        switch (ec.model_type) {
            case 'Seminar':
                formMeta0.userChoicesCount = this.ecAttendeesService.setSeminars(ec.offerings.data);
                break
            case 'Workshop':
                formMeta0.workshopsMeta = ec.offerings;   // required in cms only not admin
                formMeta0.userChoicesCount = this.ecAttendeesService.setWorkshops(ec.offerings.data, true);
                formMeta0.workshopsMeta.userChoicesCount = formMeta0.userChoicesCount; // 20170121
                break
            default:
                if (ec.cId) { // is null on a clear
                    console.log("incorrect event model type detected");
                }

                return;
        }
        //  console.log('formMeta0.userChoicesCount',formMeta0.userChoicesCount);
    }

    // DELETION / PURGING PROMPTS
    // used by cms, dbtaks eventslist and dbtasks purge

    displayCMSPreview(pForm: FormGroup, pView: any, formMeta0: any, allowChanges = false, envInjector: any, vcRef: any) // 20251221 to share evironment with dialog for *.service


    {  // used from many viewa
        // 220231014 refactored out to allow resuse
        //    console.log('displayCMSPreview');
        // later only need to preparing a second time if the ec is dirty or not the last one
        // console.log('Is this working in the pForm = cmsForm.getRawValue() logic below')
        // this.ec.single_meta.optional_fields = [...this.adhoc_h, ...this.adhoc_f]; // merge back

        // refactor by calling this.formMeta0.t3_meta = HERE and passing into next call, would need to changge in events also
        // prepare for displaying
        // break the reference link to ec as t3 steps mutate the ec data offerings etc
        const cmsFormLatest = JSON.parse(JSON.stringify(pForm.getRawValue()));
        const ecToPreview: any = { ...cmsFormLatest };
        //  ecToPreview.single_meta.optional_fields = [...this.adhoc_h, ...this.adhoc_f]; // merge back
        ecToPreview.eventId = ecToPreview.eventId || "" // -1;
        // ec may have more than that to be offered to public user

        // filterOfferings: TRUE  as this is meant to be what the public see
        let options = {
            eventId: pForm.get('eventId')?.value || -1, isPublic: false,
            filterOfferings: true, offset: -1, adminCRUD: { adminMode: false, preview: true },  // this is a preview of what the public should see
            disableSubmitInPreview: true,
        }

        this.ecT3CurrentService.setCurrentEventStatesReactive(ecToPreview, options, null);

        //  console.log('this.router.navigate removed 20240823')
        /*
                this.router.navigate( // jsv1 location hash replacement
                    // [],
        
                    [pView, ecToPreview['eventId'] || ''], //this fires a watcher as if a requery
                    {
                        relativeTo: this.route,
                        queryParams: { ...formMeta0.queryParams, ...{ preview: true, allowChanges: formMeta0.allowChanges } },
                        replaceUrl: true,
                        //   queryParamsHandling: 'merge'
                    });
        */

        // this is breaking the link???    
        //  console.log(pForm.get('attendees_meta').get('optional_fields')['controls'][0].getRawValue())   // before       

alert('preview, fix me')
        /*
        const dialogRef = this.dialogSecureService.showModalEventPreview({ cmsFormFG: pForm, allowChanges: allowChanges }, envInjector, vcRef);

        dialogRef.afterClosed()
            .subscribe({
                next: (R: any) => {

                    //            console.log(pForm.get('attendees_meta').get('optional_fields')['controls'][0].getRawValue())  // after 
                    //console.log('this.router.navigate')
                    // tidy up the url

                    // 20240902 cms preview which is dirty on exit was causing canDeactivate parent 
                    // cms to fire on new unsaved event
                    // HAVE TO FIND another solution
                    // ONLY happens on new preview that is dirty       
                    // ALSO displaying /secure/cms/null          
                    formMeta0['tempPreview'] = false

 
                    this.router.navigate( // jsv1 location hash replacement
                        [pView, ecToPreview['eventId'] || ''], //this fires a watcher as if a requery
                        {
                            relativeTo: this.route,
                            queryParams: { ...formMeta0.queryParams, ...{ preview: null } },
                            queryParamsHandling: 'merge'
                        });

                }
            }
            );
*/

        /* 20231014 hard refresh through this code does not update the query params the same as from button
           hence a double hard refresh will not popup, even though it is the same code on both paths
            dialogRef.afterOpened()
            .pipe(delay(3300))
            .subscribe( {
                next: R => {
                  console.log('dialogRef.afterOpened()')
                  this.router.navigate( // jsv1 location hash replacement
                  // [],
              
              
                            [], //this fires a watcher as if a requery
                            {
                              relativeTo: this.route,
                              queryParams: {...this.formMeta0.queryParams,  ...{ preview: true } },
                            //  replaceUrl: true,
                            //   queryParamsHandling: 'merge'
                   });
                } 
              }
            );
        */


    }

}
