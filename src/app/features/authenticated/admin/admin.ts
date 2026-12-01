import { CommonModule } from '@angular/common';
import { Component, computed, EnvironmentInjector, inject, OnInit, ViewContainerRef } from '@angular/core';
import { WorkspaceViewComponent } from '../../../shared/components/workspace-view/workspace-view';
import { EventContext } from '../_dialogs/event-search-secure/ec-search-resources/event-context.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { distinctUntilChanged, switchMap, tap } from 'rxjs';
import { ECSearchElement, ECSearchResult, EventConfiguration } from '../_dialogs/event-search-secure/ec-search-resources/ec-search-result.model';
import { ECSearchDialogService } from '../_services/ec/ecSearchDialog.service';
import { ECUtilityService } from '../_services/ec/ecUtility.service';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { EventSearchSecure } from '../_dialogs/event-search-secure/event-search-secure';
import { SelectionModel } from '@angular/cdk/collections';


@Component({
  selector: 'app-admin',
  templateUrl: './admin.html',
  styleUrls: ['./admin.scss'],
  imports: [CommonModule, WorkspaceViewComponent],
  providers: [EventContext, ECUtilityService, ECSearchDialogService],
})
export class AdminComponent implements OnInit {


  private readonly route = inject(ActivatedRoute);
  private readonly eventContext = inject(EventContext);

  private envInjector = inject(EnvironmentInjector);
  vcRef = inject(ViewContainerRef);

  // Inject your real services here.
  private readonly ecUtilityService = inject(ECUtilityService);
  private readonly ecSearchDialogService = inject(ECSearchDialogService);


  // A single event is selected, so change the existing SelectionModel to:
  selection = new SelectionModel<ECSearchElement>(false, []);

  readonly currentEvent = this.eventContext.currentEvent;
  readonly loading = this.eventContext.loading;

  readonly modelType = computed(
    () => this.currentEvent()?.model_type ?? null
  );

  readonly eventName = computed(
    () => this.currentEvent()?.name ?? ''
  );

  constructor() {
    this.route.paramMap.pipe(
      // Ignore repeated identical IDs.
      distinctUntilChanged((a, b) => a.get('id') === b.get('id')),
      // Ignore routes without an ID; handle a create/new route separately if needed.
      // The filter is applied to the ID itself below.
      switchMap(params => {
        const id = params.get('id');
        return id ? [id] : [];
      }),
      takeUntilDestroyed()
    ).subscribe(id => {
      void this.loadCurrentEvent(id);
    });

  }

  ngOnInit(): void {
    console.log('AdminComponent initialized');
  }


  async loadCurrentEvent(id: string): Promise<void> {
    await this.eventContext.load(id, eventId => this.loadEventById(eventId));
  }

  private async loadEventById(id: string): Promise<EventConfiguration | null> {
    // Replace with your actual API call, for example:
    // return firstValueFrom(this.ecService.getEvent(id));
    throw new Error('Connect loadEventById() to your existing event API service.');
  }

  /** Use this when the dialog returns a search result. */
  async onSearchResult(result: { eventId: string } | undefined): Promise<void> {
    if (!result?.eventId) return; // cancellation leaves currentEvent unchanged
    await this.loadCurrentEvent(result.eventId);
  }

  /** Use this when you already have the complete configuration. */
  setCurrentEvent(event: EventConfiguration): void {
    this.eventContext.set(event);
  }

  clearCurrentEvent(): void {
    this.eventContext.clear();
  }

  search() {

    this.ecSearchDialogService
      .openDialog(this.envInjector, this.vcRef)
      .afterClosed()
      .pipe(tap((x: any) => {
        console.log(x)
      }))
      .subscribe((ec: any) => {
        if (!ec?.eventId) return; // undefined means cancel
        //void this.loadCurrentEvent(result.eventId);
        this.setViewValues(ec);
      });


  }

  setViewValues(ec: any) { // = weHaveAnEventToDisplay 
    console.log(ec)
  }




}