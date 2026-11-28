
// t3 for rendering and client user inputs for submission all for admin side

// public to submit and admin use this to edit/add/delete

// plus some previews in CMS

// used by events, draft, cms->preview for EC presentation and form inputs

// from a public user's data entry point of view:
// track the current event and the input data

// essentially  enhanced from V1 _ngClient\js\events\EventState.js
// used by public, cms, draft etc.
// logic in relation to these views/previews about the CURRRENT EVENT STATE for the selected event

// refactored to include v1 offeringsService

import { Injectable, OnDestroy, Service, inject, signal } from '@angular/core';
import { BehaviorSubject, Subscription, Subject, combineLatest, of } from 'rxjs';
import { ECAttendeesService } from './ec-attendees.service';
 
// import { OverlayService } from './overlay.service';
 
import { FormGroup, FormBuilder, Validators, FormArray, AbstractControl, FormControl, ValidatorFn, ValidationErrors } from '@angular/forms';
import { DialogService } from './dialog.service';
import { debounceTime, distinctUntilChanged, retry, take } from 'rxjs/operators';
import { COMMA_SEPARATED_PHRASES, EMAIL_PATTERN, RANGE_1_10_PATTERN_STR, RANGE_1_99_PATTERN_STR, RANGE_MINUS_1_10_PATTERN_STR, STATIC_NAME_PATTERN_STR, TELEPHONE_PATTERN, TELEPHONE_PATTERN_STR, WARN_BUSINESS_CONSEQUENCES  } from '../../../shared/constants/constants';
 
 
 
import { PublicAPIService } from '../../../core/services/api/public/public-api.service';
import { NotificationService } from '../../../core/services/notify/notification.service';
import { LazyloadService } from './lazyload.service';
import { AttendeeValidator } from '../_validators/attendeeEmail-validator';
import { TenantService } from '../../../core/http/tenant.service';
 


// 20260826
// 1. Create the validator function to check for workshop duplicate choices
// called mulitple times in per control etc so many be null heading towards the value

export function workshopsDuplicateValuesValidator(isAdminOverriding: () => boolean): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    // 1. Bypass validation entirely if Admin overrides rules
    //   console.log('workshopsDuplicateValuesValidator')
    if (isAdminOverriding()) {
      return null;
    }

    const formArray = control as FormArray;
    const orderValues: any[] = [];

    // 2. Iterate through each sibling FormGroup inside the FormArray
    formArray.controls.forEach((childControl: AbstractControl) => {
      if (childControl instanceof FormGroup) {
        // Grab the 'order' control value safely
        const orderValue = childControl.get('order')?.value;

        if (orderValue) {

          // Sanitize string entries (trims whitespace) but keep numbers/booleans intact
          const sanitizedValue = typeof orderValue === 'string' ? orderValue.trim() : orderValue;

          // Track the value if it's not empty, null, or undefined
          if (sanitizedValue !== null && sanitizedValue !== undefined && sanitizedValue !== '') {
            // ensure x is differ
            orderValues.push(sanitizedValue.split('.')[1]); // only interested in yy of  x.yy 
          }
        }
      }
    });

    // 3. Determine if any sibling share the exact same 'order' value
    const hasDuplicates = new Set(orderValues).size !== orderValues.length;
    /*
        if (hasDuplicates) {
             console.log('workshopsDuplicateValuesValidator DUPLICATES DETECTED')
        }
    */
    // 4. Return error object to mark this specific FormArray invalid
    return hasDuplicates ? { duplicateArrayValues: true } : null;
  };
}


// constants on public side
export const FULL_REGISTRATION_CLOSED = "FULL – Registration closed"


@Service() // Angular 22 shorthand for @Injectable({ providedIn: 'root' })
export class ECT3CurrentService implements OnDestroy {

  private singletonGuard = inject(ECT3CurrentService, { skipSelf: true, optional: true, });

  readonly staticnamePattern = STATIC_NAME_PATTERN_STR;
  readonly emailPattern = EMAIL_PATTERN;
  readonly range_1_10_Pattern = RANGE_1_10_PATTERN_STR;
  readonly range_1_99_Pattern = RANGE_1_99_PATTERN_STR;
  readonly warn_business_conseqeunces = WARN_BUSINESS_CONSEQUENCES
  readonly comma_separated_phrases = COMMA_SEPARATED_PHRASES

  testerEmailAddress = "rlacey2@gmail.com" // 20240617 replaced all hard coded here
  // nb this the the public forms on training / draft /admin-preview
  public t3_ReadyToRender$: BehaviorSubject<boolean> = new BehaviorSubject(false);

  columnsCache: any = {};
  subsEvent: Subscription[] = [];
  subs: Subscription[] = [];
  killSubscriber = new Subject();

  t3FormFG: FormGroup | any;
  t3Attendee_FA!: FormArray;
  refreshChild2: any = {}

  // 20240616 allow messages to be passed and subscribed to, allowing field1 report syntax errors this is a tuple of objects
  ecCurrentMessage_Source$ = new BehaviorSubject({});               // 20240616 
  ecCurrentMessage$ = this.ecCurrentMessage_Source$.asObservable(); // 20240616

  ecCurrent_Source$ = new BehaviorSubject({}); // this is a tuple of objects
  ecCurrent$ = this.ecCurrent_Source$.asObservable(); // views subscribe to this to detect changes to rendered/displayed event

  ecFormData_Source$ = new BehaviorSubject({});
  ecFormData$ = this.ecFormData_Source$.asObservable(); // t3 views subscribe to this to detect changes

  t3Reset_Forms_Source$ = new BehaviorSubject({});  // indicate that all level of forms are to reset to pristine etc including multiples
  t3Reset_Forms$ = this.t3Reset_Forms_Source$.asObservable();

  t3TabIndex_Source$ = new BehaviorSubject({});
  t3TabIndex$ = this.t3TabIndex_Source$.asObservable();

  // a request to submit the formData    NOT THE STRIPE SUBMIT PATH
  private t3Submit_Source$ = new BehaviorSubject({});
  t3Submit$ = this.t3Submit_Source$.asObservable();

  private stripeOutcome_source$ = new Subject(); //  detects a click on the submit button
  public stripeOutcome$ = this.stripeOutcome_source$.asObservable();

  // cart = signal({}) // 20230608 signal

  private t3Costing_Source$ = new BehaviorSubject({});
  t3Costing$ = this.t3Costing_Source$.asObservable();

  private removedAttendee_Source$ = new BehaviorSubject({}); // only observed on the adminCRUD side
  removedAttendee$ = this.removedAttendee_Source$.asObservable();

  private recaptchRequired_Source$ = new BehaviorSubject(false);
  recaptchRequired$ = this.recaptchRequired_Source$.asObservable();

  private step2_firstVisit_Source$ = new BehaviorSubject(false);
  step2_firstVisit$ = this.step2_firstVisit_Source$.asObservable();

  private adhocChanged_source$: BehaviorSubject<Object> = new BehaviorSubject({}); //  public and authenticated
  adhocChanged$ = this.adhocChanged_source$.asObservable(); //  public and authenticated
  /*
    // the state of the component subforms to a submission used to track overall state via valid/invalid
    private t3_subFormStates_Store: any = { forms:
                                           {  admin: { type: 'parent', status: 'VALID', dirty: false,
                                                 forms: { header1: { type: 'child', status: 'VALID', dirty: false,  forms: {}} ,
                                                          header2: { type: 'child', status: 'VALID', dirty: false,  forms: {}}
                                                      }
                                            },
                                                      adminCRUD:{},
                                                      cms: {} },
                                                      submission: {}
                                            }; ecFormFG:
  */
  //  private t3_formStates_source$ = new BehaviorSubject({});
  //  t3_formStates$ = this.t3_formStates_source$.asObservable();

  ec: any = {}; // JSON should never leak to any other component ec as CRUD performed on data to optimise for t3 rendering
  ecFormFG: FormGroup | any; // may be subset of cms version, enough to meet needs here 

  // eg. setWorkshops
  formData: any = { attendees: [], paymentDetails: {}, organisation: {} };
  t3_meta: any = {};
  recaptchaData: any;
  fgEvent: FormGroup | undefined;

  cms05organisationExpectedFields = {} // 20260301

  costingData: any = signal({}) // used to communicate the cost

  //t3FormInvalid = signal({}) // 20250213 // setting emails to error not detected if form valid

  private tenantService = inject(TenantService)
  private publicAPIService = inject(PublicAPIService)
  // private overlayService = inject(OverlayService)
  private ecAttendeesService = inject(ECAttendeesService)
  private dialogService = inject(DialogService)
  private fb = inject(FormBuilder)
  private notificationService = inject(NotificationService)
  private attendeeValidator = inject(AttendeeValidator)
  private readonly lls = inject(LazyloadService)

  constructor(

  ) {
   // console.log('ec-t3-current.services')
    if (this.singletonGuard) {
      throw new Error('ECT3CurrentService is already loaded')
    }
    console.log('not 2027 ready some code commented out etc search alerts and 2027 etc')
  }

  set_ecForm_FG_partial(ec: any): FormGroup {
    // PARTIAL build the partial reactive controls to allow 
    // t3generic / draft  / cms preview and admin descendants to 
    // use to render
    // console.log('PARTIAL ONLY may need to refactor code to share with cms version');

    //   let adhoc_detail = this.deepCopy(this.ec.attendees_meta.optional_fields); // extras

    this.ecFormFG = this.fb.group(
      {
        // AT THE MOMENT ONLY BUILDING NECESSARY PARTIAL CONTROLS for public and admin CRUD here
        // issue forming these here as broken from last/name surname and choice, these questions are per attendee and part of an attendee response
        // on a per attendee basis
        //    Adhoc_d_FA: this.fb.array( adhoc_detail ? adhoc_detail.map( f => this.set_item_field_adhoc_optional_field_fg(f) ) : []),
        Adhoc_h_FA: this.fb.array([]),
        Adhoc_d_FA: this.fb.array([]),
        Adhoc_f_FA: this.fb.array([]),

        organisation: this.set_organisationCMS05FG(ec.organisation, {}),  // placebo 
        /*
                organisation: this.fb.group(
                  {
                    // PARTIAL
                    id: ['' ]
                  }),
            */
        payment_meta: this.fb.group(
          {
            // PARTIAL
            displayElectronicPaymentAdhoc: [ec.payment_meta.displayElectronicPaymentAdhoc]
          }
        )
      }
    );

    // now add the H and F fields by filtering to separate parents
    //  let adhoc_hf = this.deepCopy(this.ec.single_meta.optional_fields); // header and footer per submission questions
    this.set_ec_item_field_adhoc_optional_field_hfd(this.ecFormFG, this.ec.single_meta.optional_fields, this.t3_meta.ec_hdf_visibleArray);

    // these are per attendee i.e. d
    this.set_ec_item_field_adhoc_optional_field_hfd(this.ecFormFG, this.ec.attendees_meta.optional_fields, this.t3_meta.ec_hdf_visibleArray);

    // console.log(this.t3_meta.ec_hdf_visibleArray);

    return this.ecFormFG;
  }

  set_organisationCMS05FG(data: any = {}, options: any): FormGroup {  
    // used for public side also

    // console.log('organisation 5555 forming required fields')
    data.meta = data.meta || {};

    if (data.meta.allowLocation === undefined) {
      data.meta.allowLocation = true
    }

    data.meta.ui_search_text_size = data.meta.ui_search_text_size || 'h3'
     data.meta.ui_search_overlay = data.meta.ui_search_overlay || false

    let fg = this.fb.group(
      {

        meta: this.fb.group(
          {
            enabled: [data.meta.enabled, [Validators.required]],
            ui_text_attendee: [data.meta.ui_text_attendee, [Validators.required, Validators.maxLength(32), Validators.minLength(1)]],
            template: [data.meta.template, [Validators.required, Validators.maxLength(48), Validators.minLength(1)]],
            chooserTag: [data.meta.chooserTag, [Validators.required, Validators.maxLength(32), Validators.minLength(1)]],
            ui_text_to_display: [data.meta.ui_text_to_display, [Validators.required, Validators.maxLength(32), Validators.minLength(1)]],
            sectorNo_text: [data.meta.sectorNo_text, [Validators.required, Validators.maxLength(32), Validators.minLength(1)]],
            ui_search_text: [data.meta.ui_search_text, [Validators.required, Validators.maxLength(32), Validators.minLength(1)]],
            ui_search_text_size: [data.meta.ui_search_text_size, [Validators.required]], //20261001
            ui_search_overlay: [data.meta.ui_search_overlay, [Validators.required]], //20261001
            ui_email_prompt: [data.meta.ui_email_prompt, [Validators.maxLength(32)]],
            organisationIdRequired: [data.meta.organisationIdRequired, [Validators.required]],
            allowChooser: [data.meta.allowChooser, [Validators.required]],
            autoFillFirst: [data.meta.autoFillFirst, [Validators.required]],
            allowLocation: [data.meta.allowLocation, [Validators.required]],
            allowCountyFilter: [data.meta.allowCountyFilter, [Validators.required]],
            addressfilterfield: [data.meta.addressfilterfield, []],
            organisationMessage: [data.meta.organisationMessage, []], // 20260129
            other_fields: this.fb.control(data.meta.other_fields) // this is just an array of objects, never presented to the UI, storage only 
          }
        )
      });
    /*
  console.log('@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@')
  console.log('data.meta.other_fields')
  console.log(data.meta.other_fields)
  */
    return fg;
  }

  set_ec_item_field_adhoc_optional_field_hfd(ecFormFG: any, optional_fields: any, ec_hdf_visibleArray: any) {

    // just store the visible field names so they can be accessed quicker on t3-generic-public/cms preview
    // this is on the t3-generic-public and cms preview side of t3-generic-public but not cms without preview at the moment
    //  optional_fields  is a JSON array of objects

    // iterate optional_fields and decide which is H or F or D
    // this is replicating the CMS section 9, 8h, 8f controls to configure a question
    let fg: FormGroup;

    // console.log('TEST is this working for ADMIN CRUD with hidden fields')

    for (let i = 0; i < (optional_fields?.length ?? 0); i++) {  // switched out .map 20260508
      const fieldObj = optional_fields[i];

      // legacy v1 attribute was called enabled, but it meant if field was visible to the public
      // ng750 calls the attribute "visible"
      //console.log('ddddddddddddddddddddddddddddddddddd')

      // when in admin->edit | add, show all fields, public and preview only see visible fields
      fieldObj.visible = fieldObj.visible || this.t3_meta.adminCRUD.adminMode;  // 20230527  || fieldObj.enabled || false; // 20220513 
      //console.log('set_ec_item_field_adhoc_optional_field_hfd')


      if (fieldObj.visible || this.t3_meta.adminCRUD.adminMode) { // t3-generic-public only allowed to show fields that are visible
        fg = this.set_item_field_adhoc_optional_field_fg(fieldObj); // same as CMS build, is it needed public?

        // fg.setValue({ fieldObj['default']}); // setvalue(de


        // 20240130 after days redisovered that visible = false fields where causing an issue in a for loop
        // as they consumed a position in the saveable parent obj
        // but the mappings to visible fields did not match the offsets if some were invisible
        // hence the mapping structure below to store name and current offset

        let item = { staticName: fieldObj.staticName, currentOffset: i };

        // the visible adhoc fields are mapped into 3 data structures to cache access etc

        switch (fieldObj.which) {
          case 'h':
            ecFormFG.get('Adhoc_h_FA').push(fg);
            ec_hdf_visibleArray.h.push(item);
            break;
          case 'f':
            ecFormFG.get('Adhoc_f_FA').push(fg);
            ec_hdf_visibleArray.f.push(item);
            break;
          case 'd':
            //    console.log(fieldObj.staticName)
            ecFormFG.get('Adhoc_d_FA').push(fg);
            // 20240120 to catch offset rendering bug
            ec_hdf_visibleArray.d.push(item);  // becomes t3_meta.ec_hdf_visibleArray.d
            break;
        }
      }
      // 20240206 need access to hidden/not visibles fields in onChange code incase they are storing hidden state
      // for the logic.
      // originally generated 'extrasByKeyValue' in fields1-user-dynamic.adhoc.component which by then only had the
      // visible fields due to test above
      //   this.extrasByKeyValue = this.mapArrayToObject(this.parentFG.parent.controls); // map this control and immediate siblings

      // 20240214 now  How to get at static fields of h and f to use in any calculations ????
    }
  }


  mapArrayToObject(extrasArrayFA: any) {
    // AI optimised on 20260506
    // Levy logic
    // the parent of the current control is an array but we need to be able to access/update a specific field(s)
    // and it may be difficult to match update iterating through the array, so map to and object with keys to access easier

    //  let Okeys; (reused mutable var)
    const dictionary: any = {};

    //  .map() used but return value ignored → use loop instead
    for (const extraQ of extrasArrayFA ?? []) {

      // Object.keys() allocates array
      // Okeys = Object.keys(extraQ.controls);

      // ✅ iterate keys directly (faster, no allocation)
      for (const key in extraQ.controls) {
        dictionary[key] = extraQ;
        break; // ✅ only take first key (same behaviour as original)
      }
    }

    return dictionary;
  }

  zzmapArrayToObject(extrasArrayFA: any) {
    // Levy logic
    // the parent of the current control is an array but we need to be able to access/update a specific field(s)
    // and it may be difficult to match update iterating through the array, so map to and object with keys to access easier
    let Okeys;
    let dictionary: any = {}
    extrasArrayFA.map((extraQ: any) => {
      //  console.log(extraQ);
      Okeys = Object.keys(extraQ.controls); // the keys 
      dictionary[Okeys[0]] = extraQ;
    }
    )
    return dictionary
  }

  set_t3_Form_FG(data: any = {}, ec: any): FormGroup { // t3formFG building for view
    // console.log('DDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDD')
    // build data to request/populate intputs for events (public) side or admin CRUD or draft(preview) and CMS preview
    // data is the values to populate data entry fields or defaults
    // i.e. building the input structure to public user with field defaults and to authenticated ADMIN user for CRUD operations

    // this.cmsFormErrors = null;
    // build/rebuild the form controls
    // attendees extra / optional fields
    this.t3Attendee_FA = this.set_t3_attendees_FA(data.attendees, ec.attendees_meta, this.ec.model_type, this.ec.offerings);
    // per submission h and f adhocs
    let t3_hf_FG = this.set_t3_h_f_adhoc_fields(data.adhoc_fields, ec.single_meta.optional_fields)

    // 20230519   decide which ORGANISATION fields from CMS05 are expected on the form

    // console.log('template ', ec.organisation.meta.template)

    // 20230907 some of these fields such as 'nm' are not presented to the user, they may be in the search return and
    // as passed to the server
    // in depends on the organisation template html which are presented as an actual input


    /* 20260301
    the organisation data saved for an entry may have missing fields due to a cms05 CRUD change
    for example email and email2 are now required, but may not be in the data
    so need to ensure all fiekd fg controls are generated if needed
    */

    //console.log(data.organisation)

    this.t3FormFG = this.fb.group({
      // nb disabled fields do not appear in cmsForm.value but do appear ib cmsForm.getRawValue()    
      // all the top level attributes
      id: [data.id],                 // t10_requestHeaders.id = t10_id from the database
      parentId: [data.parentId],     // eventRequests.id
      cId: [data.cId || ec.cId],
      eventId: [data.eventId || ec.eventId],
      eventName: [data.eventName || ec.name], // [Validators.required, Validators.minLength(2), Validators.maxLength(128)]] ,
      model_type: [data.model_type || ec.model_type],
      type: [data.type],
      confirmation: [data.confirmation],
      receiptID: [data.receiptID],
      attemptHash: [data.attemptHash],
      timeStamp: [data.timeStamp],
      currentStatus: [data.currentStatus],
      mode: [data.mode],
      // 202403 ish donations to minimal means no organisation displayed
      organisation: this.set_t3_organisationFG(data.organisation, false),
      contact: this.set_t3_contactFG(data.contact),
      attendees: this.t3Attendee_FA,   // questions per attendee
      adhoc_fields: t3_hf_FG, // the storage control side of h and f single_meta.optional fields, just mixed by key=staticName
      paymentDetails: this.set_t3_paymentDetailsFG(data.paymentDetails),
      createdAt: [data.createdAt],
      updatedAt: [data.updatedAt],
      updating: [data.updating], // set on the server when reassembled to edit in admin
      // meta data travelling with the user input
      // used on the admin side
      adminMode: [data.adminMode],
      paymentSucceeded: [data.adminMode],
    });

    this.t3FormFG.get('mode')?.disable(); // only form feedback no user focus
    return this.t3FormFG;
  }

  set_t3_h_f_adhoc_fields(adhoc_fieldsObj: any, optional_fieldsArray: any): FormGroup { // adhoc_fields = h and f single questions per submission
    //  both inputs are arrays must they may not map 1 to 1 and order may be random w.r.t. each other
    //  set_t3_extras_hdf_FA
    let fg = this.fb.group({});
    let i;
    let fgModelArray;
    let fgObj: any = {};

    // build an array to create the fg below with, an fg of controls i.e. fields like set_t3_Form_FG
    for (i = 0; i < optional_fieldsArray.length; i++) {
      let f = optional_fieldsArray[i];
      // console.log(f);
      fgModelArray = this.set_t3_adhocFormControl(f, adhoc_fieldsObj);
      fgObj[f.staticName] = fgModelArray;
    }
    fg = this.fb.group(
      fgObj   // apply 1..n controls from the array assembled
    );
    return fg;
  }

  // this.testForm.addControl('new', new FormControl('', Validators.required));

  set_t3_adhocFormControl(f: any, currentValueObj: any): Array<any> { // build an array to later create a  FG for the formControlName of a single question
    //  set_t3_adhocFormControl coded SLIGHTY differntly to set_t3_adhocFG
    let currentValue;
    let validatorsA;
    let fgModelArray;
    let sn = f.staticName;
    // need to specifically check for some falsy values that may be valid
    currentValue = currentValueObj[sn]; //https://www.freecodecamp.org/news/falsy-values-in-javascript/
    // console.log(sn, currentValue);
    //currentValue = currentValueObj[sn] || null; // 20211220 removed as FALSE was being turned to null
    validatorsA = []; // a second array at offset 1
    // set the key
    fgModelArray = [currentValue]; // put in an existing value for the field
    // now is there a second array with Validators
    if (f.required) {
      validatorsA.push(Validators.required);
    }
    if (f.regex) {
      validatorsA.push(Validators.pattern(f.regex));
    }
    fgModelArray.push(validatorsA); // attach in the validators
    // here as not a validator 
    return fgModelArray;
  }

  set_t3_adhocFG(f: any, currentValueObj: any): FormGroup {
    // build a FG that for the formControlName of a single question on H, F, D
    //  set_t3_adhocFG coded SLIGHTY differntly to set_t3_adhocFormControl
    //   console.log('ddddddddddddddddddddd')
    let currentValue;
    let validatorsA;
    let fgModel: any;
    //  let fg = this.fb.group({});
    let fg2;
    let sn = f.staticName;
    // need to specifically check for some falsy values that may be valid
    currentValue = currentValueObj[sn]; //https://www.freecodecamp.org/news/falsy-values-in-javascript/
    // console.log(sn, currentValue);
    //currentValue = currentValueObj[sn] || null; // 20211220 removed as FALSE was being turned to null
    validatorsA = []; // a second array at offset 1
    fgModel = {};
    // set the key
    fgModel[sn] = [currentValue]; // put in an existing value for the field
    // now is there a second array with Validators
    if (f.required && f.visible) { // 20251207 visible needed as hidden fields still caused validation requirement
      validatorsA.push(Validators.required);
    }
    if (f.regex) {
      validatorsA.push(Validators.pattern(f.regex));
    }
    /* using regex on strings to set length never used as regex .{0,n} used
    if (f?.maxLen > 0 ) {
      validatorsA.push(Validators.maxLength(f.maxLen));
  
    }
    */

    fgModel[sn].push(validatorsA); // attach in the validators
    fg2 = this.fb.group(fgModel);
    // here as not a validator then 20240125 fnValidate for minBookValid BoM
    if (f.readonly) {
      fg2.disable();
    }

    return fg2;
  }

  set_FORMDATA_ORGANISATION(templateName: any) {
    // 20250625
    // this is cms05 dynamic change of 
    // ANY CHANGES TO THESE for new fields in the future
    // cf  organisationTemplateChange()  and set_t3_organisation() ARRAY for reports/pdf headers
    // cf organisationTemplateChange
    // cf set_FORMDATA_ORGANISATION
    // cf set_t3_organisationFG
    let data = { organisation: {} }
    // ANY CHANGES TO THESE for new fields in the future
    // cf  organisationTemplateChange()  and set_t3_organisation() ARRAY for reports/pdf headers

    switch (templateName) { // 20230519

      case 'organisation_maximum':
        data.organisation = {

          ... { // expected
            "orgContactFirstname": "",
            "orgContactLastname": "",
            "name": "",
            "shortname": "",
            "location": "",
            "nm": ".",
            "id": "",
            "email": "",
            "email2": "",
            "address1": "",
            "address2": "",
            "address3": "",
            "address4": "",
            "postcode": "",
            "telephone": ""
          },
          // update if values present
          ...data.organisation
        }

        break;

      case 'organisation_medium':
        data.organisation = {

          ... { // expected
            "orgContactFirstname": "",
            "orgContactLastname": "",
            "name": "",
            "shortname": "",
            "location": "",
            "nm": ".",
            "id": "",
            "email": "",
            "email2": "",
            "telephone": ""
          },
          // update if values present
          ...data.organisation
        }

        break;

      case 'organisation_minimal':
        data.organisation = {

          ... { // expected
            //   "nm": "",
            //   "orgContactFirstname": "",
            //   "orgContactLastname": "",
            "id": "", // needed but may be hidden
            "name": "",
            "email": "",
            "email2": "",
            "location": ".",
            "nm": ".",
            "shortname": ""
          },
          // update if values present
          ...data.organisation
        }

        break;
    }

    return data.organisation
  }

  t3_organsition_fields_expected(organisation: any) {
    // 20260301 refactored and crud organisation min vs max etc issues on existing event

    // return an array of the current fields expected from cms05 setting for organisation
    let templateName = organisation.meta['template']
    let ORGID = organisation.meta['sectorNo_text']
    let ORGNAME = organisation.meta['ui_text_to_display']
    //   let ORGID = this.cms05_organisation_meta_FG.get('sectorNo_text')?.value;

    //   let ORGNAME = this.cms05_organisation_meta_FG.get('ui_text_to_display')?.value;

    let other_fields: any = []
    switch (templateName) {

      case 'organisation_notused': // 20250626

        other_fields = [
          { "text": "id", "csvlabel": ORGID },
          { "text": "name", "csvlabel": ORGNAME }
        ]

        break

      /* // 20260908 
      notice shortname and location are not part of ALL, they are "business logic" during save.
      Location is at the bottom as logic
      */

      case 'organisation_maximum':

        other_fields = [
          { "text": "orgContactFirstname", "csvlabel": "Org Contact Firstname" },
          { "text": "orgContactLastname", "csvlabel": "Org Contact Lastname" },
          //  { "text": "id", "csvlabel": ORGID },
          { "text": "name", "csvlabel": ORGNAME },

          { "text": "email", "csvlabel": "Org Email" },
          { "text": "email2", "csvlabel": "Org Email2" }, // 20260301
          { "text": "telephone", "csvlabel": "Org Telephone", "asString": true },
          { "text": "location", "csvlabel": "Org Location" },
          { "text": "address1", "csvlabel": "Org Address 1" },
          { "text": "address2", "csvlabel": "Org Address 2" },
          { "text": "address3", "csvlabel": "Org Address 3" },
          { "text": "address4", "csvlabel": "Org Address 4" },

          { "text": "postcode", "csvlabel": "Org Post Code" }

          //	{ "text": "fax" , "csvlabel" : "Org Fax", "asString" : true}
        ];

        break

      case 'organisation_medium':

        other_fields = [
          { "text": "orgContactFirstname", "csvlabel": "Org Contact Firstname" },
          { "text": "orgContactLastname", "csvlabel": "Org Contact Lastname" },
          //   { "text": "id", "csvlabel": ORGID },
          { "text": "name", "csvlabel": ORGNAME },
          { "text": "email", "csvlabel": "Org Email" },
          { "text": "email2", "csvlabel": "Org Email2" }, // 20260301
          { "text": "telephone", "csvlabel": "Org Telephone", "asString": true },
        ];

        break

      case 'organisation_minimal':

        other_fields = [
          //  { "text": "id", "csvlabel": ORGID },
          { "text": "name", "csvlabel": ORGNAME },
          { "text": "email", "csvlabel": "Org Email" },
          { "text": "email2", "csvlabel": "Org Email2" }, // 20260301
          //      { "text": "telephone", "csvlabel": "Org Telephone", "asString": true },
        ];
        break
    }

    // 20260617 dynamic true/false for certain fields

    if (organisation.meta.organisationIdRequired) {
      other_fields.push({ "text": "id", "csvlabel": ORGID })
    }

    /*
    if (organisation.meta.allowLocation) {
      other_fields.push({ "text": "location", "csvlabel": "Location" })
    }
     */ 
    // 20261111 always a shadow field,  even if not show to public
      other_fields.push({ "text": "location", "csvlabel": "Location" })


    // 20260908
    //   console.log('short name insert, it is a show field')
    other_fields.push({ "text": "shortname", "csvlabel": "Short name" })
    // remove any fields that are not required?

    return other_fields;
  }

  set_t3_organisationFG(data: any, mustBuild: any): FormGroup {  // CONTROLS

    // 20250625 the controls for organisation are built based on the t3 attributes
    // they change in the CMS05 hence must be flexible to add controls based on data usage

    // cf organisationTemplateChange
    // cf set_FORMDATA_ORGANISATION
    // cf set_t3_organisationFG


    // one of three templates in html which needs matching controls and matching csvlabels for reports
    console.log('4444 set_t3_organisation 88888888888888888888888888888888888888888888888888888');
    //  console.log(data)
    // data.location = data.location || "."

    let fg: FormGroup = this.fb.group(
      {
        /*
        20230518 removed and made dynamic as not all organisation forms have all inputs and hence  
        unused fields failed validation see below
        */
      }
    );

    // 20250626 mustBuild allows cms changes to be prepared independently of the ENABLED
    // mustBuild is false for public path
    if (!mustBuild && this.ec.organisation.meta.enabled === false) {   // 20240503 
      // not reaching the server side to be saved?
      // this is used for anonymous situations like charity donation
      fg.addControl('id', this.fb.control('none', [Validators.required]))
      fg.addControl('name', this.fb.control('none', [Validators.required]))
    }

    else {

      // organisation data is needed

      //   alert('fix for minimal orgcontact etc')

      // need to check the attributes present and explicitly build fg

      // fg.addControl('choice', this.fb.control(data.choice, [Validators.required])) // only 1 choice

      // also see related  searchOrganisationResult(orgChoice) of the t3 side

      // dynmaically build the controls for the organisation
      // careful some of these are not visible to the user

      //console.log('data',data)

      if ('id' in data) {
        fg.addControl('id', this.fb.control(data.id, [Validators.required, Validators.maxLength(16)]))
      }
      else {     // placebo value, id is not input by the public, but we send 'none' as the value
        fg.addControl('id', this.fb.control('none', [Validators.required]))
      }

      if ('name' in data) {
        fg.addControl('name', this.fb.control(data.name, [Validators.required, Validators.minLength(1), Validators.maxLength(64)]))
      }

      if ('nm' in data) {
        // eventually name without any major address part
        data.nm = data.nm || data.name  // 20230406 nm should not have the address present, only the school name
        fg.addControl('nm', this.fb.control(data.nm, [Validators.required, Validators.minLength(1), Validators.maxLength(64)]))
      }

      //    console.log('vvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvvv')
      if ('shortname' in data) {
        // from CRM may be used in conference labels
        data.shortname = data.shortname || data.nm || data.name || "_" // 20231006  
        fg.addControl('shortname', this.fb.control(data.shortname, [Validators.required, Validators.minLength(1), Validators.maxLength(64)]))
      }

      if ('email' in data) {
        fg.addControl('email', this.fb.control(data.email, [Validators.required, Validators.pattern(this.emailPattern)]))
      }

      if ('email2' in data) {
        fg.addControl('email2', this.fb.control(data.email2, [Validators.required, Validators.pattern(this.emailPattern)]))
      }

      if ('orgContactFirstname' in data) {
        fg.addControl('orgContactFirstname', this.fb.control(data.orgContactFirstname, [Validators.required, Validators.minLength(1), Validators.maxLength(32)]))
      }

      if ('orgContactLastname' in data) {
        fg.addControl('orgContactLastname', this.fb.control(data.orgContactLastname, [Validators.required, Validators.minLength(1), Validators.maxLength(32)]))
      }

      if ('location' in data) {
        data.location = data.location || "_"
        fg.addControl('location', this.fb.control(data.location, [Validators.required, Validators.maxLength(64)]))
      }

      if ('address1' in data) {

        fg.addControl('address1', this.fb.control(data.address1, [Validators.required, Validators.maxLength(64)]))
      }

      if ('address2' in data) {

        fg.addControl('address2', this.fb.control(data.address2, [Validators.maxLength(48)]))
      }

      if ('address3' in data) {

        fg.addControl('address3', this.fb.control(data.address3, [Validators.maxLength(48)]))
      }
      if ('address4' in data) {

        fg.addControl('address4', this.fb.control(data.address4, [Validators.maxLength(48)]))
      }

      if ('postcode' in data) {

        fg.addControl('postcode', this.fb.control(data.postcode, [Validators.maxLength(16)]))
      }

      if ('telephone' in data) {

        fg.addControl('telephone', this.fb.control(data.telephone, [Validators.required, Validators.pattern(TELEPHONE_PATTERN)]))
      }

    }

    return fg;
  }

  set_t3_contactFG(data: any): FormGroup {
    let fg = this.fb.group(
      {
        lastname: [data.lastname],
        firstname: [data.firstname],
        email: [data.email],
        email2: [data.email2],
        phone: [data.phone]
      }
    );
    return fg;
  }

  set_t3_paymentDetailsFG(data: any): FormGroup {
    /*
    "paymentDetails": {
      "description": "aaaaaaa                    ",
      "agent": "StripeV3PI",
      "eventId": 345,
      "amount": 2.22,
      "amountInCents": 222,
      "amount_receivedCents": 0,
      "isPaidEvent": true,
      "metadata": {
        "attendees": 2,
        "expectedAmountInCents": 222
 //added on return trip from stripe
         this.formData.paymentDetails.metadata.pi_id = paymentResponse.paymentIntent.id;
          this.formData.paymentDetails.metadata.amountInCentsPaid = outcome['amountInCentsPaid'];
          this.formData.paymentDetails.metadata.amountPaidFormatted = outcome['amountPaidFormatted'];
      },
      "paymentMethod": "card"
    }
  
     
    */
    data.metadata = data.metadata || {};  // if the fields are not included here they will be missed as this is not V1 simple objects
    let fg = this.fb.group(
      {
        'eventId': data.eventId,
        'calculationModel': data.calculationModel,
        'description': data.description,
        'agent': data.agent,

        'amount': data.amount,
        'amountInCents': data.amountInCents,
        // 'amount_receivedCents':data.amount_receivedCents,
        'isPaidEvent': data.isPaidEvent,
        'electronicPaymentStatus': data.electronicPaymentStatus,  //   [  Validators.required, Validators.pattern(/^true$/)]  ],    '^(yes|no)$';   // no  / at start or end
        'paymentMethod': data.paymentMethod,
        'metadata': this.fb.group({
          'attendees': data.metadata.attendees,
          'pi_id': data.metadata.pi_id,
          'expectedAmountInCents': data.metadata.expectedAmountInCents,
          'amountInCentsPaid': data.metadata.amountInCentsPaid,
          'amountPaidFormatted': data.metadata.amountPaidFormatted
        })
      }
    )
    return fg;
  }

  set_t3_attendees_FA(attendees: [], attendees_meta: any, model_type: any, offerings: any): FormArray {
    // create the attendees array data structures
    // t12 + others level in the database
    // ensure each attendee has all the enabled questions if for public
    // admin->re-edit needs to see all fields that have responses that are still present in the data from the db
    // cms see all questions
    // public see enabled
    // admin->re-edit sees all enabled, means there may be some data inputs not displayed if question enabled after 
    //console.log('set_t3_attendees_FA')
    let fa: any = this.fb.array([]);
    let i;
    let fg;
    for (i = 0; i < attendees.length; i++) { // build one detail/attendee set of questions
      fg = this.set_t3_attendee_FG(attendees[i], attendees_meta.optional_fields, model_type, offerings, i);
      fa.push(fg)
    }
    return fa;
  }

  set_t3_attendee_FG(data: any = {}, optional_fields: Array<any> = [], model_type: any, offerings: any, i: number = 0): FormGroup {
    // console.log('t12 and t14');
    //    console.log(data);
    // t12 level id on the database, handling a single ATTENDEE 
    // data is existing or default values if present, optional_fields are the dynamic adhoc fields presented to the user public/admin for CRUD
    // console.log('set_t3_attendee_FG')
    // data.id2 = data.id2 || (+new Date()).toString(36); // this is client side, id is server side table
    data.id2 = (+new Date()).toString(36) + i; // this is client side, id is server side table
    //console.log('set_t3_attendee_FG', data.id2)
    data.admin = data.admin || {};
    data.extras = data.extras || [];
    let extras_FA = this.set_t3_extras_hdf_FA(data.extras, optional_fields); // per attendee build in the extra questions

    let workshops_FA: any = null;
    // specific to workshops
    // console.log('matchExtras', data.extras)
    let fg: FormGroup = this.fb.group({
      lastname: [data.lastname, [Validators.required, Validators.maxLength(32), Validators.minLength(1)]],
      firstname: [data.firstname, [Validators.required, Validators.maxLength(32), Validators.minLength(1)]],
      id: [data.id], // t12_id this will be an integer row id from the database
      id2: [data.id2, Validators.required], // used internally front end to cascade changes
      t14_id: [data.t14_id], // this will be an integer row id from the database
      order: [data.order, Validators.required],
      // below   choice: [data.choice, Validators.required],

      deleted: [data.deleted || 0],
      eventId: [data.eventId],
      parentId: [data.parentId],
      attendee_offset: [data.attendee_offset],
      emailDetected: [data.emailDetected || false], // 20231118 to aid in admin->edit resent only set on save
      //   position: [data.position, Validators.required], // deprecated
      //   lunch: [data.lunch, Validators.required],       // deprecated
      extras: extras_FA,
      admin: this.fb.group(
        {
          notes: [data.admin.notes]
        }
      )
    }
      ,
      // 20250215 per attendee, need to check the nested array of questions to validate emails

      { // 20250215
        validators: [this.attendeeValidator.emailsMatch()],  // applied to the formArray as must find the fields
        // updateOn: 'change',
        updateOn: 'blur',
      }

    );

    // now append the controls for the event type 

    switch (model_type) {

      case 'Seminar':
        fg.addControl('choice', this.fb.control(data.choice, [Validators.required])) // only 1 choice
        break;

      case 'Workshop':
        workshops_FA = this.set_t3_workshop_choices_t14(data.choices, offerings, data.parentId);
        fg.addControl('choices', workshops_FA); // multiple choices



        // calling updateValueAndValidity() '

        // making the next required would prevent valid reasons to duplicate, WARNING should be enough
        // fg.addControl('valid', this.fb.control(data.valid, [] )); // used to track overall state of choices
        fg.get('order')?.setValue(-1); // not used at this type level, but a required field


        break;
    }

    //     this.watch_id_of_AdhocChanged(fg, data.id2, 'd'); // this is at the service level as opposed to the component
    //     console.log(fg.getRawValue());

    // 20240503  for anonymous donations with no names requested
    if (this.ec.attendees_meta.requestName === false) { // Another A Another as default values 
      fg.get('lastname')?.setValue('Another')
      fg.get('firstname')?.setValue('A')
    }

    return fg;
  }

  // choicesPickedShadow choicesToPickFrom

  set_t3_workshop_choices_t14(userSlotChoices: any, offerings: any, parentId: any): FormArray {

    //20240908 bug, if a choice is added later, its parentId and id not set

    // build the type2 slots/workshops structures complicated by outer integer x and inner sub choice of x.xx format
    // parsing needs to be done to get the choices to populate the dropdown etc and store the choice
    // on CRUD the x.xx is needed to picker the correct outer again
    /*
    this.t3_meta.workshopsMeta.attendeeChoicesShadow is represented as follows on a blank choice, the integer keys are placeholders
    that will be changed to 1.xx and 2.xx etc to represent the users choice
    [
    0: {order: '1', session: 'Morning', workshop: '', pick: true, required: true}
    1: {order: '2', session: 'Afternoon', workshop: '', pick: true, required: true}
      ]
    
    this changes after user data entry to

    (2) [{…}, {…}]
    0: {order: '1.04', intOrder: '1', pick: true, required: true, session: 'Morning', …}
    1: {order: '2.08', intOrder: '2', pick: true, required: true, session: 'Afternoon', …}

    NOTICE the order attribute has changed and the session has a STRING VALUE 

    t14 some columns

    1.01	Morning -~- 1.aaaaaaaaaaaaaaaaa
    2.02	Afternoon -~- 2. bbbbbbbbbbbbbbbbbbbbbbbbb
    1.03	Morning -~- 3.cccccccccccccccccccccccccccccc
    8.88	Afternoon -~- 4.ddddddddddddddddddddddddddddd


    for a null entry we need parentId and a null id (to allow t14 insert on save)
    
    this is the data structure required or each combo
{
    "id": 104,
    "parentId": 2954,
    "order": "1.03",
    "session": "Morning Session ",
    "workshop": "3. What’s going on for, and with, our 2nd Years?"
}
 

    */

    let slots = this.t3_meta.workshopsMeta.attendeeChoicesShadow; // array of objects ready for the user choice of workshop
    let fg;
    let data;
    let aSlot
    let userSlotChoicesByKey: any = {};
    let userSlotChoicesByKeyCount = 0;

    /* 
    20240908 this was an attempt to allow an admin etc append a t14 workshop choice due
    to the choice being missing, as cms 10 changed after going live, so some attendees may have a missing choice(S)
    This should be statistically rare and WAS discovered on BAD test system event, so possibly not realistic
    see sp_t10_t12_t14_workshop_missing which will at least identify these

    console.log('CHECK THIS CAREFULLY, not cycling correctly')
    slots.map( s => {
      // create the provional structures for all the combos for workshops
 
      if (s.order > "") { // 20240909
        // this is a order (integer) mapping of the attendee slot and workshop 
        // e.g userChoice
        // for a null entry we need parentId and a null id (to allow t14 insert on save)
          aSlot = {  "id": -1,  "parentId": parentId, "order": s.order,
                  "session": "yy",
                  "workshop": "xx"
              }
              aSlot.session = s.session  
        userSlotChoicesByKey[parseInt(s.order, 10)] = aSlot;
      }

    })
      */


    // slots = userSlotChoices is an array and so is slots, they may not be aligned 1:1 by offset due to configuration state changes
    // so need to match up carefully
    // Assuming for now the cms side is correct, which means the user data may not match if CRUD on cms side since going live

    // Use the cms side to create the structure, but the data if present comes from the public side

    // convert userSlotChoices to an object with keys



    // 20240908 discovered that userSlotChoices may be less that expected, possibly due to a CMS choice being added later
    // try and detect that here and fill in with necessary blanks
    // count is from ec, not the t3_form

    // in admin mode all slots should be present to edit

    //if (offerings['attendeeChoicesShadow'])

    // these are the existing choices made for this attendee
    /*
        userSlotChoices.map((userChoice: any) => {
          // on a blank form for data entry userChoice.order is an integer due to default value
          // on a CRUD revisit, it is a string x.yy
          // we need to parse out the integer part
          if (userChoice.order > "") {
            // this is a order (integer) mapping of the attendee slot and workshop 
            // e.g userChoice
    
            userSlotChoicesByKeyCount++
            userSlotChoicesByKey[parseInt(userChoice.order, 10)] = userChoice;
          }
    
        })
    
        console.log(userSlotChoicesByKey)
        console.log(userSlotChoicesByKeyCount)
    
        userSlotChoicesByKey = {};
        userSlotChoicesByKeyCount = 0;
    */

    // AI optimised on 20260508

    for (const userChoice of userSlotChoices ?? []) {
      // on a blank form for data entry userChoice.order is an integer due to default value
      // on a CRUD revisit, it is a string x.yy
      // we need to parse out the integer part

      const order = userChoice.order;

      // userChoice.order > "" → unclear string comparison
      // explicit check for value presence
      if (order !== undefined && order !== null && order !== "") {

        // this is a order (integer) mapping of the attendee slot and workshop 
        // e.g userChoice

        const key = parseInt(order, 10);

        // guard against NaN
        if (!Number.isNaN(key)) {
          userSlotChoicesByKeyCount++;
          userSlotChoicesByKey[key] = userChoice;
        }
      }
    }

    const isAdminMode = this.t3_meta?.adminCRUD?.adminMode || false // 20260826
   // console.log(isAdminMode)
    //  console.log(userSlotChoicesByKey)
    //  console.log(userSlotChoicesByKeyCount)

    // 20240908  never rains...
    // saving an existing choice and a new choice means there is now
    // way at the moment of getting the new ID of any new choice.
    // 

    /*
// at this point, userSlotChoicesByKey may not have an entry for every SLOT
// so fix this
if (userSlotChoicesByKey.keys.length !== slots.length) {
  // we need to create the missing slots and set the parentId
  console.log(parentId)
  alert(99)
}
  */



    // console.log(userSlotChoicesByKey)
    /*
    order: "2"
pick: true
required: true
session: "Afternoon"
workshop: ""
    */

    //   this.ecAttendeesService. getVisibleSessionSlots(); // admin mode all slots???
    let workshopSlots: FormArray = this.fb.array(
      [], {
      validators: [workshopsDuplicateValuesValidator(() => isAdminMode)]
    }
 
    );

    // 20260826 validator to prevent duplicates as setError not working as expected to mark form invalid
    console.log('attendee')
    //workshops_FA.addValidators(workshopsDuplicateValuesValidator)
    //workshops_FA.updateValueAndValidity() // 20260826
 

    //console.log('may need to strip out the integer from 1.01 etc to get relevant choices')
    // if this is an empty form then use an integer to present the dropdown choices
    // if it is a CRUD from the admin, then the integer is available as part of the existing order x.yy

    for (const s of slots ?? []) { // slots are the outer parent i.e. the morning or afternoon, day1, day 2 slots

      // order is the string "1.01", "1.02 etc"
      data = userSlotChoicesByKey[s.order] || {}  // undefined;  //   {} here in first logic , 

      /* attempt at 20240908 t14  null for workshop issue
      if (data['order'] === undefined) {
        // 20240908 had a slot 2, but no slot 1, hence nulls placed in the fg

        // bigger problem is that this slot choice does not have a id for 
        data.order = s.order
      }
      */

      // NOTE required = true || pick = true at the offering.data level will means s.pick is true
      data.pick = data.pick || s.pick; // needed as data.pick can be undefined
      fg = this.fb.group(
        { // 20260318 listed fields for best workshop admin->json
          intOrder: s.order,// the 1 of 1.04 etc
          session: data.session || s.session,
          order: data.order, //  set to an integer above  XXXX NB order is from S, i.e. the CMS master list, not the user data
          workshop: data.workshop, // 20251207 moved validator below if required
          pick: data.pick || s.pick,
          required: data.required || s.required,

          parentId: data.parentId,
          id: [data.id]  // this will be an integer row id from the database IF PREVIOUSLY SAVED
        }
      );
      // order [disabled]="!S.get('pick').value && !adminMode" 
      if ((data.required || s.required)) { // 20251207
        fg.get('workshop')?.setValidators([Validators.required])
      }


      this.t3_meta.adminCRUD = this.t3_meta.adminCRUD || {};
      //  if( !fg.get('pick').value && !this.t3_meta.adminCRUD.adminMode ) {
      if (!data.pick && !this.t3_meta.adminCRUD.adminMode) {
        // this is the field that takes the workshop choice from the select 
        // may be impossible to disable until 
        //   console.log('check this set_t3_workshop_choices_t14')
        fg.get('order')?.disable();
        // 
      }
      if (!data.required && !data.pick) { // user may skip this selection
        fg.get('workshop')?.setValidators(null); // reset by user selection of pick
      }

      //  fg.get('order').disable();

      workshopSlots.push(fg);
    }

    return workshopSlots;
  }

  set_t3_extras_hdf_FA(extrasObj: any, optional_fieldsArray: Array<any> = []): FormArray {  // d only

    // extras as an OBJECT of fieldname keys and values is the existing or default values for each field
    // optional_fields (Adhocs) is an array of objects representing the master configuration of each field for this WHICH type
    // The array must have a presented value set if matched in the extras OBJECT, whem building the FG per question
    // We are iterating the array
    // it is possble to have orphaned fields from older data if field is renamed in the cms
    // data is stored against the Static Name Internal i.e. 'text' attribute and not the id

    // for an attendee on a submission build the reactive controls for the adhoc fields to collect data or represent to edit on the admin side

    // as code is used for cms and public/re-edits 
    // public should only see currently enabled fields and preview/draft etc
    // cms / admin->reedit should show all fields and data
    // for business reasons it is possible a field was presented to the public initally and later diabled/deleted from the set
    // or the question may be a late decision which means early responses may not have been presented with the question.
    // This would mean issues for validation in admin->Re-edit
    // field enabled status should always control the display to public/edit/re-edit.

    let extras_hdf: FormArray = this.fb.array([]);
    let fg2;

    // we have to ensure for various reasons that extras maps to the enabled optional fields
    let matchedExtras: any = [];

    // extras is the current array with potential values as [ {name1: value1}, {name2: value2} ...] from the database (if re-edit)
    // so turn into a dictionary to read the values out quickly below when forming the control rather than having to search the array each time inside the inner loop
    // this returns the first key: Object.keys(objectName)[0]
    //console.log('set_t3_extras_hdf_FA')

    for (const f of optional_fieldsArray ?? []) {
      // VISIBLE ONLY which causes issues accessing hidden fields supplying values

      fg2 = this.set_t3_adhocFG(f, extrasObj);
      extras_hdf.push(fg2);
      //console.log('need to test that deleted fields, orphaned fields via cms name changes are mapped correctly to formcontrols')
      //  }
    }
    extrasObj = matchedExtras;
    return extras_hdf;
  }

  uniqueId2(which: any) { // HEURISTICALLY highly likely for needs here 20240625 inline x n

    //  let temp = which + (Math.random() * 100).toString().replace(/\./, "").substring(0, 9) // HEURISTICALLY 
    // return temp
    // actual random characters start at index 2 as first two are 0.XXXXXXX always
    return which + crypto.randomUUID().replace(/-/g, '').slice(0, 12); // AI suggested 20260509

    /*
        let temp = Date.now().toString()
        let tempL = temp.length
    
        let id2 =   temp.substring(tempL-6, tempL) // + data.which + data.order ;
        id2 = id2 +
        console.log(temp)
        console.log(id2)
        id2 = which + temp.substring(tempL-6, tempL) 
        id2 = Math.random() * 100 + id2 
        return id2
        */
  }

  set_item_field_adhoc_optional_field_fg(data: any = {}): FormGroup {
    // shared by public and admin side
    // static in staticName means the database side, the name can be changed in cms unless one of the 
    // special types, such as attendeeEmail, it should not be changed after going live as different names will be mismatched columns

    data.selectionLE = data.selectionLE || [];
    // console.log('set_item_field_adhoc_optional_field_fg')
    // may have been coded out? console.log('fix this toggle causes events to fail is it v1 vs ng2 issue???');

    data.id2 = data.id2 || this.uniqueId2(data.which) // session unique id for this fg

    //  data.id2 = data.order + (+new Date()).toString(36); // this is client side for session uniqueness, id is server side table

    // for backward pasting
    data.staticName = data.staticName || data.text
    data.staticNameLocked = data.staticNameLocked || false
    data.onChangeEnabled = data.onChangeEnabled || false

    if (data.break === undefined) { // 20240126
      data.break = true; // let user set to false to group on same row
    }
    // data.break = data.break || false; // 20240126

    //console.log("put all these attributes into preparedFields once best defaults known")
    data.justify = data.justify || "justify-content-center"
    data.justify_label = data.justify_label || "justify-content-end"

    data.width_row = data.width_row || 'w-100';  // 20240127  d-flex    a) % of the row
    data.width_cell = data.width_cell || 'w-100';  // 20240127  d-flex  b) % of cell within % of the row
    data.width_field = data.width_field || 'w-100';  // 20240126        c) % for field as  % of cell within % of the row

    data.rowno = data.rowno || 99
    data.cssClasses = data.cssClasses || ""


    // 20251416   
    data.areaGrid = data.areaGrid || "col-12";    // full row
    data.areaJustify = data.areaJustify || "me-auto"; // to the left
    data.labelJustify = data.labelJustify || "me-auto"; // to the left
    data.inputJustify = data.inputJustify || "me-auto"; // input within its parent
    data.width_minimum = data.width_minimum || 0

    // console.log('responsive remember mt-auto for same row inputs etc 20251116 ****************')
    //console.log('data.width_minimum = ' + data.width_minimum)

    delete data.fpc; // 20240126 fpc legacy pixel way back 

    // console.log(data)


    //  console.log(data.staticName)
    let fg = this.fb.group({
      //  gI: "", // used to track valueChanges only in CMS
      id: [data.id], // db primary key present only after a save
      id2: [data.id2], // used to ensure uniqueness and on the scoll to logic
      which: [data.which, Validators.required], // no user access
      break: [data.break, Validators.required],
      // DEPRECATE LATER TEXT EVENTUALLY and move to staticName
      //  text: [data.staticName || data.text, [Validators.required, Validators.maxLength(32), Validators.minLength(1), Validators.pattern(this.staticnamePattern)]], // static intenal name - short and snappy
      staticName: [data.staticName, [Validators.required, Validators.maxLength(32), Validators.minLength(1), Validators.pattern(this.staticnamePattern)]], // static intenal name - short and snappy    
      staticNameLocked: [data.staticNameLocked],
      type: [data.type, Validators.required],
      order: [data.order, [Validators.required, Validators.pattern(this.range_1_99_Pattern)]],
      justify: [data.justify, Validators.required],
      justify_label: [data.justify, Validators.required],
      alignment: [data.alignment, Validators.required],
      // fpc: [data.fpc, Validators.required], // holds a class value  width: [data.width, Validators.required],
      width_minimum: [data.width_minimum, Validators.required], // minimum px DEPRECATED for 20251116 ??
      width_row: [data.width_row, Validators.required],
      width_cell: [data.width_cell, Validators.required],
      width_field: [data.width_field, Validators.required],
      rowno: [data.rowno, Validators.required],
      // nb .enabled, means the field is visible, required input means a value is need, versus readonly which means it is locked vs fnVisible which means it is not displayed
      // field name visible DEPRECATE LATER as replcated by staticVisible
      //  fnVisible: [data.staticVisible || data.fnVisible, Validators.required],
      // CANNOT DO THIS LINE AS fnVisible may be TRUE staticVisible: [data.staticVisible || data.fnVisible, Validators.required],  // field name visible
      staticVisible: [data.staticVisible, Validators.required],  // field name visible
      // DEPRECATE enabled LATER once all events are using visible and forms V1 needs enabled as the field

      // 20230527
      //enabled: [data.visible || data.enabled, Validators.required], // crashes when NOT included 
      visible: [data.visible, Validators.required],

      readonly: [data.readonly, Validators.required],
      required: [data.required, Validators.required],
      cssClasses: [data.cssClasses],
      regex: [data.regex],
      regexLocked: [data.regexLocked],
      counter: [0], // to flush changes between sibling components etc
      label: [data.label],
      default: [data.default],
      //  cols: [options.cols, Validators.required],
      onChangeFN: [data.onChangeFN],
      onChangeEnabled: [data.onChangeEnabled],
      //  selection: [data.selection, [Validators.pattern(this.comma_separated_phrases)]], // may be empty
      selection: [data.selection], // may be empty if the type is not relevant which means issues validating when present
      selectionLE: this.fb.array((data.selectionLE).length > 0 ? data.selectionLE.map((f: any, i: any) => this.set_cms_hfd_SelectionLE(f, i)) : []),

      // 20240204 session meta data for the ui 
      note: [data.note || ""],
      //  _selected: [false],  // always undefined when creating, used on cms to batch
      /*
                                  1) adhoc-container {{ colFitClasses.xs1sm3 }} 
                                  2) adhoc-label  {{ colFitClasses.hr_end }}
                                  3) adhoc-input {{ colFitClasses.hr_center }}
      */
      // 20251116 responsive formatting

      /* how many columns for this question etc in responsive style */
      areaGrid: [data.areaGrid, [Validators.required]],
      /* justification with the areaGrid */
      areaJustify: [data.areaJustify, [Validators.required]],
      labelJustify: [data.labelJustify, [Validators.required]],
      inputJustify: [data.inputJustify, [Validators.required]],


      // 20251116 BETA remove these
      //  adhocContainerCol: [data.adhocContainerCol || "col-12", Validators.required],
      //  adhocAreaJustify: [data.adhocAreaJustify || "me-auto", Validators.required],
      //  adhocLabelJustify: [data.adhocLabelJustify || "me-auto", Validators.required],
      //  adhocInputJustify: [data.adhocInputJustify || "me-auto", Validators.required],

    });

    //   fg.get('_selected').setValue(false, { onlySelf: true });


    // decide if some fields on the admin UI are locked as the contents of the fields must not be changed by the user

    if (data.regexLocked) {    // comment this out for a period of time to allow edits of regex
      fg.get('regex')?.disable();
    }

    if (data.staticName && (data.staticNameLocked || data.staticName.toLowerCase() === 'attendeeemail')) { // static field name that user cannot change name of as used in reports/exports
      //disableing means getRawValue() must be used to return this or similar fields
      // CAREFUL HERE AS DISABLED FIELDS NOT PASSED VIA .value

      // cannot do this as control to prompt for inputs by type
      fg.get('type')?.disable(); // cannot change type, delete and append again
      fg.get('staticName')?.disable();

    }
    return fg;
  }

  set_cms_hfd_SelectionLE(data: any, i: any): FormGroup { // shared by public and admin side
    // selectionLE: [   {  "id": "asdf1" make unique, "name": "Alpha",  "enabled": true  },
    data.id = data.id || (+new Date()).toString(36) + '' + i; // esnure each id is unique here
    let fg = this.fb.group({
      id: data.id,
      name: [data.name, [Validators.required, Validators.maxLength(48), Validators.minLength(1)]], // allow to be emptt to large body of text
      enabled: [data.enabled, [Validators.required]]
    });
    return fg;
  }

  ngOnDestroy() {
    // prevent memory leak when component destroyed
    this.killSubscriber.next(-1);
    this.killSubscriber.complete();
    this.subs.forEach(sub => sub.unsubscribe());
    this.subsEvent.forEach(sub => sub.unsubscribe());
  }

  clearEvent() {
    console.log('clearEvent');
    // break all the references
    this.ec = { eventId: -1, name: '', offset: -1 };
    this.ecFormFG = null;
    this.t3FormFG = null;
    this.refreshChild2 = {}
    this.t3_ReadyToRender$.next(false);
    this.t3_meta.liveSystem = false
    this.t3_meta.saveAttempted = false

    this.t3_meta.paymentSucceeded = false; // 20240824
    this.t3_meta.pi_id = null; // 20240824

    this.t3_meta.dataSavedSuccessfully = false // 20260501 moved here    20250507 

    this.informWatchersToRefreshEvent({ ec: this.ec, t3_meta: this.t3_meta || {}, t3_formData: {}, ecFormFG: null, t3FormFG: null, refreshChild2: {} });
    this.t3Costing_Source$.next({ amount: 0, attendeeCount: 0, costFormatted: '0.00' }); // do this just in case
    //   this.resetSubFormsStatus();
  }

  deepCopy(input: any) {
    return JSON.parse(JSON.stringify(input));
  }

  preSaveProcessing(dataToSave: any, AttendeeOverride = false) { // IT IS JSON FROM HERE
    dataToSave.eventId = dataToSave.eventId || this.ec['eventId'];

 
    console.log('preSaveProcessing()');

    const google = this.recaptchaData || {};
    let max = this.t3_meta.maxAttendees || 10; // if 10 changed, ensure server follows cloud/main.js

    // public have a max set in cms9, it may have changed overtime by admin
    // admin can always save all data in the forms
    // discovered this data on older entry when editing and not changing attended > 1
    let aL = dataToSave.attendees.length; // 20231117
    if (AttendeeOverride && aL !== max) {
      max = aL;
    }

    //  This trimming, for some reason causes attendees to disappear
    //  from the view, hence no printing, still in array.
    //  let xx = $scope.formData.attendees.splice(0, max);
    // 	$scope.formData.attendees = xx; // trim out unwanted attendees
    // const dataToSave = this.deepCopy(formData);

    // 20180830 remove any comma from location


    if (dataToSave.organisation && dataToSave.organisation.location) { // ensure no , in the field and multiple spaces become one
     /* 20260912
        tested this with shortname = [Alexandra College, DublinZZZ] and location = [DublinZZZ]
        from the AUTO FILL Search + others
        the process in this case made shortname [Alexandra College]
        not , or trailing space

        20260915 Highly unlikely that this code SWAPPED Castlebar for Louisburg both same county
     */
     
      console.log('Business logic organisation')
      // move this to server side?  it is done for public and admin CRUD
      dataToSave.organisation.location = dataToSave.organisation.location.replace(/,/g, '-').replace(/\s\s+/g, ' ');
      // ensure there is a shortname, remember for enterprises other than schools this may be be needed
      dataToSave.organisation.shortname = dataToSave.organisation.shortname || dataToSave.organisation.name; // 20231013 ensure value for shortname as used in sign-in sheet

      console.log("[" + dataToSave.organisation.shortname + "]")
      // trim the shortname
      dataToSave.organisation.shortname = dataToSave.organisation.shortname.trim()           //  .replace(/^\s+|\s+$/g, '');
      dataToSave.organisation.location = dataToSave.organisation.location.trim()
console.log('dataToSave.organisation.location = ' + dataToSave.organisation.location)


      // 20250910 similar to the access side
      // do not have location in shortname if as location is available
      // discovered Midleton College Midleton was replacing both and leaving college, now only replace if at the end
      //  dataToSave.organisation.shortname = dataToSave.organisation.shortname.replace(dataToSave.organisation.location, "")
      // appending a $ as a token for later use, replace case INSENSITIVE
      // remove Location from the end of shortname if it is there
      dataToSave.organisation.shortname = dataToSave.organisation.shortname.replace(new RegExp(dataToSave.organisation.location + "$", "i"), "")
      dataToSave.organisation.shortname = dataToSave.organisation.shortname.replace(/, $/, "") // trailing , and space
       // just in case, multiple spaces after the comma, not using the regex for that
      dataToSave.organisation.shortname = dataToSave.organisation.shortname.trim()  

      console.log("shortname [" + dataToSave.organisation.shortname + "]")
      console.log("location [" + dataToSave.organisation.location + "]")

    }

    // 20231117 splices on update for surplus attendees even after a later change
    dataToSave.attendees = dataToSave.attendees.splice(0, max); // trim out unwanted attendees

    // 2016 workshop attendees, the choices array may contain null(s) if the user does not
    // fill in each slot/workshop, so remove the null values

    // const attendees3 = map(dataToSave.attendees, (attendee, index) => {// remove nulls

    // AI optimised on 20260506
    const EMAIL_FIELDS = new Set(["attendeeemail", "emailaddress", "email"]); // ✅ faster lookup than indexOf

    const attendees3 = dataToSave.attendees.map((attendee: any) => { // remove nulls

      //   console.log("check this code works as expected after crud save on workshops", attendee.choices);

      if (dataToSave.model_type === "Workshop") { //20180828

        // filter(o => o || false) → redundant
        // Boolean is cleaner + faster
        attendee.choices = (attendee.choices || []).filter(Boolean);
      }

      // 20241127 ensure trimmed and a string
      // repeated (attendee.lastname || '') → cache once
      let lastname = (attendee.lastname ?? '').trim();
      let firstname = (attendee.firstname ?? '').trim();

      // now ensure there is a name/text present
      if (!lastname) lastname = 'Another';
      if (!firstname) firstname = 'A';

      attendee.lastname = lastname;
      attendee.firstname = firstname;

      attendee.nameSort = this.ecAttendeesService.normaliseForSort(lastname + firstname);

      // 20211123 convert extras array → object
      attendee.extras = this.convertQuestionsArrayToObject(attendee); // 20250311

      // 20250614 detect email field

      const extras = attendee.extras;

      // Object.keys().forEach → creates array + no early exit
      // for...in loop allows break
      for (const key in extras) {

        // indexOf(...) !== -1 → slower
        // Set.has() → O(1)
        if (!EMAIL_FIELDS.has(key.toLowerCase())) continue;

        const value = extras[key];

        // unnecessary variable
        if (this.emailPattern.test(value)) {
          attendee.emailDetected = 1;
          break; // stop early once found
        }
      }

      return attendee;
    }); // attendees3

    dataToSave.attendees = attendees3; // null choices removed

    // this is an array due to reactive controls but saved as object
    // console.log('check that this works')
    // dataToSave.adhoc_fields = this.convertQuestionsArrayToObject(dataToSave.adhoc_fields);

    // normalise the note, remove spaces etc
    dataToSave.admin = dataToSave.admin || {};
    dataToSave.admin.notes = dataToSave.admin.notes || '';
    dataToSave.admin.notes = dataToSave.admin.notes.replace(/\s/g, '');

    //  if (this.ec['sendQRcode'] ) { 
    // 20250325
    // there is always a paymentDetails on t10
    dataToSave.paymentDetails.hasAttendees = this.ec.hasAttendees // cms1 boolean flag
    dataToSave.paymentDetails.sendQRcode = this.ec.sendQRcode
    //  }

    try {
      // 		$scope.formData.contact.email2;
      //   if (!$scope.eventSelected.contact.meta.enabled === true) {
      //       dataToSave.contact = {}; // ensure no separate contact data save as it is in the organisation
      //   }
      if (this.ec.contact.meta.enabled === false) {
        dataToSave.contact = {}; // ensure no separate contact data save as it is in the organisation
      }
    } catch (e: any) { }

    delete dataToSave.email2; // remove these fields
    delete dataToSave.confirmation;
    if (google['reCAPTCHAid'] > -1) {
      // 	alert("what happens if reCAPTCHAid timed out before processed????");
      dataToSave.g_recaptcha_response = google['recaptchaResponse'];
      dataToSave.issuesEmail = this.ec.issuesEmail; // inject this to embed in the reply email
    }

    // 20240412
    dataToSave.confirmation_email = this.ec.confirmation_email; // send yes or no, set in cms1

    // 20181217 same data hash assuming lastname of attendee has not changed used to search in stripe for success after failure same data
    // let temphash = (+new Date()).toString(36);
    // dataToSave.attemptHash = temphash + hashString(temphash); //
    // this.t3_meta.saveAttempted = true; done earlier NOW later in success or error
    this.t3_meta.dataSavedSuccessfully = 'WIP';
    return dataToSave;
  }


  convertQuestionsArrayToObject(inputArray: any) {
    // AI optimised on 20260506
    // need for H, F, D which are arrays of values from reactive getRawValue();

    const extrasArray = inputArray?.extras;

    // no guard before → could throw
    if (!extrasArray?.length) return {};

    const dictionary: any = {};

    for (const extraQ of extrasArray) {

      // Object.keys() allocates array
      // let Okeys = Object.keys(extraQ);

      // faster: iterate keys directly
      for (const key in extraQ) {
        dictionary[key] = extraQ[key];
        break; // ✅ only take first key (same behaviour as original)
      }
    }

    return dictionary;
  }


  zzconvertQuestionsArrayToObject(inputArray: any) {
    // need for H, F, D which are arrays of values from reactive getRawValue();
    // let extrasArray = inputArray.extras;
    // let dictionary: any = {};
    const extrasArray = inputArray?.extras;
    const dictionary: any = {};

    if (!extrasArray?.length) return {};

    extrasArray.map((extraQ: any) => {
      // console.log(extraQ);
      let Okeys = Object.keys(extraQ); // the keys 
      dictionary[Okeys[0]] = extraQ[Okeys[0]];
    }
    )
    return dictionary;
  }

  submit(formData: any) {
    // 20240827 catch any error after this point
    // lower functions should cause the ui to reflect an error page
    try {
      this.submit2(formData)
    }
    catch (e: any) {
      console.log(e.message)
    }
  }

  submit2(formData: any) {
    // payment and recaptcha both arrive here
    // 2019+ can be after deducting the payment submit button handling
    // so a payment transaction against a card may have occurred for paid events
    // meaning a t10+ tables error can still occur and we have an orphaned transaction
    // of a payment with no event details, try catch this and warn
    console.log('submit2')
    this.t3_meta.submitCalled = true

    let noTransactionError2024 = true
    console.log(formData);

    // 20240823 august 24 Diacritics bug caused db saving to fail after payment has occurred, need to
    // catch and warn
    let dataToSave;

    try {
      dataToSave = this.preSaveProcessing(formData);
      // throw new Error('Force an error');
    }
    catch (e: any) {
      noTransactionError2024 = false     // i.e. there is a local error
      //   this.overlayService.show(false);
      // formData may have payment related attributes att(trached but 
      // has not been 100% preprocessed as we are in the error handler
      this.setOutcomeFromServer(formData)
      this.reportAttendeeSaveError({ error: formData });
      console.log(e.message)
      console.log(e)


      // we may have caught a client side error and 
      // on the stripe path we are inside rxjs methods from subnmit/handlepayment, these need to be resolved
      // https://stackoverflow.com/questions/56743528/rxjs-error-handling-on-catcherror-source-stops-emitting
      // the overlay was not disappering on an error due to this
      console.log('no call to external servers made, client side browser error')
      throw new Error('Force rxjs error up stream to close gracefully')
      //  return throwError("invalid ID");
    }

    // this code is only reached if there is no server side error  
    if (noTransactionError2024) { // send to the server
      this.subs.push(          // is this wrap round push needed due to take 1?

        this.publicAPIService.saveSubmission(dataToSave)
          .pipe(take(1))
          .subscribe({
            next: obj => {
              this.setOutcomeFromServer(obj)
              this.reportAttendeeSaveSuccess(obj);
            },
            error: (err: any) => { // err.error should be the returned dataToSave
              if (err.status !== 503) {
                console.log(' this.clearReCAPTCHA()'); // onlyresets if used
              }

              if (err.error) {
                //   console.log('server error message = '+ err.error.serverError)
                this.setOutcomeFromServer(err.error)
                this.reportAttendeeSaveError(err.error); // 20240824 error contains server dataSaved0 partial
              }
              else {
                console.log('More Server Error')
              }
            },
            complete: () => {
              //   this.overlayService.show(false)
              console.log('complete@this.publicAPIService.saveSubmission');
            }
          }
          )
      )
    }
    else {
      console.log('no call to external servers made. client side browser error')
    }
    /* 
    else {
 
      this.reportAttendeeSaveError({  error: 
                                      message: 'Transaction Error Detected - Details not Saved, please make direct contact'});
      setTimeout(() => {
         // delay to allow ui give error feedback
        alert("Transaction Error Detected - Details not Saved, please make direct contact")
      }, 5);
 
   
    }
    */
  } // submitEventForm



  setOutcomeFromServer(obj: any) {
    // obj = DataSaved which 99.99% of the time is saved, but errors occur
    // 20240825 payment may have occurred on sucess or failure paths from the server
    // as stripe charge may have occured, with a later server/database update failing

    console.log('setOutcomeFromServer')

    // console.log(obj);
    this.formData.transactionDate = new Date()
    this.formData.cEmail = obj.cEmail;
    this.formData.paymentSucceeded = obj.paymentSucceeded;
    //console.log('obj.paymentDetails')
    //console.log(obj.paymentDetails)
    this.formData.paymentDetails = obj.paymentDetails;

    if (obj.paymentDetails && obj.paymentDetails.idCharge) {
      this.formData.paymentDetails.idCharge = obj.paymentDetails.idCharge;
    }

    if (obj.steps) {
      this.formData.steps = obj.steps // 20240824
      // we may be here on an preprocessing error path, so server data not set
      // stripe may have made the deduction, but we data in these tables to know about the transaction
      if (obj.steps.t10_status === 'ok' && obj.steps.t12_status === 'ok' && obj.steps.t12_status === 'ok') {
        this.t3_meta.dataSavedSuccessfully = true; // at least some data, but may not involve payment
      }

      // for screenshots
      if (obj.cEmail.indexOf('rlacey') > -1) {
        this.formData.cEmail = 'somebody@example.com'
      }
    }
    else {
      this.formData.steps = { error: 'Yes', message: 'Not saved to server' }
    }


    // 20260501 

    setTimeout(() => {
      document.querySelector('#t3GenericTop')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      //  window.dispatchEvent(new Event('resize'));
    }, 20)

  }

  reportAttendeeSaveSuccess(obj: any) { // separate from stripe transaction
    console.log('reportAttendeeSaveSuccess');
    window.scroll(0, 0);
    //  console.log(JSON.stringify(obj));
    this.formData.trackingId = obj.trackingId || null;
    this.formData.parentId = obj.parentId;
    this.t3_meta.dataSavedSuccessfully = true;
    this.t3_meta.saveAttempted = true  // incase not set, needed for ui feedback

    obj.receiptID = obj.trackingId || obj.id;
    this.formData.receiptID = obj.receiptID;
    this.formData.receiptTime = new Date();
    this.t3FormFG.markAsPristine(); // nb
    this.t3FormFG = null;

    //   this.overlayService.show(false);

  }

  reportAttendeeSaveError(formDataReturned: any) {
    // 202408
    // it appears a local error stops over overlayService.show(false)
    // AND notificationService.error which deepens the plot, having spent hours over days
    // concentrating on overlayService

    console.log('reportAttendeeSaveError');

    const emessage = "Processing error discovered, try again.<br>Please contact us, especially if you have just made a payment and received a receipt."

    this.notificationService.error("Error<br>" + emessage, { timeOut: 30000 })
    //  console.log(formDataReturned)
    this.t3_meta.saveAttempted = true  // incase not set, needed for ui feedback
    this.t3_meta.dataSavedSuccessfully = false;
    this.t3FormFG.markAsPristine(); // 20230519 to prevent candeactive popup after error from server

    //   this.overlayService.show(false);  // this fails on client side error
  }

  initaliseT3Meta(initial = {}) {

    console.log('signalise this and refactor to service"')
    //  meta data for t3 logic UI button states and badges - used to set defaults for clear form and when eventId available
    // alert('initaliseT3Meta');
    // console.log('initaliseT3Meta');
    // spread operator used here

    return {
      ...{
        //    eventIdCopy: '', // 20260501
        // not needed hash: '', // 20260501 to store the url window href
        eventIdSparseQuota: {},
        attendeeChoicesCount: 0,
        attendeeChoices: [], // seminars  .i.e type 1
        workshopsMeta: {},   // workshops .i.e type 2
        model_type: "", // 20251205 for quota restrictions recalibration

        displayElectronicPaymentAdhoc: false,
        organisationMeta: {}, // set in t3-generic
        ecShadowByKey: { h: {}, d: {}, f: {} }, // used in reactive presentation, some arrays are converted to objects to allow efficient retrieval of data when mapping to reactive controls
        // used in loop through field names to display to the public
        ec_hdf_visibleArray: { h: [], d: [], f: [] }, // which fields by staticName visible to the public from these sets

        extrasByKeyValue: {}, // 20240206 promoted to here due to need to see all fields ASSUMES SINGLE DETAIL ONLY
        adhoc: { h: [], f: [], d: [] }, // holds decomposed subsets MAY NOT BE NEED
        displayEBTSection: false,
        allowMultipleAttendees: true, // allows the + Attendee button to appear
        liveSystem: this.tenantService.cId(),
        adminCRUD: { adminMode: false }, // t3_meta.adminCRUD  search for these before refactoring
        isPublic: false, // set by parent
        disableSubmitInPreview: false, // used to prevent submit buttons on draft/cms-preview sending to the server
        tabDisabledStates: { index: 0, step1: false, step2: true },
        paymentOutcome3vpi: {},
        eventFormValid: false,
        maxAttendees: 10,
        t10_removedCount: 0, // only set from admin->edit
        saveAttempted: false,
        checkoutOptions: { 'states': [false, false] },	// [0] = card option, [1] = EBT/Delayed/Recaptcha, true means available
        filterOfferings: false, // the public must always have filtered if quota reached etc.
        showOfferingsColumns: false, // seminars only
        isPromotion: false, isEBT: false, promotionCode: '', ebtCode: '', showChoices: false,
        isChoice: null,
        hideSelection: false, // 20230503 04 related to hiding the selection of events on public form

        panelStates: {
          gdprState: false,  // expanded state of these panels initially
          attendees: [true, true, true, true, true, true, true, true, true, true, true, true]
        }, // prevent html expression change errors?
        hasOfferings: false,
        userChoicesCount: -1, // 20250426 as 0 can be a valid state later for an event
        paymentIntent: {}, // 20190323
        paymentIntentRunning: false,
        paymentIntentCreated: false,
        userSubmittedData: false,
        gdprStatus: true,
        isSavingForm: false,
        isDataEntryMode: true,
        requestLunch: false,
        eventOffset: -1,
        organisation: {},
        leaveWarning: 'You will lose all user inputs on both steps!', // used n times
        showTestCards: true, // unless live system with !liveSystem
        countAutoFill: 0, // assume search button for the organisation has to be used first

        attendeeDetailsDefaults: {
          _meta_order: 0,
          lastname: '',
          firstname: '',
          position: '',
          //   lunch: '', // false
        }, ...initial
      }
    };
  }

  // think about this as it is cascading rxjs same formData  // filterOfferingsLiveSystem = true,
  setCurrentEventStatesReactive(ec: any, t3_options: any = {}, fData: any = null) {
    // PUBLIC and ADMIN/ crud 

    // the preview needs this also, which means the cms preview inputs + needs to cascade back to here

    // console.log('setCurrentEventStatesReactive build everything and rxjs cascade') // at the end
    // generates:
    // ecFormFG  + t3FormFG + refreshChild2, t3_meta and advertises/returns the RESULT as a triple object via RXSJ
    // which all play a part in rendering and tracking the public/Preview of the event form

    // if we are here, there is an eventId
    // this is to prepare for display/preview for PUBLIC and ADMIN
    // is not relevant to providing values to CMS->Design
    // configure/cache ui state in t3_meta, and formData for user responses/input
    // console.log('setCurrentEvent');

    //   this.overlayService.show(true); // setup of the form, so disappears for data entry 

    this.ec = ec;


    // tidy syntax to ensure no html issues, t3_meta holds data to aid the experience and UI

    this.t3_meta = this.initaliseT3Meta(t3_options); // initialise the formMeta with values for the current event

    this.t3_meta.model_type = this.ec.model_type // 20251205 for quota restrictions recalibration

    //public mode needs to be set FOR AUTOFILL requirement to work
    this.t3_meta.organisationMeta = this.setOrganisationMetaForChild(this.ec, { orgsAvailable: false, publicMode: true });

    this.t3_meta.hasAttendees = this.ec.hasAttendees
    // console.log('this.t3_meta.hasAttendees ' + this.t3_meta.hasAttendees)

    // set the step 2 checkout options available to the user
    // involves recaptcha
    if (!t3_options.adminCRUD.adminMode) {
      // step 2 is only relevant to public side ( Events/Draft/CMS->Preview) i.e. not adminMode CRUD
      // could be a PREVIEW
      //  could the form be in a bad state and prevent the user submitting if cms from payment to ebt and vice versa
      if (this.t3_meta.isEBT || this.ec.payment_meta.paymentBeforeSubmit === false || this.ec.payment_meta.displayElectronicPaymentAdhoc) {
        //console.log('AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA')
        this.t3_meta.displayElectronicPaymentAdhoc = ec.payment_meta.displayElectronicPaymentAdhoc;  // DOES THE USER NEED TO RESPOND YES TO EBT PROMPT  
        // RECAPTCHA IS NEEEDED
        this.t3_meta.checkoutOptions.states[1] = true;  // backdoor for non card holders allow through no payment yet
        this.t3_meta.recaptchRequired = true;

        this.load_recaptcha() // 20250503 +04

        this.recaptchRequired_Source$.next(true); // triggers the component one-time setup for recaptcha
      }
      // involves card payment
      if (this.ec.payment_meta.displayPaymentInputs || this.ec.payment_meta.paymentBeforeSubmit === true) {
        this.t3_meta.checkoutOptions.states[0] = true; // cannot minimise as must be a payment option
      }
    } else {
      // admin mode 
    }

    //  this.t3_meta.filterOfferings = options.filterOfferings; // true for public viewing
    this.t3_meta.hasOfferings = this.hasOfferingsAvailable(this.t3_meta.filterOfferings); // true for public viewing
    this.t3_meta.organisationType = ec.organisation.meta.ui_text_to_display;
    this.t3_meta.sectorUINoText = ec.organisation.meta.sectorNo_text;
    // this value should not be greater than the value in cloud/main.js
    this.t3_meta.maxAttendees = this.ec.attendees_meta.maxNo || 10; // later from 	ec subject to 10
    this.t3_meta.contactValid = false;
    this.t3_meta.organisationValid = false;
    this.t3_meta.attendeesValid = false;
    this.t3_meta.attendeesPrompt = ec.attendees_meta.attendeesPrompt || 'Attendee(s)';
    this.t3_meta.request_lunch = this.ec.attendees_meta.request_lunch || false;
    // positions DEPRECATED??? as moved to adhoc????
    this.t3_meta.request_position = this.ec.attendees_meta.request_position || false;
    this.t3_meta.attendeePositions = this.ecAttendeesService.setPositions(ec.attendees_meta.positions);
    this.t3_meta.attendeePositionsCount = this.t3_meta.attendeePositions.length;
    this.t3_meta.showOfferingsColumns = this.showOfferingsColumns();
    this.t3_meta.showFooter = this.ec.footer.meta.visible;
    this.t3_meta.filterOfferings = t3_options.filterOfferings;
    this.t3_meta.nonce = Date.now();
    this.t3_meta.allowMultipleAttendees = ec.attendees_meta.maxNo > 1 ? true : false;

    //  the following looks very similar to admin side setOfferingsCountForUIFeedback in parts SEARCH cvbnmzx
    //  console.log('aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa')
    //  some event choice type specific data 

    this.setTypeRelatedMeta(this.ec);

    // has to go here after t3FormFG setup
    switch (this.ec.payment_meta.paymentModel) { // decide if the step2 EBT section should be displayed (it may be allowed with a credit card)
      case 'special':   // 3 of these allow for the EBT section
      case 'both':
      case 'ebtonly':
      case 'calculated':
        this.t3_meta.displayEBTSection = true && this.ec.payment_meta.displayElectronicPaymentMessage;
        // if this is set here it prevents leaving step1 as the t3FormFG will not be valid
        // this.t3FormFG.get('paymentDetails').get('electronicPaymentStatus').setValidators([Validators.required, Validators.pattern('^true$')]);
        break
    };

    // in public view only show choices that are not hidden
    // hidden <> visible(selectable)
    // WE NEVER WANT GLOBAL STATE SO THIS OVERWRITE COULD CAUSE CMS SAVE ISSUES
    // this is filtering the original set, so never save

    if (ec.model_type) { // alpha
      this.t3_meta.showChoices = this.showOfferingsColumns();
      // alpha
    } else {
      this.t3_meta.showChoices = false;
    }

    //  this.prepare_Adhoc_t3_meta_shadow_and_filter(ec, false);
    this.prepare_Adhoc_t3_meta_shadow_and_filter(ec, this.t3_meta.adminCRUD.adminMode); // 20240130 

    // clear out any subscribers from previous use as SPA, may be a refresh to the same eventId, but reset to clean state
    this.subsEvent.forEach(sub => sub.unsubscribe());
    this.subsEvent = [];
    //  console.log('1111111111')
    this.ecFormFG = this.set_ecForm_FG_partial(this.ec);        // reactive form controls
    this.t3FormFG = this.prepareFormData_and_t3FormFG(fData, this.ec);   // generates t3FormFG i.e. public data entry controls

    this.allow_adhoc_valueChangesCascade();
    this.totalCost(null);
    // let any one  via rxjs that is interested access to the new reactive controls etc
    //   this.overlayService.show(false); // leave here as called from multiple sources, so remains tidy here


    this.informWatchersToRefreshEvent({
      ec: this.ec,
      t3_meta: this.t3_meta,
      t3_formData: this.formData,
      ecFormFG: this.ecFormFG,
      t3FormFG: this.t3FormFG,
      refreshChild2: this.refreshChild2
    }
    );
  }

  getEventsQuotaSparse(eventId: string, formMeta: any) {
    // 20251203 for checking inline to restrict choices in ui when nearing quota boundary

    formMeta.t3_meta.eventIdSparseQuota = {}

    let options: any = {}
    options['eventId'] = eventId
    this.publicAPIService.getEventsQuotaSparse(options)
      .pipe()
      .subscribe(
        {
          next: (R) => {

            // R is an array, we need a dictionary of choiceCodes
            formMeta.t3_meta.eventIdSparseQuota = this.objectsToDictByProperty(R, 'choiceOrder')
            //   console.log(R)
            //    console.log(this.formMeta.t3_meta.eventIdSparseQuota)
          }
        }
      )
  }

  objectsToDictByProperty(objects: any, property: any) {
    /*
    [
      {
        eventId: 519,
        choiceOrder: '1.01',
        choice: 'Thursday -~- 1. Managing Parental Complaints ',
        maxAvailable: -1
      },
      {
        eventId: 519,
        choiceOrder: '1.02',
        choice: '519_1.02',
        maxAvailable: -1
      },
       
      {
        eventId: 519,
        choiceOrder: '2.01',
        choice: '519_2.01',
        maxAvailable: -1
      },
      {
        eventId: 519,
        choiceOrder: '2.02',
        choice: 'Friday -~- 2. Middle Leadership in Schools: Culture, Challenges and Conversations ',
        maxAvailable: -1
      } 
    ]
    
    */

    // x is like the above array, convert to object dictionary for ui use

    let acc: any = { restrictions: false } // global value i.e. some choice(s) have a restriction

    /*
    objects.map((x: any) => {   // 20260315 bug founded see separate notes

      // remember the enabled flag plays a part in the ui filter also

      acc[x['choiceOrder']] = x
      x['usedHere'] = 0

      if (x.maxAvailable > -1) {

        x['unavailable'] = false
        acc['restrictions'] = true
   
      }

    })
    */

    for (const x of objects ?? []) {   // 20260315 bug founded see separate notes

      // remember the enabled flag plays a part in the ui filter also

      //  x['choiceOrder'] → unnecessary bracket notation
      acc[x.choiceOrder] = x;

      //  x['usedHere'] → bracket notation not needed
      x.usedHere = 0;

      if (x.maxAvailable > -1) {
        //  bracket notation → dot notation
        x.unavailable = false;
        acc.restrictions = true;
      }
    }

    return acc
  }

  load_recaptcha() {
    // caching for step 2 as needed
    // 20250503 + in event-recaptcha.component, tried again and setup etc
    // this is the load, subscribe in the component

    // take(1) means no need to unsubscribe
    // 20250804
    // https://cloud.google.com/recaptcha/docs/using-features?_gl=1*160du4i*_ga*MzgzNTA0NjIzLjE3NDYyNzcyMzA.*_ga_WH2QY8WWF5*czE3NTQzMzU2NzQkbzQkZzEkdDE3NTQzNDEwNDAkajI2JGwwJGgw

    this.lls.lazyLoad('js', 'recaptcha', 'https://www.google.com/recaptcha/api.js?render=explicit')
      //  this.lls.lazyLoad('js', 'recaptcha', 'https://www.recaptcha.net/recaptcha/enterprise.js?render=explicit')
      .pipe(
        //      retry(3),
        take(1),
      )
      .subscribe(
        {
          next: (responseList: any) => {
            // preparing script in advance for the event-recaptcha.component
          }
          ,
          error: (error: any) => {
            console.log(error)
          }
        }

      )
  }

  prepare_t3MockFG(ec: any) {
    // ec needs to be set for the paths to set t3FormFG which will be used as t3MockFG in the CMS
    // console.log('prepare_t3MockFG');
    //minimal t3 related input footprint to allow CMS cms-adhoc inline preview etc to work
    this.ec = ec;
    this.t3_meta = { panelStates: { attendees: [] }, adhoc: {}, ecShadowByKey: { h: {}, f: {}, d: {} } };
    this.t3_meta.filterOfferings = true;
    this.setTypeRelatedMeta(this.ec);
    this.prepare_Adhoc_t3_meta_shadow_and_filter(ec, true);
    let fg = this.prepareFormData_and_t3FormFG(null, this.ec); // this will be the mockFG

    return { t3MockFG: fg, t3_meta: this.deepCopy(this.t3_meta) }
  }

  setTypeRelatedMeta(ec: any) { // used by live and by mock

    switch (this.ec.model_type) { // template specific log

      case 'Seminar':

        this.t3_meta.choiceLabel = ec.offerings.meta.choiceLabel || 'Choice';
        this.t3_meta.choicePlaceHolder = ec.offerings.meta.choicePlaceHolder || 'Make a choice';
        // 20251203 
        //    this.t3_meta.userChoicesCount = this.ecAttendeesService.setSeminars(this.ec.offerings.data, this.t3_meta.filterOfferings);
        this.ecAttendeesService.setSeminars(this.ec.offerings.data, this.t3_meta.filterOfferings);

        // 20240413 did this move to t3_meta.attendeeChoicesCount as cms10 type 1 overwrites with rxjs and I was cheating attaching to the object
        // 20240413 this.ec.offerings.meta.attendeeChoices = this.ecAttendeesService.getSeminars(); // 20160830 after submission these where empty
        this.t3_meta.attendeeChoices = this.ecAttendeesService.getSeminars();
        this.t3_meta.attendeeChoicesCount = this.t3_meta.attendeeChoices.length // ec.offerings.meta.attendeeChoices.length;
        this.t3_meta.userChoicesCount = this.t3_meta.attendeeChoicesCount // 20251203
        /*
        20251203
        are t3_meta.attendeeChoicesCount and  this.t3_meta.userChoicesCount  the same value
        */
        break;

      case 'Workshop':
        this.t3_meta.userChoicesCount = this.ecAttendeesService.setWorkshops(this.ec.offerings.data, this.t3_meta.filterOfferings); // futher filtering below
        //  console.log('is the next line correct as its them all and not just those visible etc');
        this.t3_meta.workshopsMeta = ec.offerings;  // include data and meta
        this.t3_meta.workshopsMeta.userChoicesCount = this.t3_meta.userChoicesCount; // 20170121
        // as this is readonly overwrite the data with the visible data
        // slots or sessions, not the many workshops withj
        this.t3_meta.workshopsMeta.data = this.ecAttendeesService.getVisibleSessionSlots(); // the combo choices in each session
        this.t3_meta.workshopsMeta.attendeeChoicesShadow = this.ecAttendeesService.getAttendeeChoicesShadow();
        break
    }
  }

  /*
  allow_adhoc_valueChangesCascade() {
    // mechanism to report adhoc/extra field changes on the user side back to the main data structure by valueChanges c.f. (triple)
    // build refreshChild2 dictionary where each unique adhoc/extra field should have an entry
    let id2;
    (this.ecFormFG.get('Adhoc_d_FA') as FormArray).controls.map((f: any, i) => {
      id2 = f.get('id2')?.value;
      this.refreshChild2[id2] = (i + 1) + "_D"; //id2; // the value will change when dirty
    }
    );

    (this.ecFormFG.get('Adhoc_h_FA') as FormArray).controls.map((f: any, i) => {
      id2 = f.get('id2')?.value;
      this.refreshChild2[id2] = (i + 1) + "_H"; //id2; // the value will change when dirty 250415 _H
    }
    );

    (this.ecFormFG.get('Adhoc_f_FA') as FormArray).controls.map((f: any, i) => {
      id2 = f.get('id2')?.value;
      this.refreshChild2[id2] = (i + 1) + "_F"; //id2; // the value will change when dirty
    }
    );
  }

  */

  allow_adhoc_valueChangesCascade() {
    // AI optimised on 20260508
    // mechanism to report adhoc/extra field changes on the user side back to the main data structure by valueChanges c.f. (triple)
    // build refreshChild2 dictionary where each unique adhoc/extra field should have an entry

    // Internal
    const processArray = (formArrayName: string, suffix: string) => {
      const formArray = this.ecFormFG.get(formArrayName) as FormArray;

      // .map() used for side effects → replaced with for...of (faster, no array allocation)
      let i = 0;
      for (const f of formArray?.controls ?? []) {

        const id2 = f.get('id2')?.value;

        // preserve original behaviour: (i + 1) + "_X"
        this.refreshChild2[id2] = (i + 1) + suffix; // id2; // the value will change when dirty

        i++;
      }
    };

    // duplicated logic → consolidated into reusable function
    processArray('Adhoc_d_FA', '_D');
    processArray('Adhoc_h_FA', '_H'); // 250415 _H
    processArray('Adhoc_f_FA', '_F');
  }

  prepare_Adhoc_t3_meta_shadow_and_filter(ec: any, cmsMode = false) {
    // public mode uses enabledOnly, cms-adhoc line needs them all 

    // Header | Footer | Detail adhoc questions
    // t3-generic-public views needs to filter to visible only, cms-adhoc * h,f, d need all fields for editing
    // filter to enabled header questions in t3_meta and create shadows for input
    // used in <event-adhoc-dynamic>   </event-adhoc-dynamic> 
    //console.log('dddddddddddddddddddddddddddddddddddd')    
    this.t3_meta.adhoc.h = ec.single_meta.optional_fields.filter((item: any) => {
      if (item.which === 'h' && (item.visible || cmsMode)) {
        this.t3_meta.ecShadowByKey.h[item.staticName] = item;
        return true;
      }
      return false;
    });

    // filter to enabled footer questions
    this.t3_meta.adhoc.f = ec.single_meta.optional_fields.filter((item: any) => {
      if (item.which === 'f' && (item.visible || cmsMode)) {
        this.t3_meta.ecShadowByKey.f[item.staticName] = item;
        return true;
      }
      return false;
    });



    /*
    need to check this logic for the minBook 
    visible means not Shown but may need it this.prepare_Adhoc_t3_meta_shadow_and_filter,
    
    What about just setting the form to dirty and not using the YES field
    */
    // filter to enabled detailed questions per attendee
    this.t3_meta.adhoc.d = ec.attendees_meta.optional_fields.filter((item: any) => {
      if (item.which === 'd' && (item.visible || cmsMode)) {
        //console.log(item.staticName  +  "   t3_meta.ecShadowByKey.d")
        //   console.log(item)
        this.t3_meta.ecShadowByKey.d[item.staticName] = item;
        return true;
      }
      return false;
    });

  }

  informWatchersToRefreshEvent(newStateTuple: any) {
    // various forms such a public events/t3, draft and admin preview need to render the public version 
    // input form /or clear the form
    // console.log('5555555555')
    this.ecCurrent_Source$.next(newStateTuple); // will trigger public t3 refresh also
  }

  prepareFormData_and_t3FormFG(fData: any = null, ec: any) {
    /*
    20260301 
    added ec as a parameter as we must enusre the current organisation template's 
    fields are prepared as form controls

    */
    // passing in ec allows to be used from cms for mock t3FormFG
    //console.log('prepareFormData_and_t3FormFG  lllllllllllllllllllllll')
    // this.formData will be used to generate/populate dynamically this.t3FormFG i.e controls to render the ui

    if (!fData) { //sets  this.formData
      this.formData = this.initialise_formData(); // sets this.formData
    }
    else {
      // this is an admin edit mode (later prepoluated???)
      this.formData = fData;
    }

    this.formData.model_type = this.ec.model_type;
    this.formData.type = this.ec.template_meta.type;
    this.formData.cId = this.ec.cId + '';
    this.formData.eventId = this.ec.eventId + '';

    // Done in directive anyway 20170509 asynch cache the organisations for search
    // let orgOptions = {cId: ec.cId	 , type:'all', fCache : true };
    // dbTasks_public.getOrganisations(orgOptions); // no processing, it is just to cache

    this.formData.eventName = this.ec.name;
    this.formData.paymentDetails = this.formData.paymentDetails || {};
    this.formData.paymentDetails.description = this.ec.name.substring(0, 64);
    this.formData.paymentDetails.agent = this.ec.payment_meta.agent;
    this.formData.paymentDetails.calculationModel = this.ec.payment_meta.calculationModel; // 
    this.formData.paymentDetails.eventId = this.ec.eventId;

    // this feature is currently not used and is legacy CMS section, which should be now part of the organisation configuration
    this.formData.contact = {
      "lastname": "",
      "firstname": "",
      "email": "",
      "email2": "",
      "phone": ""
    };

    /* 20260301
        the organisation data saved for an entry may have missing fields due to a cms05 CRUD change
        for example email and email2 are now required, but may not be in the data
        so need to ensure all fiekd fg controls are generated if needed
    
        so basically need to ensure all required fields are on data.organisation
        do a merge for any missing fields
    */
    //console.log('2222222222222222222222222222222222222222222222222222222')
    this.t3_meta.organisationMeta = this.t3_meta.organisationMeta || {}
    this.t3_meta.organisationMeta.other_fields = this.t3_organsition_fields_expected(this.ec.organisation)
    // console.log(this.formData.organisation)

    // 20260617
    if (!this.t3_meta.organisationMeta.organisationIdRequired) {
      delete this.formData.organisation.id
    }
    // given we have the current other fields, ensure they are present in the formData.organisation
    // ensure the correct fields will be present to build controls for the organisation section

    //   console.log(this.t3_meta.organisationMeta.other_fields)


    for (const element of this.t3_meta.organisationMeta.other_fields) {

      if (!this.formData.organisation[element.text]) {
        this.formData.organisation[element.text] = '' // merge in the field
      }

    }


    // build the reactive form and controls to collect public data or represent for ADMIN CRUD or some previews
    this.t3FormFG = this.set_t3_Form_FG(this.formData, this.ec);
    return this.t3FormFG;
  }

  addAttendee2() { // reactive
    const att = this.newAttendeeObj();
    let fg = this.set_t3_attendee_FG(att, this.ec.attendees_meta.optional_fields, this.ec.model_type, this.ec.offerings, 0);
    fg.markAllAsTouched();
    this.t3Attendee_FA.push(fg);
    this.totalCost(null);
  }

  addAttendee() { // before reactive when setting default formData
    // console.log('still used may need to refactor out')
    // this.faAttendees.push(this.newAttendee());
    const a = this.newAttendeeObj();
    this.formData.attendees.push(a);
    this.t3_meta.panelStates.attendees.push(true); // ensure there is a panel open for this attendee
  }

  removeAttendee2(attendeeFG: any, dIndex: any, reasonCode: any, newMode: any) {
    // let pId = this.t3FormFG.get('parentId').value || -1;
    let pId = attendeeFG.get('parentId').value || -1;
    if (pId > -1) {// existing, so it is an edit
      let ln = attendeeFG.get('lastname').value;
      let fn = attendeeFG.get('firstname').value;
      // only type 1 has a choice
      //  let choice = (attendeeFG.get('choice') || "Workshops").value;
      const dialogConfig = this.dialogService.initaliseMatDialogConfig();
      dialogConfig.data.title = '<span id="dialog_label" class="orangeWarning">Remove Attendee</span>';
      const m = `<div class="d-flex flex-column"><span class="mt-2">${this.warn_business_conseqeunces}</span>\
          <span class="mt-2">${ln}, ${fn} </span>\  
          <span class="mt-2">Remember to [Save Updates] to confirm final changes</span>\
          <span class="mt-2">Are you Sure?</span></div>`;

      dialogConfig.data.message = '<div class="ellipsis">' + m + '</div>';

      alert('2027 fix this removeAttendee2')
      /*
      const dialogRef = this.dialogService.confirm(dialogConfig);
      dialogRef.afterClosed()
        .subscribe({
          next: (value: any) => {
            console.log(`Dialog sent: ${value}`);
            if (value === true) { // do the remove after admin->edit
              this.t3_meta.t10_removedCount++;
              // the attendee has only been marked as removed/deleted but is still available for recall
              this.t3Attendee_FA.controls[dIndex].get('deleted')?.setValue(reasonCode); // was 1, 0 is not deleted
              this.t3_meta.panelStates.attendees[dIndex] = false;
              this.t3Attendee_FA.markAsDirty();
            }
          }
        }
        );
        */
    }
    else {
      // new submission that has not been saved yet so can delete attendees
      // not worrying about subscriptions and refreshchild2 as the scale off issues will not happen (hopefully)
      // these watchers will die naturally and are cleared on every eventId rendering 
      this.t3Attendee_FA.removeAt(dIndex);
      this.t3Attendee_FA.markAsDirty();
      this.totalCost(null);
    }
  }

  // attendees are not deleted, they are just moved from the live attending to not attending
  undoremoveAttendee(attendeeFG: any, dIndex: any) {
    const dialogConfig = this.dialogService.initaliseMatDialogConfig();
    dialogConfig.data.title = '<span id="dialog_label" class="amberWarning">Undo Remove Attendee<span';
    let ln = attendeeFG.get('lastname').value;
    let fn = attendeeFG.get('firstname').value;
    const m = `<div class="d-flex flex-column"><span class="mt-2">${this.warn_business_conseqeunces}</span>\
              <span class="mt-2">${ln}, ${fn} </span>\
              <span class="mt-2">Balance Check: If refund issued, debit may be needed</span>\
              <span class="mt-2">Remember to [Save Updates] to confirm final changes</span>\
              <span class="mt-2">Are you Sure?</span></div>`;

    dialogConfig.data.message = '<div class="ellipsis">' + m + '</div>';

    const dialogRef = this.dialogService.confirm(dialogConfig);
       alert('2027 fix this undoremoveAttendee2')
    /*
    dialogRef.afterClosed()
      .subscribe({
        next: (value: any) => {

          if (value === true) { // undo the remove
            attendeeFG.get('deleted').setValue(0);
            this.t3_meta.t10_removedCount--;
            this.t3FormFG.markAsDirty();
            this.totalCost(null); // to update the count etc
          }
        }
      }
      );
      */
  }

  newAttendee2(): Object {
    alert('newAttendee2');
    console.log('event attendee specific business logic required here for S vs W etc');
    return this.newAttendeeObj();

  } // newAttendee

  newAttendee(): FormGroup {
    console.log('event attendee specific business logic required here for S vs W etc');
    alert('deprecated for now2');
    return this.fb.group({
      order: [1, Validators.compose([Validators.required])],
      lastname: [null, Validators.compose([Validators.required])],
      firstname: [null, Validators.compose([Validators.required])]
    });

  } // newAttendee

  getT3Meta() {
    return this.t3_meta;
  }

  setT3TabIndex(index: any) {

    if (index === 1) {
      //  we are going to step 2
      // recaptcha required?
      if (this.t3_meta.recaptchRequired) {
        this.step2_firstVisit_Source$.next(true); // could be used by payments also to replace some of the above
      }
    }

    this.t3TabIndex_Source$.next(index); // tell everyone we have changed the tab
  }

  private tryGetPropertyValue(oIn: any, propertyName1: any /*  used in utility, ... propertyNameN */) { // http://jsfiddle.net/HbggQ/
    let o = oIn;
    // let names = [].slice.call(arguments, 1);
    const names = propertyName1.split('.');
    while (o && names.length) {
      o = o[names.shift()];
    }
    if (names.length === 0) {
      return o;
    }
  }

  resetT3subForms() {
    this.t3Reset_Forms_Source$.next({ nonce: Date.now() })
  }

  private getColumnRangeArray(ec: any, dataSource: any) { // choices in a column in the overview
    //console.log('getColumnRangeArray');
    const offeringsCount = ec.offerings[dataSource].length;
    const totalColumns = this.tryGetPropertyValue(ec, 'offerings.meta.columns') || 1;
    const perColumn = parseInt((offeringsCount / totalColumns) + '', 10);
    const key = offeringsCount + '/' + totalColumns;

    if (this.columnsCache[key]) {
      return this.columnsCache[key];
    }

    // 1) find the number in each column vertically  7/4 = 2,2,2,1 or 6/4 = 2,2,1,1 etc

    const perColumnTotal = [];
    let unallocated = offeringsCount - (totalColumns * perColumn);
    let i;
    for (i = 0; i < totalColumns; i++) {
      if (unallocated > 0) {
        perColumnTotal[i] = perColumn + 1;
        unallocated--;
      } else {
        perColumnTotal[i] = perColumn;
      }
    }

    // console.log(perColumnTotal);
    // 2) turn this into splice start, end values
    const perColumnParameters = [];
    let t = 0;
    let nt;
    for (i = 0; i < totalColumns; i++) {
      nt = t + perColumnTotal[i];
      perColumnParameters.push({ 'start': t, 'end': nt });
      t = nt;
      // 	 console.log(perColumnParameters[i]);
    }
    //  this.t3_meta.columnsCache[key] = perColumnParameters;
    this.columnsCache[key] = perColumnParameters;
    return perColumnParameters;
  }

  public displayDatedExceeded(o: any) {

    const displayTill = o?.displayTill
    if (!displayTill) return false

    const expiry = new Date(displayTill).getTime()
    if (isNaN(expiry)) return false

    return Date.now() > expiry

    /* before 20260510
    
        if (o && o.displayTill) {
          return (new Date().getTime() > new Date(o.displayTill).getTime());
        } else {
          return false; // i.e. placebo
        }
    
        */
  }

  public columnRange(ec: any, colNo: any) { // first column = 0
    // return the subset of the offerings array going to the current column for seminar / workshop presentation
    const dataSource = 'data';
    const perColumnVertical = this.getColumnRangeArray(ec, dataSource);
    if (colNo < perColumnVertical.length) {
      return ec.offerings[dataSource].slice(perColumnVertical[colNo].start, perColumnVertical[colNo].end);
    } else { return []; }
  }

  showOfferingsColumns() {
    if (this.ec.model_type === 'Seminar' && this.ec.offerings.meta.visible) {
      return true;
    } else {
      return false;
    }
  } // showChoices() {


  hasOfferingsAvailable(filterOfferings: any) {
    // AI optimised on 20260506
    // returns only true or false exits on first offering found
    // 2017010 later filterOfferings = false, means show all events for admin input or promotion

    // ❌ removed try/catch → replaced with safe access
    const offeringsData = this.ec?.offerings?.data;
    if (!offeringsData?.length) return false;

    if (this.ec.model_type === 'Seminar') { // one level of visible to check
      // verify there is at least one visible SEMINAR offering

      for (let j = 0; j < offeringsData.length; j++) {

        // ❌ removed (!hasOfferings || ...) → redundant since we return early
        if (offeringsData[j]?.visible) {
          return true; // we have at least one visible offering (early exit)
        }
      }

    } else {
      // must check for a workshop child that is visble

      for (let j = 0; j < offeringsData.length; j++) { // check the workshop[j].choices array for at least one visable item

        // ❌ removed (!hasOfferings || ...) → unnecessary
        if (!offeringsData[j]?.visible) continue;

        const choices = offeringsData[j]?.choices;
        if (!choices?.length) continue;

        for (let c = 0; c < choices.length; c++) {

          // ❌ removed (!hasOfferings || ...) → unnecessary
          if (choices[c]?.visible) {
            return true; // we have at least one visible offering (early exit)
          }
        }
      }
    }

    return false; // no visible offerings found
  } // hasOfferings


  zzzhasOfferingsAvailable(filterOfferings: any) { // returns only true or false exits on first offering found
    // 2017010 later filterOfferings = false, means show all events for admin input or promotion
    let hasOfferings = false;
    let offeringsData, j;

    if (this.ec.model_type === 'Seminar') { // one level of visible to check
      // verify there is at least one visible SEMINAR offering
      try {
        offeringsData = this.ec.offerings['data'];
        const oL = offeringsData.length; // $scope.offerings
        for (j = 0; j < oL; j++) {
          if (!hasOfferings || offeringsData[j].visible) {
            hasOfferings = true; // we have at least one visible offering
            break;
          }
        }
      } catch (e: any) {
        hasOfferings = false;
      }
    } else {
      // must check for a workshop child that is visble
      try {
        offeringsData = this.ec.offerings['data'];
        const oL = offeringsData.length; // $scope.offerings
        for (j = 0; j < oL; j++) { // check the workshop[j].choices array for at least one visable item
          if (!hasOfferings || offeringsData[j].visible) {
            const choices = offeringsData[j].choices;
            const cL = choices.length;

            for (let c = 0; c < cL; c++) {
              if (!hasOfferings || choices[c].visible) {
                hasOfferings = true; // we have at least one visible offering
                break;
              }
            }
          }
        }
      } catch (e: any) {
        hasOfferings = false;
      }
    }
    return hasOfferings;
  } // hasOfferings

  initialise_formData() { // t3_formData   ecFormData also used for mockdata
    // console.log('initialise_formData');
    this.formData = {
      id: -1,
      pId: -1,
      'cId': '',
      'eventId': null,
      'confirmation': false,
      'type': '',
      'attendees': [], // Still needs initialisation
      // sortname is appended during the SAVE
      // + other_fields
      //  'organisation': { name: '', id: '', email: '', email2: '' },  // Still needs initialisation
      'organisation': {},  // Still needs configuration based on organisation.meta
      'contact': {
        'lastname': '',
        'firstname': '',
        'email': '',
        'email2': '',
        'phone': ''
      },
      'adhoc_fields': {}, // header/footer fields  // Still needs initialisation
      'paymentDetails': { electronicPaymentStatus: '' },
      'receiptID': ''
    };
    this.addAttendee(); // one attendee

    // 20230615 initialise the the single h or f fields to the default
    const optional_hf_fields = this.ec.single_meta.optional_fields;
    let i;
    for (i = 0; i < optional_hf_fields.length; i++) {
      if (optional_hf_fields[i].visible) {
        this.formData.adhoc_fields[optional_hf_fields[i].staticName] = this.ecAttendeesService.initialiseToModel(optional_hf_fields[i]);
      }
    }

    const temphash = (+new Date()).toString(36);
    // attempt hash is generated at the formData creation, not the submission time, which could be minutes+
    this.formData.attemptHash = temphash + this.ecAttendeesService.hashString(temphash); // 	20190407
    this.formData.timeStamp = new Date().getTime(); // 20181217 same on reattempt record used for stripe tracking

    return this.formData
  }

  newAttendeeObj() { // json data structure built for one attendee
    //  console.log('newAttendeeObj');
    const optional_fields = this.ec.attendees_meta.optional_fields;

    const newAttendee: any = {
      'order': -1, 'choice': null, 'lastname': '', 'firstname': '',
      'emailDetected': false, // 20231118
      'extras': {}, admin: { note: null }
    };
    // now apply the extras with default values if supplied
    let i;
    for (i = 0; i < optional_fields.length; i++) {
      /*
      if (optional_fields[i].visible) {
        newAttendee.extras[optional_fields[i].staticName] = this.ecAttendeesService.initialiseToModel(optional_fields[i]);
      }
      */
      // hidden fields may supply values to live fields when code is used, so put them all in
      // assuming no side effects of this, original version never assumed code would access the field values
      newAttendee.extras[optional_fields[i].staticName] = this.ecAttendeesService.initialiseToModel(optional_fields[i]);
    }

    if (this.ec.model_type === 'Seminar') {   // 20181130
      /*
      // 20251203 REMOVED as the spaseQuota check needs to be triggered
            if (this.t3_meta.attendeeChoicesCount === 1) { // only one choice so set it as the default
              newAttendee['choice'] = this.t3_meta.attendeeChoices[0].name;
              newAttendee['order'] = this.t3_meta.attendeeChoices[0].order;
            }
      */

    } else if (this.ec.model_type === 'Workshop') {
      // for each session/slot?
      // where the session/workshops selected will be stored 20200831
      // ec.offerings.data
      // {  'order': '', 'pick': '', 'session': '', 'workshop': '' }
      newAttendee['choices'] = Array.from({ length: this.ec.offerings.data.length }, (_, idx) => (''));
    }

    /* not relevant now that position is moved to the extras
    if (this.t3_meta.attendeePositionsCount === 1) { // only one so set it
      newAttendee['position'] = this.t3_meta.attendeePositions[0].name;
    }
    */
    newAttendee.admin = { note: null }

    return newAttendee;
  }

  totalCost(x: any) {
    //console.log('totalCost----------------')
    let xx = this.totalCost2(x)
    // console.log(xx)
    this.costingData.set(xx)
  }

  // AI sugggested improvements to totalCost2() 

  totalCost2(attendeeCount: number | null = null) {

    // AI optimised on 20260506

    const form = this.t3FormFG;
    if (!form?.get('paymentDetails')) {
      return {
        attendeeCount: 1,
        amount: 0,
        amountInCents: 0,
        costFormatted: '0.00'
      };
    }

    const attendeesFA = form.get('attendees') as FormArray;
    const attendees = attendeesFA?.getRawValue() ?? [];
    const count = attendeeCount ?? attendees.length;

    const adhoc = form.get('adhoc_fields') as FormGroup;

    const adhocTotals = {
      h: adhoc?.get('subtotal_H')?.value ?? 0,
      f: adhoc?.get('subtotal_F')?.value ?? 0
    };

    const { result, discountMeta } = this.calculateCost({
      attendees,
      attendeeCount: count,
      paymentMeta: this.ec.payment_meta ?? {},
      discount: this.formData?.paymentDetails?.discount ?? {},
      adhocTotals
    });

    // side effects separated
    this.applyCostToForm(result, discountMeta);
    this.emitCost(result);

    return result;
  }

  calculateCost(params: {
    attendees: any[],
    attendeeCount: number,
    paymentMeta: any,
    discount: any,
    adhocTotals: { h: number; f: number }
  }) {
    // AI optimised on 20260506
    const {
      attendees,
      attendeeCount,
      paymentMeta,
      discount,
      adhocTotals
    } = params;

    const result = {
      attendeeCount,
      amount: 0,
      amountInCents: 0,
      costFormatted: '0.00'
    };

    // FREE
    if (paymentMeta.paymentModel === 'free') return { result: result, discountMeta: null };

    // ADHOC
    result.amount += (adhocTotals.h + adhocTotals.f);

    // SPECIAL MODEL
    if (paymentMeta.calculationModel === "calculatedValuesAdhoc") {
      let yy = this.applyPerAttendeeSpecificCharges(
        attendees,
        attendeeCount,
        result
      );
      //   console.log(yy)
      return { result: yy, discountMeta: null };
    }

    if (attendeeCount === 0) return { result, discountMeta: null };

    // nb multiple return early above

    const fixedAmount = paymentMeta.fixedAmount ?? 0;

    // BASE, 
    if (paymentMeta.discountRules?.length) {
      result.amount =
        this.getAttendeesDiscountCost(paymentMeta.discountRules, attendeeCount) +
        fixedAmount;
    } else {
      const perAttendee = paymentMeta.perAttendeeAmount ?? 0;
      result.amount = attendeeCount * perAttendee + fixedAmount;
    }

    const beforeDiscount = result.amount;

    // DISCOUNT
    if (discount?.percent) {
      result.amount *= (1 - discount.percent);
    } else if (discount?.fixedOffInCents) {
      result.amount -= discount.fixedOffInCents / 100;
    } else if (discount?.fixedAmount) {
      result.amount = discount.fixedAmount;
    }

    result.amount = Math.max(0, result.amount);

    const discountMeta =
      beforeDiscount !== result.amount
        ? {
          preDiscountAmount: beforeDiscount,
          discountAmount: beforeDiscount - result.amount
        }
        : null;

    // VAT
    const vatRate = (paymentMeta.vatrate ?? 0) / 100;
    if (vatRate > 0) {
      result.amount += result.amount * vatRate;
    }

    result.amountInCents = Math.round(result.amount * 100);

    return { result, discountMeta };
  }

  applyCostToForm(result: any, discountMeta: any) {
    // AI optimised on 20260506
    const paymentDetails = this.formData.paymentDetails;

    paymentDetails.amount = result.amount;
    paymentDetails.amountInCents = result.amountInCents;
    paymentDetails.amount_receivedCents = 0;
    paymentDetails.isPaidEvent = this.ec.payment_meta?.paymentRequired;

    if (discountMeta) {
      Object.assign(paymentDetails.discount, discountMeta);
    }

    paymentDetails.metadata = {
      attendees: this.formData.attendees.length,
      expectedAmountInCents: result.amountInCents,
      eventId: this.ec.eventId
    };

    this.t3FormFG.get('paymentDetails')?.patchValue(paymentDetails);
  }

  emitCost(result: any) {
    // AI optimised on 20260506
    result.costFormatted = this.formatMoney(result.amount)
    this.t3Costing_Source$.next({
      ...result,
    });
  }

  zztotalCost2(attendeeCount = null) {

    // 20250422 
    // while fixing a charity combo to step 2 button and not trigger a field change in time to
    // arrive here
    // this code takes some millseconds to run, which means consumers must wait
    // ESPECIALLY, the stripe iframe component generation
    // it was possible to have step1 cost differ from step 2 to stripe

    // calculate the amount to attend, the payment_meta is from .eventConfiguration not the data being collected
    // inserts some data to formData    )
    //  console.log('totalCost()', this.ec.payment_meta); 
    // uses this.t3Costing_Source$ to advertise to clients
    let xx = {
      attendeeCount: 1,
      amount: 0,
      amountInCents: 0,
      costFormatted: '0.00'
    };

    //  if (this.formData === undefined) {
    const form = this.t3FormFG;
    if (!form?.get('paymentDetails')) return xx;    // exit early



    //console.log('totalCost')
    let AttendeesFA: FormArray = this.t3FormFG.get('attendees') as FormArray;

    const attendeesll = attendeeCount || AttendeesFA.controls.length; // this.t3FormFG.get('attendees')['controls'].length  || 0;

    xx.attendeeCount = attendeesll; // used on the UI multiple time

    if (this.ec.payment_meta.paymentModel === 'free') {
      this.t3Costing_Source$.next(xx); // advertise to subscribers above t3_generic
      // this.cart.set(xx) // 20230608 signal
      return xx;
    }

    if (this.t3FormFG) {
      let adhocFG: FormGroup = this.t3FormFG.get('adhoc_fields') as FormGroup;
      //   console.log('test this thoroughly, can it be made more efficent') ?? technical debt
      // need to iterate the fields to find subtotals
      // can all this logic be 

      // ADHOC TOTALS (no try/catch)
      const adhoc = form.get('adhoc_fields') as FormGroup;
      const hTotal = adhoc?.get('subtotal_H')?.value ?? 0;
      const fTotal = adhoc?.get('subtotal_F')?.value ?? 0;


      xx.amount = xx.amount + hTotal + fTotal
    }

    const discountObj = this.formData.paymentDetails.discount || {};
    //  console.log('this.ec.payment_meta ', this.ec.payment_meta);
    this.ec.payment_meta = this.ec.payment_meta || {};
    this.ec.payment_meta.discountRules = this.ec.payment_meta.discountRules || []; // different from discount tokens

    const fixedAmount = this.ec.payment_meta.fixedAmount || 0;

    if (this.ec.payment_meta.calculationModel === "calculatedValuesAdhoc") { // 20200915 LEVY i.e. calculatedValuesAdhoc
      // cms must set specific fields to contribute to the total prefix as subtotal_
      // values to total are embedded as specific adhoc fields
      // xx = this.applyPerAttendeeSpecificCharges(this.formData.attendees, attendeesll, xx); // LEVY
      // this allows the levy type questions per attendee (a typical) but it works if cms 7.a total calculation cost is iii)
      xx = this.applyPerAttendeeSpecificCharges(AttendeesFA.getRawValue(), attendeesll, xx); // LEVY
      // return xx;
    }
    else
      if (attendeesll > 0) { // perAttendee count totalling
        // discount rules take priority over the per attende amount if present
        // moved up
        //  xx.attendeeCount = attendeesll; // used on the UI multiple time
        if (this.ec.payment_meta.discountRules.length > 0) { // we have discount rules
          xx.amount = this.getAttendeesDiscountCost(this.ec.payment_meta.discountRules, attendeesll) + fixedAmount;
          xx.costFormatted = this.formatMoney(xx.amount);
        }
        else {
          const perAttendeeAmount = this.ec.payment_meta.perAttendeeAmount || 0;
          xx.amount = (attendeesll * perAttendeeAmount) + fixedAmount;
        }

        // a sequence of discount rules, apply in order
        const amountBeforeDiscountToken = xx.amount;
        if (discountObj.percent) { // discount token i.e. reduce by a percent if present
          // percentage discount
          xx.amount = (xx.amount * (1 - discountObj.percent));
        } else
          if (discountObj.fixedOffInCents) {
            // fixed amount discount
            xx.amount = (xx.amount - (discountObj.fixedOffInCents / 100));
          } else
            if (discountObj.fixedAmount) {
              // fixed amount overuling other rules
              xx.amount = discountObj.fixedAmount;
            }

        // logic check
        if (xx.amount < 0) {
          xx.amount = 0;  // should never have a negative amount
        }

        if (amountBeforeDiscountToken !== xx.amount) { // some form of discount has been applied
          this.formData.paymentDetails.discount.preDiscountAmount = amountBeforeDiscountToken;
          this.formData.paymentDetails.discount.discountAmount = amountBeforeDiscountToken - xx.amount;
        }

        // add the vat if required
        let vatrate = this.ec.payment_meta.vatrate || 0;
        if (vatrate > 0) {
          vatrate = (vatrate / 100);
          xx.amount = xx.amount + (xx.amount * vatrate);
        }


        xx.costFormatted = this.formatMoney(xx.amount);
        let yy;
        yy = xx.costFormatted.replace('.', ''); // bug fix 20190727
        yy = yy.replace(',', '');
        xx.amountInCents = parseInt(yy, 10); // stored on server assumes TWO DECIMAL PLACES
      } else {
        xx.attendeeCount = 1;
        xx.amount = 0;
        xx.amountInCents = 0;
        xx.costFormatted = '0.00';
      }

    this.formData.paymentDetails.amount = xx.amount; // used on the server // 20180903 is this
    this.formData.paymentDetails.amountInCents = xx.amountInCents;
    this.formData.paymentDetails.amount_receivedCents = 0; // set on the server
    this.formData.paymentDetails.isPaidEvent = this.ec.payment_meta.paymentRequired; // 20180804
    this.formData.paymentDetails.metadata = {};
    this.formData.paymentDetails.metadata.attendees = this.formData.attendees.length; // cropping at server?
    this.formData.paymentDetails.metadata.expectedAmountInCents = xx.amountInCents;
    this.formData.paymentDetails.metadata.eventId = this.ec.eventId;
    // major nb 
    this.t3FormFG.get('paymentDetails').patchValue(this.formData.paymentDetails);

    this.t3Costing_Source$.next(xx); // advertise to subscribers above t3_generic
    // this.cart.set(xx) // 20230608 signals
    return xx;	  // vat?? later if needed
  }

  // 20200915  open heart surgery for targetted input totalling for payment of LEVY

  // 20240214 how to get H/F and their calculations into the overall total


  xxapplyPerAttendeeSpecificCharges(attendees: any[], attendeesCount: number, xx: any) {
    // AI optimised on 20260506
    let total = xx.amount || 0;

    for (let i = 0; i < attendeesCount; i++) {
      const extras = attendees[i]?.extras;
      if (!extras) continue;

      for (const extra of extras) {
        for (const key in extra) {

          if (!key.startsWith('subtotal_')) continue;

          const value = Number(extra[key]) || 0;
          total += value;
        }
      }
    }

    xx.amount = total;
    xx.costFormatted = this.formatMoney(total);
    xx.amountInCents = Math.round(total * 100);

    return xx;
  }

  applyPerAttendeeSpecificCharges(attendees: any, attendeesll: any, xx: any) {
    // for cms7 setttng calculatedValuesAdhoc i.e school levy
    // iterate each attendee and find any subtotal fields to add to the total cost
    // look for specific text fields, so much check all the extras to see if any match criteria

    // console.log('20240214 how to get h/f values into this total???????   subtotalH_   subtotalF_ ')
    // console.log('need ability for eventlevel code to run all update logic, with access to everthing???')

    let amountInCents: any;
    let f;
    let fO;
    let temp;

    for (let i = 0; i < attendeesll; i++) {  // attendee is one D entry it may be a person or for levy an entity
      // console.log(attendees[i].extras);

      for (let j = 0; j < attendees[i].extras.length; j++) { // for extras as an array
        fO = attendees[i].extras[j];
        f = Object.keys(fO)[0];
        // for ( f in attendees[i].extras) { // if extras is an object need to know which fields add to cost
        // is this a subtotal field on this attendee, may be more than one
        // requires onChange trigger in the cms function
        if (f.indexOf('subtotal_') === 0) { // specific field tags at start of the field
          // console.log('adding', f);
          // could be a string or number field so convert to a string first 
          temp = fO[f] || 0;

          temp = Number.parseFloat(temp).toFixed(2); // see ng1 v1 code for this function if issues BoM books vs levy

          // to cents via this chaining toFixed() works on a number returns a string
          temp = temp.replace('.', '');
          temp = temp.replace(',', '');

          amountInCents = temp; // .replace('.', ''); // to cents
          //  amountInCents = attendees[i].extras[f].replace('.',''); // to cents
          if (amountInCents > '') {
            //  amountInCents = amountInCents.replace(',', '');
            xx.amount = xx.amount + (amountInCents / 100);
          }
        }
      }
    }
    xx.costFormatted = this.formatMoney(xx.amount);
    amountInCents = xx.costFormatted.replace('.', ''); // bug fix 20190727
    amountInCents = amountInCents.replace(',', '');
    xx.amountInCents = parseInt(amountInCents); // stored on server assumes TWO DECIMAL PLACES
    return xx;
  }

  private getAttendeesDiscountCost(discountRules: any, attendeeCount: any) {
    const x = attendeeCount || 1;
    let i;
    const ll = discountRules.length;
    let found = false;
    let amount = 0;
    let perAttendee;
    let perGroup;

    for (i = 0; i < ll; i++) {
      if (discountRules[i].min <= x && x <= discountRules[i].max) {
        perAttendee = discountRules[i].perAttendee || 0;
        perGroup = discountRules[i].perGroup || 0;
        amount = perAttendee * x + perGroup;
        found = true;
        break;
      }
    }
    if (!found) {
      perAttendee = discountRules[0].perAttendee || 0;
      perGroup = discountRules[0].perGroup || 0;
      amount = perAttendee * x + perGroup;
    }
    return amount;
  }

  private formatMoney(
    amount: number,
    decPlaces = 2,
    decPointSym = '.',
    commaSym = ','
  ): string {

    // 20260506 replaced previous
    const value = Number(amount ?? 0);

    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decPlaces,
      maximumFractionDigits: decPlaces
    }).format(value);
  }

  setStripeOutcome(v: any) {
    this.stripeOutcome_source$.next(v);
  }

  getStripeOutcome() {
    return this.stripeOutcome$;
  }

  formgroupEvent(): FormGroup {
    return this.fgEvent!;
  }


  getRandomAttendeeName(attendee: any) { // used for test data
    const lastnames = ['Murphy', 'Doyle', 'Smith', 'Jones', 'Casey', 'Kennedy', 'Furlong', 'Behan', 'Sunderland', 'Crowe'];
    const firstnames = ['Jane', 'Patrick', 'Mary', 'Aoife', 'Fiona', 'Kevin', 'John', 'Sean', 'Robert', 'Thomas'];
    attendee.lastname = lastnames[Math.floor(Math.random() * 10)];
    attendee.firstname = firstnames[Math.floor(Math.random() * 10)];
  }

  setOrganisationMetaForChild(ec: any, overrides: any) {
    //  alert(7777)
    // console.log('7777 setOrganisationMetaForChild, NEEDS RECODING?????')
    /*
      THIS IS UI META DATA 
      Used in events by public user, but also from CMS->Design->Organisations preview so organisationMeta used
      to trigger prview change and used by CMS->Prieview.
      EC is needed to set correct state as EC may not be set by this service, where primary role is to
      t3-*
      in cms->design->organisation will trigger preview refreshes when called due to data changes on the
      subform for panel5
    */

    // console.log('trigger preview refresh if relevant not detecting. move ECT3CurrentService');
    let organisationMeta: any;
    const defaults = {
      'template': 'organisation_maximum',
      'allowChooser': false,
      'publicMode': true, // i.e. not an admin edit, false => admin
      'autoFillFirst': true,
      'countAutoFill': 0,   // if 0 and autoFillFirst => the auto has not been tried
      'orgsAvailable': false,
      'ui_text_to_display': 'School',
      'ui_email_prompt': "Principal's Email",
      'sectorNo_text': 'School Roll No.',

      // button text, but is overwritten by cms 5 ui_search_text
      'ui_search_text': 'Click to Autofill School Details', // 20241007 Cathy request  
      'autoFillHint': 'Search/Autofill button, before manual data entry',

    };

    // order important here
    organisationMeta = { ...defaults, ...ec?.organisation?.meta, ...overrides };

    // put in some missing values

    if (!organisationMeta.ui_email_prompt) { // 20230524
      organisationMeta.ui_email_prompt = defaults.ui_email_prompt;
    }

    if (!organisationMeta.ui_text_to_display) {
      organisationMeta.ui_text_to_display = defaults.ui_text_to_display;
    }
    if (!organisationMeta.ui_search_text) {
      organisationMeta.ui_search_text = defaults.ui_search_text;
    }
    if (!organisationMeta.sectorNo_text) {
      organisationMeta.sectorNo_text = defaults.sectorNo_text;
      /*
        if ( ('' + organisationMeta.ui_text_to_display).trim().length === 0) {
              organisationMeta.ui_text_to_display = defaults.ui_text_to_display;
          } 
    
          if ( ('' + organisationMeta.ui_search_text).trim().length === 0) {
            organisationMeta.ui_search_text = defaults.ui_search_text;
          }
    
            if ( ('' + organisationMeta.sectorNo_text).trim().length === 0) {
              organisationMeta.sectorNo_text = defaults.sectorNo_text;
      */

    }
    // organisationMeta.orgsAvailable = true; // assume true for the preview


    //  this.setOrganisationDataExpectations(organisationMeta)

    return organisationMeta;
  }

  /*
    setOrganisationDataExpectations(organisationMeta: any = {}) {
      /* 20260301
  the organisation data saved for an entry may have missing fields due to a cms05 CRUD change
  for example email and email2 are now required, but may not be in the data
  so need to ensure all fiekd fg controls are generated if needed
  
  * /
  
      console.log(organisationMeta.template, '################################')
  
      console.log(organisationMeta.other_fields)
  
      
          if (ec.organisation && ec.organisation.meta) {
            console.log(ec.organisation.meta.template)
          }
 
    }
  */

  userCannotSubmitForm(errors: any) {
    const dialogConfig = this.dialogService.initaliseMatDialogConfig();
    let newType: string;

    dialogConfig.data.title = '<span id="dialog_label">Error(s): Invalid Data State:</span'
    const m = errors[0].text;

    dialogConfig.data.message = '<div class="ellipsis">' + m + '</div>';

    const dialogRef = this.dialogService.confirm(dialogConfig);
       alert('2027 fix this userCannotSubmitForm')
       /*
    dialogRef.afterClosed()
      .subscribe({
        next: (value: any) => {
          //  console.log(`Dialog sent: ${value}`);
          if (value === true) {
            //     this.swapTypeConfirmed(newType);
          }
        }
      }
      );
      */
  }

  recaptcha(data: any) {
    this.recaptchaData = { ...data };
  }

  getFormErrors(form: AbstractControl) {
    //  ADMIN user must have logged in to access this resource
    //  console.log('getFormErrors')
    if (form.status === "INVALID") {
      let count = 0;
      let errors: any = this.getFormErrors2(form);

      // 20240605

      /*
      technical debt
      as too many attributes such as cId, eventId are flat on EC/cmsForm and are used on cms01 
      we need logic to detect and identify cms01 errors only
      name is a cms01 error and is flat on cmsForm
      offerings etc are nested on cmsForm and represent cm2..10

      essentially want to detect name and its siblings as one or more causing and error

      Object.keys(errors[key])
     
      {
        "name": {  "required": true }, <-- cms01 below is not
        "offerings": {  "data": {  "0": {   "lines": {   "0": {  "text": {  "required": true  } } } } } }
      }

      */
      // isolate cms01 errors from the forest
      var cms01Errors = Object.keys(errors).reduce((count, key) => {

        let key2 = Object.keys(errors[key])[0]

        if (typeof errors[key][key2] !== 'object') {
          count++
        }

        /*
        if (typeof  Object.keys(errors[key])[0] !== 'object') {
          count++
        }

        /*
        if  (errors[key] && typeof errors[key] === 'object') {
            count++
        }
        */
        return count;
      }, 0);


      if (cms01Errors > 0) {
        errors['cms01ErrorsCount'] = cms01Errors   // not relevant to publc events input anyway
      }

      return errors;
    }
    else
      return null;
  }


  getFormErrors2(form: AbstractControl | null) { // RECURSIVE

    if (!form) return null;

    if (form instanceof FormControl) {
      // Return FormControl errors or null
      return form.errors ?? null;
    }

    if (form instanceof FormGroup) {
      const groupErrors = form.errors;

      // Form group can contain errors itself, in that case add'em
      const formErrors: any = groupErrors ? { groupErrors } : {};
      let hasErrors = !!groupErrors;

      const controls = form.controls;

      for (const key in controls) {
        // Recursive call of the FormGroup fields
        const error = this.getFormErrors2(controls[key]); // recursion

        if (error !== null) {
          formErrors[key] = error;
          hasErrors = true;
        }
      }

      // Return FormGroup errors or null
      return hasErrors ? formErrors : null;
    }

    else if (form instanceof FormArray) {
      const arrayErrors = form.errors;

      const formErrors: any = arrayErrors ? { arrayErrors } : {};
      let hasErrors = !!arrayErrors;

      const controls = form.controls;
      const len = controls.length;

      for (let i = 0; i < len; i++) {
        const error = this.getFormErrors2(controls[i]); // recursion

        if (error !== null) {
          formErrors[i] = error;
          hasErrors = true;
        }
      }

      return hasErrors ? formErrors : null;
    }

    return null;
  }

  zzgetFormErrors2(form: AbstractControl | null) { // RECURSIVE
    let errs = {};
    if (form instanceof FormControl) {
      // Return FormControl errors or null
      return form.errors ?? null;
    }

    if (form instanceof FormGroup) {
      const groupErrors = form.errors;
      // Form group can contain errors itself, in that case add'em
      const formErrors: any = groupErrors ? { groupErrors } : {};
      Object.keys(form.controls).forEach(key => {
        //    console.log("key ", key);
        // Recursive call of the FormGroup fields
        const error = this.getFormErrors2(form.get(key)); // recursion
        if (error !== null) {
          // Only add error if not null
          formErrors[key] = error;
        }
      });
      // Return FormGroup errors or null
      return Object.keys(formErrors).length > 0 ? formErrors : null;
    }

    else if (form instanceof FormArray) {
      const arrayErrors = form.errors;
      const formErrors: any = arrayErrors ? { arrayErrors } : {};


      for (let i = 0; i < (form?.controls?.length ?? 0); i++) {
        const el = form.controls[i];

        // return this.getFormErrors(el);

        const error = this.getFormErrors2(el); // recursion

        if (error !== null) {
          // Only add error if not null
          formErrors[i] = error;
        }
      }



      return Object.keys(formErrors).length > 0 ? formErrors : null;
    }
    return null;
  }


  // ************************************************************************************************
  putInTestData(eId: any, maxAtt = null) { // set later if not supplied
    console.log('putInTestData');

    this.formData = {}; // set this
    switch (eId) {

      case 9999:

        this.formData['paymentDetails'] = {};
        this.formData['timeStamp'] = new Date().getTime();

        break;

      default:
        this.putInTestData2(eId, maxAtt);


        break
    }
    this.totalCost(null);
    return this.formData;
  }

  putInTestData2(eId: any, maxAtt: any) {
    console.log('putInTestData2');
    //   this.initialise_formData(); // sets this.formData
    // levy

    //  this.t3_meta.countAutoFill = 1; // allow edit access to organisation fields NOT WORKING but minor as only used in testing
    // maxAtt = maxAtt || 3;
    maxAtt = maxAtt || this.ec.attendees_meta.maxNo  //3; // 20230505
    //  this.form.eventFORM.$setDirty();
    // this.formMeta.t3_meta.gdpr.visible = false;
    let td1: any;
    if (this.ec['model_type'] === 'Seminar') {
      td1 = this.getTestData('seminar');
      td1.eventId = this.ec['eventId'] + '';
      td1.eventName = this.ec['name'];
      //  td1.attendees[0].choice = this.ec['offerings'].data.attendeeChoices[0].name;
      //   td1.attendees[0].order = this.ec['offerings'].data.attendeeChoices[0].order;
      td1.attendees[0].choice = this.t3_meta.attendeeChoices[0].name; // 20240503 due to earlier 2024 fix
      td1.attendees[0].order = this.t3_meta.attendeeChoices[0].order;

      // real effort puts in choice order attribute
      this.formData = td1;
    } else {
      td1 = this.getTestData('workshop');
      td1['eventId'] = this.ec['eventId'] + '';
      this.formData = td1;
    }

    // 20230505 ensure size of attendees is not greater than max
    this.formData.attendees = this.formData.attendees.splice(0, maxAtt)


    if (this.ec.payment_meta.calculationModel === "calculatedValuesAdhoc") {
      // assuming levy, so allow only 1 detail
      // could also be BoM manuals
      maxAtt = 1;
      //this.formData.attendees = this.formData.attendees.splice(1); 
      this.formData.attendees.length = 1; // remove all but the first element

      //console.log( this.t3_meta.ecShadowByKey.d)

      /*
      may be bom so these defaults not revelant
      this.formData.attendees[0].extras = {
        "studentNumbers": this.t3_meta.ecShadowByKey.d['studentNumbers'].default || 1,
        "perStudent": this.t3_meta.ecShadowByKey.d['perStudent'].default || 1,
        "subtotal_contribution": "10.00" // will be recalculated
      }
      */
    }


    this.formData.paymentDetails = {}; // need on test data path
    this.formData.paymentDetails.eventId = this.ec.eventId;
    this.formData.paymentDetails.calculationModel = this.ec.payment_meta.calculationModel; // used on server also
    this.formData.eventName = this.ec.name;
    this.formData.eventId = this.ec.eventId;
    this.formData['timeStamp'] = new Date().getTime();

    let i = 0;
    let tempA;
    const tempSet = Math.floor(Math.random() * 333);
    for (i = 0; i < this.formData.attendees.length; i++) { // tidy up the test data
      tempA = this.formData.attendees[i];
      this.getRandomAttendeeName(tempA);
      tempA.lastname = tempA.lastname + '-' + tempSet;
      tempA.extras.attendeeEmail = "rlacey2+test@gmail.com";
      //  tempA.extras.attendeeEmailVerify = "rlacey2+test@gmail.com2";  // enable to test inline code execution
      if (this.ec['model_type'] === 'Seminar') {
        //  td1.attendees[i].choice = this.ec['offerings'].meta.attendeeChoices[0].name;
        //  td1.attendees[i].order = this.ec['offerings'].meta.attendeeChoices[0].order;
        td1.attendees[0].choice = this.t3_meta.attendeeChoices[0].name; // 20240503 due to earlier 2024 fix
        td1.attendees[0].order = this.t3_meta.attendeeChoices[0].order;

      }
      td1.attendees[i].admin = { note: null };
    }

    const temphash = (+new Date()).toString(36);
    const orgs = ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'omega', 'rho']
    // get the contact name
    let tempB: any = {};
    this.getRandomAttendeeName(tempB);
    this.formData['organisation'] = {
      "name": orgs[Math.floor(Math.random() * 7)],
      "id": "x" + Math.floor(Math.random() * 9) + 1, "email": this.testerEmailAddress, "email2": this.testerEmailAddress,
      "shortname": "a shortname",
      "telephone": "111111111", "location": "Dungarvan ", "postcode": "", "address1": "Convent Road", "address2": "Dungarvan", "address3": "Co. Waterford", "address4": ""
      , "orgContactFirstname": tempB.firstname, "orgContactLastname": tempB.lastname
    }
    // done in caller  this.totalCost();
  }  // putInTestData

  getTestData(required: any) {

    const XXXXXX = 'jmbtest'; // **************************************************8  NB NB NB for register101

    if (required === 'seminar') {
      return {
        'requestLunch': true,
        //    "eventId":"OciNCnAtoC",
        'eventName': 'Seminar Named Test Data 1',
        'model_type': 'Seminar',
        'cId': XXXXXX,
        'confirmation': false,
        'template_type': 'seminar_ng750',

        'attendees': [
          { 'order': 1, 'lastname': 'aaaa', 'firstname': 'aaaaa', 'extras': { "attendeeEmail": this.testerEmailAddress, 'Start Date': '2019-02-27T23:00:00.000Z', 'Bio': 'aaaaaaaa', 'xxxx2': 'ccccbbbbb', 'mmm': 'ccc', 'aaaaaaa': '2016-05-01T23:00:00.000Z', 'xxxx': 'xxxxxxxxxx', ' Payment by electronic banking': true, 'Age Now': 999 }, 'choice': 'Training - Phase 1', 'phone': 'cccc', 'mobile': 'ccc', 'email': this.testerEmailAddress, 'email2': this.testerEmailAddress },
          { 'order': 2, 'lastname': 'aaaa', 'firstname': 'aaaaa', 'extras': { "attendeeEmail": this.testerEmailAddress, 'Start Date': '2019-02-27T23:00:00.000Z', 'Bio': 'aaaaaaaa', 'xxxx2': 'ccccbbbbb', 'mmm': 'ccc', 'aaaaaaa': '2016-05-01T23:00:00.000Z', 'xxxx': 'xxxxxxxxxx', ' Payment by electronic banking': true, 'Age Now': 999 }, 'choice': 'Training - Phase 1', 'phone': 'cccc', 'mobile': 'ccc', 'email': this.testerEmailAddress, 'email2': this.testerEmailAddress },
          { 'order': 3, 'lastname': 'aaaa', 'firstname': 'aaaaa', 'extras': { "attendeeEmail": this.testerEmailAddress, 'Start Date': '2019-02-27T23:00:00.000Z', 'Bio': 'aaaaaaaa', 'xxxx2': 'ccccbbbbb', 'mmm': 'ccc', 'aaaaaaa': '2016-05-01T23:00:00.000Z', 'xxxx': 'xxxxxxxxxx', ' Payment by electronic banking': true, 'Age Now': 999 }, 'choice': 'Training - Phase 1', 'phone': 'cccc', 'mobile': 'ccc', 'email': this.testerEmailAddress, 'email2': this.testerEmailAddress },

        ],

        'adhoc_fields': {
        },

        'organisation': {
          'id': 'WIT',
          'name': 'WIT',
          'email': this.testerEmailAddress,
          'email2': this.testerEmailAddress,
          'orgContactFirstname': 'Joe',
          'orgContactLastname': 'Bloggs',
          'address1': 'abcdefghijklmnopqrztuvwxyz',
          'address2': 'abcdefghijklmnopqrztuvwxyz',
          'address3': 'abcdefghijklmnopqrztuvwxyz',
          'address4': 'abcdefghijklmnopqrztuvwxyz',
          'postcode': 'abcdef',
          'location': 'abcdef',
          'telephone': '051051051',
          'fax': '051050051'
        },
        'contact': {
          'lastname': 'Bloggs',
          'firstname': 'Patrick',
          'email': this.testerEmailAddress,
          'email2': this.testerEmailAddress,
          'phone': '123456789'
        },
        'receiptID': ''
      };
    } else {
      const w1 = {
        'requestLunch': true,
        'eventId': 'Nj2HRL2B6F',
        'eventName': 'Workshop 1 Test',
        'cId': XXXXXX,
        'model_type': 'Workshop',
        'confirmation': false,
        'template_type': 'template1_workshops',
        'attendees': [{
          'lastname': 'Jones222',
          'firstname': 'Paddy',
          'extras': { "attendeeEmail": this.testerEmailAddress },
          // tslint:disable-next-line:max-line-length                                                                                        // false for pick in test data or it sets required possibly in error
          'choices': [{}, {
            'order': '', 'session': 'June 14th Dublin', 'workshop': 'Data Protection',
            'visible': true, 'required': false, 'pick': false
          }],
        }, {
          'lastname': 'Smith234',
          'firstname': 'Alan',
          'extras': { "attendeeEmail": this.testerEmailAddress },
          // tslint:disable-next-line:max-line-length
          'choices': [{
            'order': '', 'session': 'June 9th Cork', 'workshop': 'VSware',
            'visible': true, 'required': false, 'pick': false
          }],
        }],

        'adhoc_fields': {

        },
        'organisation': {
          'id': 'ddd',
          'name': 'ddddddd',
          'email': this.testerEmailAddress,
          'email2': this.testerEmailAddress,
          'address1': 'abcdefghijklmnopqrztuvwxyz',
          'address2': 'abcdefghijklmnopqrztuvwxyz',
          'address3': 'abcdefghijklmnopqrztuvwxyz',
          'address4': 'abcdefghijklmnopqrztuvwxyz',
          'postcode': 'qwerty',
          'telephone': '051051051',
          'fax': '051050051',
          'ocation': 'abcdef',
          'orgContactFirstname': 'Joe',
          'orgContactLastname': 'Bloggs'
        },
        'contact': {
          'lastname': 'Bloggs',
          'firstname': 'Joe',
          'email': this.testerEmailAddress,
          'email2': this.testerEmailAddress,
          'phone': '123456789'
        },
        'receiptID': ''
      };
      return w1;
    }
  } // getTestData

  zzwatch_id_of_AdhocChanged(fg: FormGroup, id: any, which: any) {
    console.log('deprecated');
    return;
    // console.log('watch_id_of_AdhocChanged', id);

    // using logic to get the id of the unique Adhoc that that has just changed, caching the id in this tuple 

    // part 1
    let itemChanges = fg.valueChanges  // this is the only part of the combineLatest that actually changes
      .pipe(
        // cause first change to be missed but first triggers twice for some reason  skip(1),
        debounceTime(200),
        distinctUntilChanged()
        //         , tap(x => console.log(x))
      );

    // part 2
    let itemId = of(id); // never changes but is outputted as a constant each time during the combineLatest

    // part 3
    let itemWhich = of(which); // never changes but is outputted as a constant each time during the combineLatest 

    this.subsEvent.push( // IS THIS NEEDED NOW  YES THE 3 COMPONENT INSTANCES need this
      // firsttime if the label fields changes by 2 characters this appears for fire twice, two characters after that onluy fire once
      combineLatest({ id2: itemId, which: itemWhich, changes: itemChanges }) // attempt to id source change via id using combinelatest 
        .pipe(
      )
        .subscribe({
          next: triple => { // triple is the id and the value of the object that has changed
            // console.log("AdHoc changed triple: ", triple);
            // this.refresh2[tuple.ref] =(+ new Date()).toString(36);
            // tell third-party subscriber a change has been detected
            //    this.setAdhocIsDirty(triple); // tell any subscriber (typically higher parent) that a field has changed
            console.log('line removed for testing')
            //        this.adhocChanged_source$.next(triple); // tell any subscriber (typically higher parent) that a field has changed
          }
        }
        )
    );
  }

  /*
    setAdhocIsDirty(triple) {
        this.adhocChanged_source$.next(triple); // tell any subscriber (typically higher parent) that a field has changed
      }
  */
} // class



