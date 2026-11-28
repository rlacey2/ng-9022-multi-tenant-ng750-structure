
/*
EC in admin view specific features/logic
*/

import { Injectable, OnDestroy } from '@angular/core';
import { SecureAPIService } from '../../services/SecureAPI.service';
import { take } from 'rxjs/operators';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root'})
export class ECADMINService implements OnDestroy {


    sqlPageLimitSizeForAttendees = 2500 // max no of sql records to return, there is no sql pagination tested hence this is MAX, infastructure is semi there

    // used to indicate that the attendees count needs to be updated in header2 for admin
    private eventAttendesCount_source$: BehaviorSubject<Object> = new BehaviorSubject({}); //  
    eventAttendesCount$ = this.eventAttendesCount_source$.asObservable();


    attendeesLoaded_source$: BehaviorSubject<Object> = new BehaviorSubject({}); // may mean 0 attendees i.e. not a server error
    attendeesLoaded$ = this.attendeesLoaded_source$.asObservable();
    groupByTotalsLoaded_source$: BehaviorSubject<Object> = new BehaviorSubject({}); // may mean 0 attendees i.e. not a server error
    groupByTotalsLoaded$ = this.groupByTotalsLoaded_source$.asObservable();
    groupByTotalsOrganisatonsLoaded_source$: BehaviorSubject<any> = new BehaviorSubject([]); // may mean 0 attendees i.e. not a server error
    groupByTotalsOrganisatonsLoaded$ = this.groupByTotalsOrganisatonsLoaded_source$.asObservable();

    // 20211023
    resultsData = {}; // cache last server call for totals incase an admin UI change occurs and handle locally

    formMeta0 = { // admin
        model_type : null,
        archived: false,
        fState: { pristine: true, dirty: false, valid: true }, // simulating the form concepts for now
        ourURL: '',
        viewId: '',
        emailResendchecked: { state: false },
        eventId: null,
        serverFilter: true,
        filterMsgGrid: '',
        choiceViewFilter: "",
        t10_id_unique: false,
        totalData: -1,
        totalAttendees: -1,
        underQuotaDisabledChoiceFound: false,
        notOnStatusViewPromo: false, // promotions, but assume on status from normal logi
    };

    organisations = [];

    nonZeroChoiceGroups = []; //  is used by the admin view filter
    eventChoiceGroupByStatus:any = []; // used to present the choices for quota edit etc and show totals below UI Grid
    type2ActivityStatus = {}; // reactive verson fix for UI feedback will each attribute will be an array per workshop order

    event2nfGroupForOrgFilter:any = [];
    flattenedWorkshops:any = {};
    choiceViewFilter = "Attendees @"; // set later to specific	

    gridOptions = { // configurationexample 210 and others, 201 Edit Feature, 202 selecting cells, 205

        data: [], // rlacey?
        paginationCurrentPage: -1, // rlacey?
        enableGridMenu: false, // menu at top right
        enableSelectAll: false,
        enableFullRowSelection: true,
        enableRowSelection: true, // select one row by highlighting
        selectionRowHeaderWidth: 33,
        rowHeight: 33,
        showGridFooter: false, // conflicts with pagination feedback
        enableColumnResizing: true,
        enableFiltering: true,
        multiSelect: false,
        noUnselect: true,
        enableSorting: false, // which is the default only works for the current page
        enableCellEditOnFocus: false,
        // nb read - also, remove html attribute ui-grid-row-edit,  means a double click to edit making less chance of error,
        // if true all columns are editable which may not be desireable for example and id field

        paginationPageSizes: [5, 10, 25, 100, 250, 500, 1000, 2500, 5000],
        // hard coded into html  // nb parse paging has if ( perPageLimit > 1000 ) { perPageLimit = 1000 };
        paginationPageSize: 1000,
        useExternalPagination: true, // example 214, 314 405	i.e. my calls to the server

        // issues infinite refresh when some values such as page size changed
        enablePaginationControls: false,

        paginationSetItem: {},

        rowTemplate: '<div ng-repeat="(colRenderIndex, col) in colContainer.renderedColumns track by col.uid" ' +
            'ui-grid-one-bind-id-grid="rowRenderIndex + \'-\' + col.uid + \'-cell\'" ' +
            'class="ui-grid-cell" ng-class="{ \'ui-grid-row-header-cell\': col.isRowHeader , \'row-dirty\': row.entity.isDirty}" ' +
            'role="{{col.isRowHeader ? \'rowheader\' : \'gridcell\'}}" ui-grid-cell></div>'
    };

    paginationSet:any = { // values to attached to pagination controls when needed for different data sets via the view COMBO
        'original': { // template
            id: 'orginal',
            refreshEndPoint: '/???/???',
            data: [],
            filter: {
             
                currentPage: 1,
                pageSize: this.sqlPageLimitSizeForAttendees * 1,
                totalPages: -1,
                recordsOnCurrentPage: -1,
                totalRecords: -1,
                useCache: true,
                constraints: { equalTo: [] },
                sorting: [{ 'ascending': 'nameSort' }]
            },
            eventId: -1,
            model_type: 'ignore',
            sort: null   // null is correct here
        },

        'organisations': {
            id: 'organisations',
            choice: 'All Organisations',
            refreshEndPoint: '/api/v3/admin/event/listOrganisations',
            data: [],
            filter: {
               
                currentPage: 1,
                pageSize: 1000,
                totalPages: -1,
                recordsOnCurrentPage: -1,
                totalRecords: -1,
                useCache: true,
                constraints: { equalTo: [] },
                sorting: [{ 'ascending': 'organisationName' }, { 'ascending': 'cLastname' }, { 'ascending': 'cFirstname' }],

            },
            eventId: -1,
            model_type: 'ignore',
            sort: null   // null is correct here
        },

        'choiceorganisations': {
            id: 'choiceorganisations',
            choice: 'Task->Organisations',
            refreshEndPoint: '/api/v3/admin/event/listOrganisations',	 // filtering at server based on choiceOrder
            data: [],
            filter: {
                
                currentPage: 1,
                pageSize: this.sqlPageLimitSizeForAttendees * 1,
                totalPages: -1,
                recordsOnCurrentPage: -1,
                totalRecords: -1,
                useCache: true,
                constraints: { equalTo: [] },
                sorting: [{ 'ascending': 'organisationName' }, { 'ascending': 'cLastname' }, { 'ascending': 'cFirstname' }],

            },
            eventId: -1,
            model_type: 'ignore',
            sort: null   // null is correct here
        },

        'attendees': {
            id: 'attendees',
            choice: 'All Attendees',
            refreshEndPoint: '/api/v3/admin/events/attendeesList',
            data: [],
            filter: {
             
                currentPage: 1,
                pageSize: this.sqlPageLimitSizeForAttendees * 1,
                totalPages: -1,
                recordsOnCurrentPage: -1,
                totalRecords: -1,
                useCache: true,
                constraints: { equalTo: [] },
                sorting: []
                // handled by view	sorting : [{   "ascending": "nameSort"   }]
            },
            eventId: -1,
            model_type: 'ignore',
            sort: null   // null is correct here
        },

        'attendeesorganisationssorted': {
            id: 'attendeesorganisationssorted',
            choice: 'All Attendees Sorted by Organisationi',
            refreshEndPoint: '/api/v3/admin/events/attendeesByOrganisation',
            data: [],
            filter: {
            
                currentPage: 1,
                pageSize: this.sqlPageLimitSizeForAttendees * 1,
                totalPages: -1,
                recordsOnCurrentPage: -1,
                totalRecords: -1,
                useCache: true,
                constraints: { equalTo: [] },
                sorting: []
                // handled by view	sorting : [{   "ascending": "nameSort"   }]
            },
            eventId: -1,
            model_type: 'ignore',
            sort: null   // null is correct here
        },

        'choiceattendees': {
            id: 'choiceattendees',
            refreshEndPoint: '/api/v3/admin/events/attendeesList',
            choice: 'Task->Attendees',
            data: [],
            filter: {
             
                currentPage: 1,
                pageSize: this.sqlPageLimitSizeForAttendees * 1,
                totalPages: -1,
                recordsOnCurrentPage: -1,
                totalRecords: -1,
                useCache: true,
                constraints: { equalTo: [] },
                // sorting : [{   "ascending": "nameSort"   }],
                sorting: [],	 // sorting done via sql VIEW
            },
            eventId: -1,
            model_type: 'ignore',
            sort: null   // null is correct here
        },

        'removedAttendees': {
            id: 'removedAttendees',

            refreshEndPoint: '/api/v3/admin/events/attendees/removed',
            choice: 'Deletions',

            data: [],
            filter: {
         
                currentPage: 1,
                pageSize: this.sqlPageLimitSizeForAttendees * 1,
                totalPages: -1,
                recordsOnCurrentPage: -1,
                totalRecords: -1,
                useCache: true,
                constraints: { equalTo: [] },
                // sorting : [{   "ascending": "nameSort"   }],
                sorting: [],	 // sorting done via sql VIEW
            },
            eventId: -1,
            model_type: 'ignore',
            sort: null   // null is correct here
        },

        'organisationDuplicates': { // 20201014
            id: "organisationDuplicates",

            refreshEndPoint: "/api/v3/admin/event/organisationDuplicates",
            choice: "Deletions",

            data: [],
            filter: {
             
                currentPage: 1,
                pageSize: this.sqlPageLimitSizeForAttendees * 1,
                totalPages: -1,
                recordsOnCurrentPage: -1,
                totalRecords: -1,
                useCache: true,
                constraints: { equalTo: [] },
                //sorting : [{   "ascending": "nameSort"   }],
                sorting: [],	 // sorting done via sql VIEW																
            },
            eventId: -1,
            model_type: "ignore",
            sort: null   // null is correct here
        }


    };


    filter2nf = {
        'fCache': true,
        'filter': {
        
            'currentPage': 1,
            'pageSize': 500,
            'select': ['cId', 'lastname', 'firstname', 'organisationName', 'order', 'choice', 'workshop', 'session', 'position',
                'cLastname', 'cFirstname', 'cEmail', 'lunch', 'type', 'updatedAt', 'createdAt', 'updatedAtAt', 'nameSort', 'parentId'],
            'constraints': {}
        }
    };

    filter2nfCSV = {
        'fCache': false,
        'filter': {
    
            'currentPage': 1,
            'pageSize': 10000,
            'select': ['cId', 'lastname', 'firstname', 'order', 'organisationName', 'choice', 'workshop', 'session', 'position',
                'cLastname', 'cFirstname', 'cEmail', 'lunch', 'organisationPhoneNo', 'adhoc', 'extras', 'orgExtras', 'type',
                'updatedAt', 'createdAt', 'updatedAtAt', 'nameSort', 'parentId'],
            'constraints': {}
        }
    };

    filter2nfV2 = {  // LEGACY FROM PARSE.COM API Calls
        'model_type': '',
        'eventId': 0,
        'choiceOrder': '',

        'fCache': true,
        'filter': {
       
            'currentPage': 1,
            'pageSize': 500,
            'constraints': {}
        }
    };

    // this is state used by the ui grid and functions for the button clicks
    myPagination:any = { // used by the pagination controls of sub views on this view
        options: {},
        pageSize: '500', //  notice the quotes 500,

        perPageSizes: [5, 10, 25, 100, 250, 500, 1000, 5000], // hard coded into html

        nextPage: function () {
            this.myPagination.paginationSetItem.filter.currentPage++;

            if (this.myPagination.paginationSetItem.filter.currentPage > this.myPagination.paginationSetItem.filter.totalPages) {
                this.myPagination.paginationSetItem.filter.currentPage = 1;
            }
            this.getPageV2(this.myPagination.paginationSetItem);
        },

        previousPage: function () {
            this.myPagination.paginationSetItem.filter.currentPage--;
            if (this.myPagination.paginationSetItem.filter.currentPage < 1) {
                this.myPagination.paginationSetItem.filter.currentPage = this.myPagination.paginationSetItem.filter.totalPages;
            }
            this.getPageV2(this.myPagination.paginationSetItem);
        },

        firstPage: function () {
            this.myPagination.paginationSetItem.filter.currentPage = 1;
            this.getPageV2(this.myPagination.paginationSetItem);
        },

        lastPage: function () {
            this.myPagination.paginationSetItem.filter.currentPage = this.myPagination.paginationSetItem.filter.totalPages;
            this.getPageV2(this.myPagination.paginationSetItem);
        },

        pageSizeChanged: function () {
            this.myPagination.paginationSetItem.filter.currentPage = 1;
            this.getPageV2(this.myPagination.paginationSetItem);
        }
    };

    constructor(
        //  private appInit: AppInitService,
        private secureAPIService: SecureAPIService
    ) {
        //   console.log('ECADMINService->constructor() -----------------------------------------------------');
        // this.cId = appInit.cId;

    }

    ngOnDestroy() {
        // this.canRequery$.;
    }

    getPaginationSet(subGridViewId:string): any {
        return this.paginationSet[subGridViewId];
    }

    getFormMeta0() {
        return this.formMeta0;
    }

    initialiseFilters() {
        return { filter2nf: this.filter2nf, filter2nfV2: this.filter2nfV2, filter2nfCSV: this.filter2nfCSV };
    }

    updatePaginationOptions(options: any) {
        this.myPagination.options = options;
    }

    getPaginationOptions():any {
        return this.myPagination;
    }

    getEventAttendeesCount(options: any) {
        return this.secureAPIService.getEventAttendeesCount(options);
    }

    getPageV2(options: any) { // options has the pagination search criteria etc so go get the data
        //    console.log('getPageV2');
        // delayPopup(true);
        // let _scope = $scope;
        this.formMeta0.totalData = 0;
        // appears to serve no purpose  on the way in    this.gridOptions.data = options.data;
        this.filter2nfV2.fCache = options.filter.useCache;
        this.filter2nfV2.model_type = options.model_type;
        this.filter2nfV2.eventId = options.eventId;
        this.filter2nfV2.filter = options.filter;
        if (options.choiceOrder) { // filtering to a specific choice
            this.filter2nfV2.choiceOrder = options.choiceOrder;
        }

        //   $scope.waitingMsg = "for Grid View";

        //console.log('may need a small spinner here')
        // this is pagination
    
        this.secureAPIService.getAdminGridData(options.refreshEndPoint, this.filter2nfV2)
            .pipe(take(1))
            .subscribe({
                next: dataResult => {
                    this.getAdminGridDataSuccess(options, dataResult)
                },
                error: (error: any) => {
                    //  console.log(JSON.stringify(error));
                    // delayPopup(false);
                    this.gridOptions.data = []; // is this needed
                } 
            });
    }  // getPageV2

    getCustomReports(eventId:string) {
        return this.secureAPIService.getCustomReports(eventId);
    }

    getAdminGridDataSuccess(options:any, dataResult:any) { // there may be no attendees
        // const dataResult = response.data;
        this.gridOptions.data = dataResult.records;
        // dataInGrid.slice(firstRow, firstRow + pageSize) not need to slice as only rows of data returned from server
        this.gridOptions.paginationCurrentPage = dataResult._metadata.currentPage;
        options.data = dataResult.records;
        options.filter.currentPage = dataResult._metadata.currentPage;
        options.filter.pageSize = dataResult._metadata.pageSize + '';  // expects a string

        options.filter.totalPages = dataResult._metadata.totalPages;
        options.filter.recordsOnCurrentPage = dataResult._metadata.recordsOnCurrentPage;
        options.filter.totalRecords = dataResult._metadata.totalRecords;
        // console.log('leaving cms to admin/draft causes double load? here causes attendeeTotals, code called twice on admin load?');
        this.attendeesLoaded_source$.next(options);
    }

    getGroupByChoiceTotals(ec:any, ecOptions:any) {
        // called when an event is selected to produce group totals for the choices
        // where the admin can make some CRUD changes

        this.secureAPIService.getGroupByChoiceTotals(ecOptions) // going to the server to get the totals
            .pipe(take(1))
            .subscribe({
                next: dataResult => {
                    //  console.log('dataResult')
                //    console.log(dataResult)
                    this.eventRequest2nfGroupBy(ec, dataResult, ecOptions); // pass in the inner data
                    this.choiceViewFilter = "Attendees @ " + this.eventChoiceGroupByStatus[0].order; //20170922
                    this.paginationSet.choiceattendees.choice = "Attendees @ 1"; // $scope.eventChoiceGroupByStatus[0].choice;	
                    this.paginationSet.choiceattendees.filter.constraints.equalTo = [{
                        "eventId": ecOptions.eventId
                    },
                    {
                        "choiceOrder": (ecOptions.modelType === "Seminar" ? "1" : "1.") // <! appears to work, forgot why ? $scope.nonZeroChoiceGroups[0].order
                    }];
                },
                error: (error: any) => {
                    this.gridOptions.data = []; // is this needed
                }
            });
    }

    // 20211023
    uiAdminValueChangesOfferings(ec:any) {
        this.eventRequest2nfGroupBy(ec, this.resultsData, {})
    }

eventRequest2nfGroupBy(ec: any, resultsData: any, ecOptions = {}) {
    // AI optimised on 20260508

    this.resultsData = resultsData;

    const groupsWithAttendees = resultsData.groups || [];

    // 🔥 O(1) lookup map (removes O(n²))
    const groupMap: Record<string, any> = {};
    groupsWithAttendees.forEach((g: any) => {
        groupMap[g.order] = g;
    });

    const offeringsData = JSON.parse(JSON.stringify(ec.offerings.data || []));

    let result: any = {
        eventChoiceGroupByStatus: [],
        event2nfGroupForOrgFilter: [],
        type2ActivityStatus: {}
    };

    if (ec.model_type === 'Seminar') {
        result = this._buildSeminarGroups(ec, groupsWithAttendees, groupMap);
    } 
    else if (ec.model_type === 'Workshop') {
        result = this._buildWorkshopGroups(ec, groupsWithAttendees, groupMap, offeringsData);
    } 
    else {
        // unknown model type
        result = {
            eventChoiceGroupByStatus: [],
            event2nfGroupForOrgFilter: [],
            type2ActivityStatus: {}
        };
    }

    // assign results back (side effects preserved)
    this.eventChoiceGroupByStatus = result.eventChoiceGroupByStatus;
    this.event2nfGroupForOrgFilter = result.event2nfGroupForOrgFilter;
    this.type2ActivityStatus = result.type2ActivityStatus;

    // ---- SHARED POST PROCESSING (unchanged behaviour) ----

    this.formMeta0.underQuotaDisabledChoiceFound = false;

    this.nonZeroChoiceGroups = this.eventChoiceGroupByStatus
        .filter((item: any) => {
            item.dn = item.order + " - " + item.choice;
            item.status = this.choiceFeedbackStatus(ec, item, offeringsData);
            return item.count > 0;
        });

    this.event2nfGroupForOrgFilter = this.nonZeroChoiceGroups.slice();

    this.event2nfGroupForOrgFilter.unshift({
        order: -1,
        choice: "All",
        dn: "All"
    });

    this.belowTableGrid();
}

private _buildSeminarGroups(ec: any, groupsWithAttendees: any[], groupMap: Record<string, any>) {
    // AI optimised on 20260508
    // used to generate admin UI values
    // outer join of offerings + attendee groups

    let tag: any;
    let allChoicesZeroOrCount: any[] = [];
    const orderChoiceHits: any = {};

    allChoicesZeroOrCount = ec.offerings.data.map((item: any) => {

        const tt = item.tag || "";

        if (tt.length > 0) {
            tag = item.tag;
        } else {
            tag = item.lines?.[0]?.text || "";

            if (item.lines?.[1]) {
                tag = tag + ' - ' + item.lines[1].text;
            }
        }

        // 🔥 O(1) lookup
        const groupInner = groupMap[item.order] || {};

        orderChoiceHits[item.order] = true;

        return {
            error: false,
            order: item.order,
            choice: tag,
            quota: item.quota,
            count: groupInner.count || 0,
            lunch: groupInner.lunch || 0,
            orderGrouping: groupInner.orderGrouping || 0,
            orderGroupingLunch: groupInner.orderGroupingLunch || 0
        };
    });

    // handle orphaned t14 records (not in offerings)
    groupsWithAttendees.forEach((g: any) => {
        if (!orderChoiceHits[g.order]) {
            allChoicesZeroOrCount.push({
                error: true,
                order: g.order,
                choice: g.choice,
                quota: 0,
                count: g.count,
                lunch: 0,
                orderGrouping: 0,
                orderGroupingLunch: 0
            });
        }
    });

    return {
        eventChoiceGroupByStatus: allChoicesZeroOrCount,
        event2nfGroupForOrgFilter: [], // handled later
        type2ActivityStatus: {}
    };
}



private _buildWorkshopGroups(
    ec: any,
    groupsWithAttendees: any[],
    groupMap: Record<string, any>,
    offeringsData: any[]
) {
    // build the workshops for under the admin grid
    // AI optimised on 20260508
    
    /*
     20260828 it is possle that status could list workshops that will not appear under the admin grid.
     if the cms does not have the x.yy then it will not be found to present
    */


    let tag: any;
    let allWorkshopChoicesToZero: any[] = [];
    let type2ActivityStatus: any = {};
    const orderChoiceHits: any = {};

    this.flattenedWorkshops = {}; // preserved side effect

   // console.log('aafffffffffffffffffffffffffffffffffff')
    offeringsData.forEach((slot: any) => {

        type2ActivityStatus[slot.order - 1] = [];

        (slot.choices || []).forEach((wk: any) => {

            const targetOrder = slot.order + "." + wk.order;

            tag = slot.session + ' - ' + (wk.name || "");

            const fTemp = {
                order: targetOrder,
                session: slot.session,
                workshop: wk.name
            };

            this.flattenedWorkshops[targetOrder] = fTemp;

            // 🔥 O(1) lookup
            const groupInner = groupMap[targetOrder] || {};

            const workshopsession = {
                error: false,
                order: targetOrder,
                wOffsetA: parseInt(slot.order, 10) - 1,
                wOffsetB: parseInt(wk.order, 10) - 1,
                choice: tag,
                quota: slot.quota,
                count: groupInner.count || 0,
                lunch: groupInner.lunch || 0,
                orderGrouping: groupInner.orderGrouping || 0,
                orderGroupingLunch: groupInner.orderGroupingLunch || 0,
                first: wk.first
            };

            orderChoiceHits[targetOrder] = true;

            allWorkshopChoicesToZero.push(workshopsession);

            type2ActivityStatus[workshopsession.wOffsetA].push(workshopsession);
        });
    });

    // handle orphaned t14 workshop data
    groupsWithAttendees.forEach((g: any) => {
        if (!orderChoiceHits[g.order]) {
            allWorkshopChoicesToZero.push({
                error: true,
                order: g.order,
                choice: g.choice,
                quota: 0,
                count: g.count,
                lunch: 0,
                orderGrouping: 0,
                orderGroupingLunch: 0
            });
        }
    });

    return {
        eventChoiceGroupByStatus: allWorkshopChoicesToZero,
        event2nfGroupForOrgFilter: JSON.parse(JSON.stringify(allWorkshopChoicesToZero)),
        type2ActivityStatus
    };
}

  
    zzeventRequest2nfGroupBy(ec:any, resultsData:any, ecOptions = {}) {
        //   console.log('eventRequest2nfGroupBy');
        // used to generate various values used on the admin UI
        // create an object where the keys = order (string for seminar/workshop, and the value is the choice items/text that 
        // match that key as an array
        // nb grpBy  generates an object, the for statement below generates the array we need for more processing 

        // 20211023

        // now 				
        // prepare the full outer array of offerings with count = 0
        // the actual data of non zero choices will be used to replace the 0
        // this is a form on outer join of all groups, to those groups with data


        // generate choices for view filter above  ui grid and the totals for the choices for an event for attendees and lunch
        // also used in report filters
        // 20190609 issue here that offerings may not match t14 choice orders (bad test data, hence solve)
        // how to resolve this in the view, how to append the orphans choiceOrder via group by?????			
        // merge offerings and t14 choices to produce single master list
        this.resultsData = resultsData;
        let groupsWithAttendees = resultsData.groups; // totals etc for inner data attendee count, lunch etc.
        let allChoicesZeroOrCount = [];
        let tag;
        let groupInner = <any>[];
        let orderChoiceHits:any = {};

        let offeringsData = JSON.parse(JSON.stringify(ec.offerings.data)); // we need a copy as we are going to possibly append

        if (ec.model_type === 'Seminar') { // outer generation, using innner if present

            allChoicesZeroOrCount = ec.offerings.data.map(function (item:any) { // for visible items

                let tt = item.tag || ""; // tag === choice in SQL
                if (tt.length > 0)
                    tag = item.tag; // provided in cms to overrule the 2 line default mode
                else {
                    //  limit this to first two items in the array or may become unwieldy 
                    //	tag = _.pluck(item.lines,'text').join(' - ');
                    //  tag = item.lines[0].text + ' - ' + item.lines[1].text || "";
                    tag = item.lines[0].text; //+ ' - ' + item.lines[1].text || "";
                    if (item.lines[1]) {
                        tag = tag + ' - ' + item.lines[1].text || "";
                    }
                }
                // count is an array, with one element, as order should be primary/unique
                // nb the == as string against integer
                groupInner = groupsWithAttendees.filter((g:any) => g.order == item.order)[0] || {}; // find the only relevant inner object
                /*
                groupInner = _(groupsWithAttendees).filter(function(g) {
                    return g.order == item.order;
                }).value()[0] || {}; // find the only relevant inner object
                */

                // item is an outer value
                orderChoiceHits[item.order] = true; // 20190612
                return { // from this element from this mapping function
                    "error": false,
                    "order": item.order,
                    "choice": tag,
                    "quota": item.quota,
                    "count": groupInner.count || 0,
                    "lunch": groupInner.lunch || 0,
                    "orderGrouping": groupInner.orderGrouping || 0,
                    "orderGroupingLunch": groupInner.orderGroupingLunch || 0
                };
            }); // seminars offerings.data.map

            // the offerings.data master list has been processed however it is possible that t14 has a choiceOrder/Choice text
            // that is not in offerings, do not let this become an orphaned data record situation.


            (groupsWithAttendees).map(function (g:any) {
                if (!orderChoiceHits[g.order]) { //20190612 fixing issue of missing choices
                    allChoicesZeroOrCount.push({ // from this element from this mapping function
                        "error": true,  // NB for ui feedback
                        "order": g.order,
                        "choice": g.choice,
                        "quota": 0,
                        "count": g.count,
                        "lunch": 0,
                        "orderGrouping": 0,
                        "orderGroupingLunch": 0
                    })
                }
            })

            this.eventChoiceGroupByStatus = allChoicesZeroOrCount; // groups used bottom of view status;
            //  20240610 see below     this.event2nfGroupForOrgFilter = JSON.parse(JSON.stringify(allChoicesZeroOrCount)); // = angular.copy 

            //    this.gridOptions.columnDefs[1].editDropdownOptionsArray = this.choiceDropdownValues; // wire to the grid ui combo array
        } else
            if (ec.model_type === 'Workshop') {
                // more complexity with order in two parts i.e. session order with child workshop order

                let workshopsession;
                let allWorkshopChoicesToZero:any = [];
                let targetOrder:any;
                let fTemp;
                let type2ActivityStatus:any = {};
                this.flattenedWorkshops  = {}; // used in ui-grid choice change for workshops

                // array of sessions containing array of workshops !!!! have switch session/workshop terms ? be careful semantics

                offeringsData.map((slot:any) => { // for visible items
                    type2ActivityStatus[slot.order - 1] = []; // used on admin UI for status and css ui class
                    // now iterate the workshops array
                    // item is a session in the workshop slot / location /date

                    slot.choices.map((wk:any) => { // outer generation

                        targetOrder = slot.order + "." + wk.order;
                        tag = slot.session + ' - ' + wk.name || ""; // ' - ' is important for matching

                        fTemp = {
                            "order": targetOrder,
                            "session": slot.session,
                            "workshop": wk.name
                        };
                        // cache a hash of the order keys for edits
                        this.flattenedWorkshops[targetOrder] = fTemp; // used in ui-grid choice change for workshops

                        groupInner = groupsWithAttendees.filter( (g:any) => {
                            return g.order === targetOrder;
                        })[0] || {}; // find the only relevant inner object

                        workshopsession = {
                            "error": false, // NB for ui feedback
                            "order": slot.order + "." + wk.order,
                            "wOffsetA": parseInt(slot.order, 10) - 1,    // 20201102
                            "wOffsetB": parseInt(wk.order, 10) - 1,      // 20201102
                            "choice": tag,
                            "quota": slot.quota,
                            "count": groupInner.count || 0,
                            "lunch": groupInner.lunch || 0,
                            "orderGrouping": groupInner.orderGrouping || 0,
                            "orderGroupingLunch": groupInner.orderGroupingLunch || 0,
                            "first": wk.first
                        };

                        orderChoiceHits[workshopsession.order] = true; // 20190612

                        // push objects to two separate arrays for use on the form
                        allWorkshopChoicesToZero.push(workshopsession); // part of bottom totals
                        //                        this.choiceDropdownValues.push(uiGridDropDownValue);

                        // 20211023
                        // ISSUE reactive version eventChoiceGroupByStatus made sense both types in ngv1 but 
                        // here putting in a header group per workshop before iterating the activities on the UI
                        // so old g variable mappings do not work
                        type2ActivityStatus[workshopsession.wOffsetA].push(workshopsession);
                        /*
    this.eventChoiceGroupByStatus.map(item => {
        console.log(item.wOffsetB)
        this.type2ActivityStatus[item.wOffsetA].push(item)
   
     });
console.log(this.type2ActivityStatus);
*/
                        //    this.set_eventChoiceGroupByStatus_FA(this.ec.model_type, this.eventChoiceGroupByStatus); // independent of cmsForm, must sync back

                    });
                }); // workshops offerings.data.map

                // the offerings.data master list has been processed however it is possible that t14 has a choiceOrder/Choice text
                // that is not in offerings, do not let this become an orphaned data record situation.

                (groupsWithAttendees).map( (g:any) => { // insert missing choices i.e. no data but needed for UI OUTER JOIN 

                    if (!orderChoiceHits[g.order]) { //20190612 fixing issue of missing choices
                        allWorkshopChoicesToZero.push({ // from this element from this mapping function
                            "error": true, // NB for ui feedback
                            "order": g.order,
                            "choice": g.choice,
                            "quota": 0,
                            "count": g.count,
                            "lunch": 0,
                            "orderGrouping": 0,
                            "orderGroupingLunch": 0
                        })
                    }
                })

                this.eventChoiceGroupByStatus = allWorkshopChoicesToZero;
                this.event2nfGroupForOrgFilter = JSON.parse(JSON.stringify(allWorkshopChoicesToZero));
                this.type2ActivityStatus = type2ActivityStatus;
                //  this.gridOptions.columnDefs[1].editDropdownOpt[ionsArray = this.choiceDropdownValues; // wire to the grid ui combo array
            } else { // unknown model type
                this.eventChoiceGroupByStatus = [];
                this.event2nfGroupForOrgFilter = [];
                this.type2ActivityStatus = {};
            }
        //			this.gridOptions.columnDefs[1].editDropdownOptionsArray = this.choiceDropdownValues; // wire to the grid ui combo array
        //  20240610 see below   this.event2nfGroupForOrgFilter.unshift({ "order": -1, "choice": "All", "dn": "All" });
        // 20170606 non-zero count status for the view combo above the ui-grid 
        // nonZeroChoiceGroups is used by the admin view filter
        // eventChoiceGroupStatistics is used to show all choices 
        this.formMeta0.underQuotaDisabledChoiceFound = false;
        this.nonZeroChoiceGroups = this.eventChoiceGroupByStatus
            .filter( (item:any) => {
                item.dn = item.order + " - " + item.choice; // needed for nicer presentation
                item.status = this.choiceFeedbackStatus(ec, item, offeringsData) // for quota status							
                return (item.count > 0) ? true : false;
            });

        //console.log('this.nonZeroChoiceGroups', this.nonZeroChoiceGroups)         

        this.event2nfGroupForOrgFilter = this.nonZeroChoiceGroups.slice(); // must be a copy	// pass in the non-zero choices for report filtering		 
        let xx  = { "order": -1, "choice": "All", "dn": "All" }
        this.event2nfGroupForOrgFilter.unshift(xx);
        this.belowTableGrid()
        //   console.log('eventRequest2nfGroupBy end  cascading ****** *************')
    } // eventRequest2nfGroupBy


    belowTableGrid() {
        this.groupByTotalsLoaded_source$.next({
            nonZeroChoiceGroups: this.nonZeroChoiceGroups,
            eventChoiceGroupByStatus: this.eventChoiceGroupByStatus,
            event2nfGroupForOrgFilter: this.event2nfGroupForOrgFilter,
            type2ActivityStatus: this.type2ActivityStatus // 20211023 for new admin UI reactive at the bottom WORKSHOPS only  
        });
        //this.uiAdminValueChangesOfferings()
    }

    choiceFeedbackStatus(ec:any, choiceItem:any, offeringsData = null) {
        //	console.log('choiceFeedbackStatus')
        //20181212  DIFFERENT CODE TO status
        // work out if the choice is enabled or disabled, if disabled set to amber if count < quota
        // 20190110 almost similar in status.controller,

        let data = offeringsData || ec.offerings.data;  // offerings data will have x.99 = Not Attending
        let model_type = ec.model_type;
        let gorder = choiceItem.order;
        let gcount = choiceItem.count;
        let order;
        let suborderSTR:any;
        let suborder;
        let quota = 0;
        let wkshop;
        let result = true;
        let withinDateWindow = true;

        // console.log('is this working correctly all paths');              

        if (choiceItem) { // data[order].choices array must not have any blanks in the indices				
            if (choiceItem.error) {// 20160612
                return "choiceDisabled"; // immediate decision as t14 entry but not in offerings
            }

            if (model_type == "Workshop") { // workshop	
                // have to ensure the order integer -1 matches the array offset
                order = parseInt(gorder.split('.')[0]) - 1;
                suborderSTR = (gorder.split('.')[1]); // starts at 01, 02..09, 10..19 etc
                suborder = parseInt(gorder.split('.')[1]) - 1;
                // workshops may not be all present in the array
                // wkshop = _.find(data[order].choices, function(obj) { return obj.order == suborderSTR; });
                wkshop = data[order].choices.find( (obj:any) => { return obj.order == suborderSTR; });
                result = result && wkshop.visible; //  &&  data[order].hidden == false; // data[i] level
                quota = wkshop.quota;
            }
            else {	 // Seminar
                order = parseInt(gorder, 10) - 1;
                // quota = data[order].quota;
                quota = choiceItem.quota;
            }

            if (data[order].displayTill) {
                withinDateWindow = (new Date().getTime() < new Date(data[order].displayTill).getTime());
            }
            result = result && withinDateWindow && data[order].visible && data[order].hidden === false; // data[i] level
            if (result) {
                return "choiceEnabled";
            }
            else { // its disabled to clients as some disable criteria met state i.e. not selectable
                if ((quota > -1 && gcount >= quota) || data[order].hidden === true || !withinDateWindow) {
                    choiceItem.quotaExceeded = true;
                    return "choiceDisabled";
                }
                else {
                    choiceItem.quotaExceeded = false;
                    ec.underQuotaDisabledChoiceFound = true;
                    return "choiceDisabledUnderQuota";
                }
            }
        }
        return false;
    }

    event2nfGroupByOrganisations(options:any, choiceOrder = undefined) {
        // called when an event is selected to produce group totals organisations
        if (choiceOrder) { // is the a choice filter rather than all the data for all choices			 
            options['choiceOrder'] = choiceOrder;
        }
        this.secureAPIService.getGroupByOrganisations(options).pipe(take(1))
            .subscribe({
                next: dataResult => {
                    //         console.log('event2nfGroupByOrganisations');
                    this.groupByTotalsOrganisatonsLoaded_source$.next(dataResult);
                },
                error: (error: any) => {
                    console.log(error);
                }
            });
    } // event2nfGroupByOrganisations

    triggerEventAttendesCount() {
        this.eventAttendesCount_source$.next({ delta: Date.now() })
    }

}
