import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  EnvironmentInjector,
  ViewContainerRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { DOCUMENT, DatePipe } from '@angular/common';
import { rxResource, takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { MatIcon } from '@angular/material/icon';
 
import { debounceTime, distinctUntilChanged, filter, skip } from 'rxjs/operators';

//import { NotificationService } from '../../../shared/services/notification/notification.service';

 
 
 
 
import { DATA_HIDDEN, DAY_SINCE, DAYS_SINCE, NO_DATA_AVAILABLE } from '../../../shared/constants/constants';
 
import { PurgeListComponent } from '../utility-children/purge-list/purgeList';
import { EventChartComponent } from './event-chart';
import { EventChoicesResponse, EventChoiceStatus, ServerInfoResponse } from '../../../core/models/status.model';
import { StatusService } from '../_services/status.service';
import { MultipleClassesPipe } from '../../../shared/pipes/multiple-classes-pipe';
import { WorkspaceViewComponent } from '../../../shared/components/workspace-view/workspace-view';
import { NotificationService } from '../../../core/services/notify/notification.service';
import { TenantService } from '../../../core/http/tenant.service';
import { HttpCacheService } from '../../../core/interceptors/http-cache.service';
import { ECSearchService } from '../_services/ec/ecSearch.service';
import { ECUtilityService } from '../_services/ec/ecUtility.service';
import { ChartsService } from '../_services/charts.service';

 

const STICKY_NAV_OFFSET = 72; // sticky nav height * 2

@Component({
  selector: 'status',
  // NB these classes maintain responsive scrolling
  host: { class: 'd-flex flex-column overflow-hidden h-100' },
  templateUrl: 'status.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatIcon,
    DatePipe,
    MultipleClassesPipe,
    EventChartComponent,
    WorkspaceViewComponent,
 //   PurgeListComponent
],
providers: [StatusService, ECSearchService, ECUtilityService, ChartsService]
})
export class StatusComponent {
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly envInjector = inject(EnvironmentInjector);
  private readonly vcRef = inject(ViewContainerRef);
// private readonly notifications = inject(NotificationService);
  private readonly statusService = inject(StatusService);
  
  private readonly ecSearch = inject(ECSearchService);
  private readonly ecUtility = inject(ECUtilityService);
 // private readonly cmsFormData = inject(CmsFormDataService);
 
   private readonly cache = inject(HttpCacheService);
  private notificationService = inject(NotificationService);
   private tenantService = inject(TenantService);

  // ---- static template values -------------------------------------------------
  protected readonly noDataAvailable = NO_DATA_AVAILABLE;
  protected readonly dataHidden = DATA_HIDDEN;
  protected readonly daysSince = DAYS_SINCE;
  protected readonly daySince = DAY_SINCE;
  /** days idle before the per-choice details are hidden */
  protected readonly dayCountMax = 49;
 
 // protected readonly version: string = this.appInit.appConfig['version']; // from package.json

  // ---- data (existing services wrapped, not modified) -------------------------
  protected readonly choices = rxResource<EventChoicesResponse, void>({
    stream: () => this.statusService.requery1Choices(),
  });

  /** Server info is only requested once choices have loaded, and again after each refresh. */
  protected readonly serverInfo = rxResource<ServerInfoResponse, EventChoicesResponse | undefined>({
    params: () => (this.choices.hasValue() ? this.choices.value() : undefined),
    stream: () => this.statusService.requery3ServerInfo(),
  });

  protected readonly events = computed<EventChoiceStatus[]>(() =>
    this.choices.hasValue() ? this.choices.value().eventChoiceStatus : [],
  );
  protected readonly underQuotaDisabledChoiceFound = computed(
    () => this.choices.hasValue() && this.choices.value().underQuotaDisabledChoiceFound,
  );
  protected readonly serverStatus = computed(() =>
    this.serverInfo.hasValue() ? this.serverInfo.value().serverStatus : {},
  );
  /** Browser-local time at the moment the server info arrived. */
  protected readonly deviceTime = computed(() =>
    this.serverInfo.hasValue() ? this.formatDeviceTime(new Date()) : '',
  );

  // ---- filter -----------------------------------------------------------------
  protected readonly filterText = signal('');
  private readonly filterDebounced = toSignal(
    toObservable(this.filterText).pipe(debounceTime(200)),
    { initialValue: '' },
  );
  protected readonly filteredEvents = computed(() => {
    const needle = this.filterDebounced().toLowerCase();
    return this.events().filter((e) => `${e.eventId}${e.name}`.toLowerCase().includes(needle));
  });

  // ---- charts -----------------------------------------------------------------
  protected readonly showActivity = signal(false);
  protected readonly openCharts = signal<ReadonlySet<number>>(new Set());

  constructor() {
    // 20260509 allows admin user see validation errors on events.html
  //  this.appInit.appConfig['jsonIOavailable'] = true;

    inject(DestroyRef).onDestroy(() => this.cache.clear()); // reset http cache for the next component

    effect(() => {
      const err = this.choices.error();
      if (err) untracked(() => this.handleServerError(err));
    });

  console.log('REMOVED FOR NEW FG GROUP and preview related')
   /* 
    // A search-store selection cascades into the CMS preview dialog (see displayCMSPreview).
    this.ecSearchStore
      .select('selected')
      .pipe(
        skip(1),
        distinctUntilChanged(),
        filter((ec: any) => ec?.eventId !== undefined),
        takeUntilDestroyed(),
      )
      .subscribe((ec:any) => {
        const cmsForm = this.cmsFormData.set_CMSFormData(ec);
        this.ecUtility.displayCMSPreview(
          cmsForm,
          '/secure/status',
          { queryParams: {} },
          false,
          this.envInjector,
          this.vcRef,
        );
      });
      */
  }

  // ---- actions ----------------------------------------------------------------
  protected refresh(): void {
    this.choices.reload();
  }

  protected loadView(view: string, eventId?: number): void {
    void this.router.navigate(eventId ? [view, eventId] : [view]);
  }

  /** Caught by the search-store subscription in the constructor. */
  protected displayCMSPreview(eventId: number): void {
    this.ecSearch.getEvent({ eventId, target: 'CMSPreview' });
  }

  protected onFilterInput(e: Event): void {
    this.filterText.set((e.target as HTMLInputElement).value);
  }

  protected clearFilter(): void {
    this.filterText.set('');
  }

  protected toggleActivity(): void {
    this.showActivity.update((v) => !v);
  }

  protected hideCharts(): void {
    this.showActivity.set(false);
    this.openCharts.set(new Set());
  }

  protected toggleChart(eventId: number): void {
    this.openCharts.update((s) => {
      const next = new Set(s);
      next.delete(eventId) || next.add(eventId);
      return next;
    });
  }

  /** window.scroll rather than scrollIntoView: the latter jumped diagonally on ng21 (see original note). */
  protected scrollToActivity(): void {
    const el = this.document.querySelector<HTMLElement>('.scrollTogcw_1');
    if (el) {
      this.document.defaultView?.scroll({ top: el.offsetTop - STICKY_NAV_OFFSET, left: 0, behavior: 'smooth' });
    }
  }

  protected isDataHidden(e: EventChoiceStatus): boolean {
    return e.dayCount >= this.dayCountMax;
  }

  // ---- helpers ----------------------------------------------------------------
  private handleServerError(err: unknown): void {
    // 401 etc. are handled by the JwtInterceptor; no notification for 401
    const e = err as { status?: number; cause?: { status?: number } };
    if ((e?.status ?? e?.cause?.status) === 401) return;
    this.notificationService.warning('Error getting data!', { timeOut: 6000, positionClass: 'toast-top-left' });
  }

  private formatDeviceTime(d: Date): string {
    const date = d.toLocaleDateString('en-CA'); // yyyy-mm-dd
    const time = new Intl.DateTimeFormat('en-GB', { timeStyle: 'long' }).format(d);
    return `${date} ${time}`;
  }


  testToast(choice: string, styleType: 'success' | 'danger' | 'warning' | 'info' ): void {
    
    // Demonstration mapping showing how we leverage the generic config engine profiles
    if (styleType === 'danger') {
      this.notificationService.show({
        header: 'Security Warning',
        body: `Critical: Access restriction enforcement occurred while checking path channel: ${choice}`,
        type: 'danger',
        duration: 7000 // Keep warning open longer for full legibility
      });
    } else if (styleType === 'warning') {
      this.notificationService.show({
        header: 'System Sync In-Progress',
        body: `The configuration profile for target segment [${choice}] is currently updating. Please stand by.`,
        type: 'warning',
        duration: 14000
      });
    } else {
      // Standard simplified call syntax using internal default headers
      this.notificationService.show({
        body: `Successfully mapped workspace context onto path option: ${choice}`,
        type: styleType
      });
    }

 
  }





}
