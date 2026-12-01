 
// common tags for search: xycu3kg8j3
 
import { SelectionModel } from '@angular/cdk/collections';
import { AfterViewInit, Component, OnDestroy, OnInit, ViewChild, inject, ChangeDetectionStrategy } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';

 
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { Subscription } from 'rxjs';
import { skip, take } from 'rxjs/operators';

 
 
import { MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { FormBuilder, FormGroup } from '@angular/forms';
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatSelectModule } from "@angular/material/select";
import { ReactiveFormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { FormsModule, NgForm } from '@angular/forms';
import { MatCheckboxModule } from "@angular/material/checkbox";
 
import { MatInputModule } from '@angular/material/input';
import { ECUtilityService } from '../../_services/ec/ecUtility.service';
import { DateTimePickerComponent } from '../../../../shared/components/datetimepicker/datetimepicker';
import { ECSearchService } from '../../_services/ec/ecSearch.service';
import { ECSearchStoreService } from '../../_services/ec/ecSearch.store.service';

export interface ECSearchElement { // returned object
  name: string;
  model_type: string;
  paymentRequired: string;
  eventStatus: string;
  available: string;
  active: string;
  archived: string;
  eventId: string;
}

@Component({
  standalone: true,
  selector: 'event-search-secure',
  templateUrl: './event-search-secure.html',
  styleUrls: ['./event-search-secure.scss'],

  providers: [ // https://material.angular.io/components/datepicker/examples Datepicker with different locale
    // The locale would typically be provided on the root module of your application. We do it at
    // the component level here, due to limitations of our example generation script.
    { provide: MAT_DATE_LOCALE, useValue: 'en-GB' },

    // `MomentDateAdapter` and `MAT_MOMENT_DATE_FORMATS` can be automatically provided by importing
    // `MatMomentDateModule` in your applications root module. We provide it at the component level
    // here, due to limitations of our example generation script.
  //  { provide: DateAdapter, useClass: MomentDateAdapter, deps: [MAT_DATE_LOCALE] },
  //  { provide: MAT_DATE_FORMATS, useValue: MAT_MOMENT_DATE_FORMATS },
ECSearchService

  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    MatPaginator, MatDialogModule,  MatIconModule, MatSelectModule,
    MatTableModule, FormsModule, 
    ReactiveFormsModule, MatFormFieldModule,  MatCheckboxModule,
    DateTimePickerComponent, MatInputModule
 
],

})

export class EventSearchSecure implements OnInit, AfterViewInit, OnDestroy {
 
  // https://www.thecodecampus.de/blog/angular-viewchild-static-property-in-ng8/
  // reference to fields that we want to watch for changes to update the relevant store
  /*
  @ViewChild('criteriaName', { static: true, read: ElementRef }) criteriaNameI: ElementRef;
  @ViewChild('criteriaEventId', { static: false, read: ElementRef }) criteriaEventIdI: ElementRef;

  @ViewChild('criteriaStartDate', { static: false, read: ElementRef }) criteriaStartDateI: ElementRef;
  @ViewChild('criteriaFinishDate', { static: false, read: ElementRef }) criteriaFinishDateI: ElementRef;
*/
 
  actualPaginator!: MatPaginator; // late binding needs to be done this way
  eventSearchFormFG!: any  ;
  @ViewChild(MatPaginator, { static: false })
  set paginator(value: MatPaginator) {
    this.actualPaginator = value;
  if (value) { // 20260913 now the filters report subset correctly
    this.actualPaginator = value;
    // CRITICAL: Link the paginator to the MatTableDataSource here
    this.dataSource.paginator = this.actualPaginator;
  }

  }
 
  totalRecords = 1;

  date2!: Date;
  subs: Subscription[] = [];

  // grid order, appears to ignore the html placing
  // displayedColumns: string[] = ['name', 'eventId', 'model_type', 'eventStatus', 'paymentRequired', 'available', 'active', 'archived'];
  displayedColumns: string[] = ['name', 'eventId', 'model_type', 'eventStatus', 'paymentRequired'];
  selection = new SelectionModel<ECSearchElement>(true, []);
  dataSource: any = new MatTableDataSource<ECSearchElement>();

  selectedRowIdentifier = -1;
  selectedRowName = '';
  searchState:any = {};
  searchCriteria: any = {};


  searchSorting = { name: 'asc' };
  //searchPages = { p: 1, n: 10 };

  results!: Object;
  searchResults$: any;

  subscription: any;
  public eventConfiguation: any;
  searchCriteriaDirty!: boolean;
  eventStatus_options: Array<any> = [];

  //: FormGroup

  dataReady = false;

  private ecSearchService = inject(ECSearchService)
  private ecSearchStoreService = inject(ECSearchStoreService) // technical debt later is it still needed

  public ecUtilityService = inject(ECUtilityService)
  private dialogRef = inject(MatDialogRef<EventSearchSecure>)
  private fb = inject(FormBuilder)

  constructor(

  ) {
    //console.log('legacy [(ngModel)] on component + watchfield')
    // this.attachedSubjects = this.ecSearchService.attachSubjects();
    // console.log('attachedSubjects: ', this.attachedSubjects);

    // this.ecSearchService.search(this.searchCriteria$, this.searchSorting$)

    //  this.ecSearchService.defaultInputs();

    // Subscribe to any changes in the state (a new state object is created every
    // time setState() is called).

    // detect criteria change and enable the requery button

    // this.searchCriteria = this.ecSearchService.initialise(); // for this component this line first

    this.eventSearchFormFG = this.ecSearchService.searchForm()
    this.ecSearchService.initialise(); // for this component this line first
    this.searchCriteria = this.ecSearchService.searchCriteria;

    // console.log(this.searchCriteria);

    //  this.watch_filter();
    //  this.watch_selected();
    this.watch_paginator();
    this.watch_dataSourceRefreshed();
  } // constructor

  ngOnInit() {
  }

  ngAfterViewInit(): void {
    // console.log('ngAfterViewInit');
    // these must go here as values undefined before this

    //  this.cdr.detectChanges();
    // this.dataSource.paginator = this.paginator;

    // setTimeout(() => this.dataSource.paginator = this.paginator);


    setTimeout(() => {
      this.dataSource.paginator = this.actualPaginator; // this resets to the directive inputs each time, which may not be the stored values
      this.eventStatus_options = this.ecUtilityService.eventStatus_optionsSearch(); // the choices 

      /*
            this.eventStatus_options.unshift( {
                                                value: 'all',
                                                label: 'All',
                                                fb: 'text-primary fw900'
                                            })
      
           */


      this.actualPaginator.pageIndex = this.ecSearchService.searchCriteria.pages.p - 1;
      this.actualPaginator.pageSize = this.ecSearchService.searchCriteria.pages.n;
    });
  }

  clearField(key: any, v: any) {
    alert('fix to signal')
  //  this.eventSearchFormFG.get(key)?.setValue(v)
    // the form watch will catch the change via criteriaFormFGChange
    // this.reportsService.set_criteriaFormControl(key, v)
  }

  /*
  watch_filter() {
    this.subs.push( // detect ongoing changes after the load
      this.ecSearchStoreService.select('filters')
        .pipe(skip(1))
        .subscribe({
          next: (filters) => {
            //    console.log('filters n:', JSON.stringify(filters));
            this.searchCriteria.filters = filters;
            this.searchCriteriaDirty = true; // cannot go here as triggers on initialise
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
          next: (pages) => { // detect a pagination change and requery data immediately
            //  console.log('pages changed:', pages);
            this.searchCriteria.pages = pages;

            //   this.searchRequery();
            // CLIENT SIDE PAGING ONLY until requery button hit
            this.dataSource.paginator.pageSize = pages.n;
            this.dataSource.paginator.pageIndex = pages.p - 1;
          }
        }
        )
    );
  }
  /*
    watch_selected() {
      this.subs.push(
        this.ecSearchStoreService.select('selected')
          .pipe(take(1))
          .subscribe({
            next: (selected) => {
                if (selected && selected['eventId']) {
                    this.selectedRowIdentifier = selected['eventId']; // NB
                }
              }
          }
  
          )
      );
    }
    */

  watch_dataSourceRefreshed() {
    // watch for fresh data for the mat-table/grid
    this.searchResults$ = this.ecSearchService.getData()
      .subscribe({
        next: results => { // update the mat-table
          //    console.log('ecSearchService.getData() - mat-table data');
          //  this.results = results;
          this.totalRecords = results._metadata.totalRecords;
          this.dataSource.data = results.records; // return data structure specific
          this.dataReady = true;
        }
      }
      );
    this.subs.push(this.searchResults$);
  }
 
  ngOnDestroy() {
    // this.subscription.unsubscribe();
    this.subs.forEach(sub => sub.unsubscribe());
  }

  onSelectChange(key: any, event: any) {
    console.log(key);
    this.searchCriteria.filters[key] = event.value;

    if (key === 'eventStatus') {
      // map the newer eventStatus to the 3 legacy attributes as used by sql server side etc
      console.log('1 goes to 3');

      const older = this.ecUtilityService.eventStatus_SetSearch(event.value); // event.value = eventStatus from filter combo
      this.searchCriteria.filters = { ...this.searchCriteria.filters, ...older };
    }

    this.ecSearchStoreService.setState({
      filters: { ...this.searchCriteria.filters }// update the store with new object to force broadcast
    });

  }

  zzzzclearField(key: any, v: any) {
    this.searchCriteria.filters[key] = v;
    this.ecSearchStoreService.setState({
      filters: { ...this.searchCriteria.filters }// update the store with new object to force broadcast
    });
  }

  /*
  catchDateChange(key:any, event:any) {
    this.searchCriteria.filters[key] = event;

    if ( this.searchCriteria.filters.startDate && this.searchCriteria.filters.finishDate ) {
      if (this.searchCriteria.filters.finishDate.utc() > this.searchCriteria.filters.startDate.utc()) {
        const temp = this.searchCriteria.filters.startDate;
        this.searchCriteria.filters.startDate = this.searchCriteria.filters.finishDate;
        this.searchCriteria.filters.finishDate = temp;
       }   
    }
/ *
    // check for ordering issues
    if (this.searchCriteria.filters.finishDate && this.searchCriteria.filters.startDate > this.searchCriteria.filters.finishDate) {
      const temp = this.searchCriteria.filters.startDate;
      this.searchCriteria.filters.startDate = this.searchCriteria.filters.finishDate;
      this.searchCriteria.filters.finishDate = temp;
    }
* /
    // ZULU Times so 1/10/2020 is 30/9/2020 23:00

    console.log('catchDateChange ');
    this.ecSearchStoreService.setState({
      filters: { ...this.searchCriteria.filters }// update the store with new object to force broadcast
    });
  }
  */
  /*
    onChangeCriteria(f) {
      console.log(f, this.searchCriteria.filters[f]);
  
      this.searchCriteriaDirty = true; // must be here, as tiggers on initialise => moved;  to select; subscribe;
      this.ecSearchStoreService.setState({
        filters: { ...this.searchCriteria.filters }// update the store with new object to force broadcast
      });
    }
  */
  selectRow(row: any) { // select a row, but not passed back yet, see selectDialogChoice()
    //  console.log(row);
    this.selection.clear();
    this.selectedRowIdentifier = row.eventId;  // unique identifier
    this.selectedRowName = row.name;
    this.selection.toggle(row);
  }

  selectRowDoubleClick(row: any) { // select a row, but not passed back yet, see selectDialogChoice()
    //  console.log(row);
    this.selection.clear();
    this.selectedRowIdentifier = row.eventId;  // unique identifier
    this.selection.toggle(row);
   // this.selectDialogChoice();
    this.dialogRef.close(this.selection.selected[0]);
  }

  selectDialogChoice() { // pass an event back to the caller
     this.dialogRef.close(this.selection.selected[0]);
     /*
    this.ecSearchStoreService.setState({
      selected: this.selection.selected[0]
    });
    */
  }

  searchRequery() {
    this.selectedRowIdentifier = -1;
    this.selectedRowName = '';
    this.searchCriteriaDirty = false;
    this.ecSearchService.requery();
  }

  reset() {

    this.selectedRowIdentifier = -1;
    this.selectedRowName = '';

    this.searchCriteriaDirty = false;
    this.ecSearchService.reset_searchFormFG()
    this.ecSearchStoreService.reset() // resets pagation
    this.ecSearchService.requery();


    return
    this.ecSearchStoreService.reset() // trivally ensure requery is not red
      .pipe(take(1))
      .subscribe({
        next: (v) => {
          this.searchCriteriaDirty = false;
          this.ecSearchService.requery();
        }
      }
      );
  }

  public paginatorClick(event?: any) {
    //  console.log(event);
    this.ecSearchStoreService.setState({
      pages: { p: event.pageIndex + 1, n: event.pageSize }
    });

    // keep it client side???

    // rxjs from the store  this.searchRequery({ p: event.pageIndex + 1, n: event.pageSize });
  }

}
