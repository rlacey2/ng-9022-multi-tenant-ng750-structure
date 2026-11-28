 
// common tags for search: xycu3kg8j3

// https://www.bennadel.com/blog/3522-creating-a-simple-setstate-store-using-an-rxjs-behaviorsubject-in-angular-6-1-10.htm
/*
This is a store to hold state of the search popup filter values
20240613 most redundant now as state is in eventSearchFormFG, paging still used here
Unlike a simple service it is using observables/behavioussubject hence the state can be subscribed too by consumers
*/
// Import the core angular services.
import { BehaviorSubject, of, Subscription } from 'rxjs';
import { distinctUntilChanged } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { inject, Injectable, OnDestroy } from '@angular/core';
import { TenantService } from '../../../../core/http/tenant.service';
 

/*
export interface IFiltersItems {
    cId: string;
    name: string;
    model_type: string;
    paymentRequired: string;
    available: string;
    active: string;
    archived: string;
    startDate: string;
    finishDate: string;
}
*/
export interface IPagesItems {
    p: number;
    n: number;
}

export interface ISearchStore {
    selected: Object;  // the selected choice
  //  20240613 filters: IFiltersItems;
    pages: IPagesItems;
    sorts: Object;
}

@Injectable({ // > ng6 preferred way
    providedIn: 'root'  // move later to features module after authenication
})

// @Injectable()
export class ECSearchStoreService<StateType = any> implements OnDestroy {

    
    private stateSearchSubject: BehaviorSubject<ISearchStore>; // storing the state here
    subs: Subscription[] = [];

    //  initialize the simple store with the givne initial state value.

    private tenantService = inject(TenantService)
    constructor(
      
    ) {
        //   console.log('ECSearchStoreService->constructor()');

        const initialState = this.defaults();
        this.stateSearchSubject = new BehaviorSubject(initialState); // initial state


    } // constructor
    ngOnDestroy(): void {
        this.subs.forEach(sub => sub.unsubscribe());
    }


    defaults() { // this is in two/multiple services, refactor to a third config and inject where needed
        //   console.log('ECSearchStoreService->defaults()');
        return this.newMethod();
    }

    private newMethod() {
        return {
            selected: {},
        /* 20240613
            filters: {
                cId: this.appInit.cId, name: '', model_type: 'All', paymentRequired: '+1', active: '+1', available: '+1', archived: '0',
                startDate: null, finishDate: null, eventStatus: 'All'
            },
            */
            pages: { p: 1, n: 10 },
            sorts: {}
        };
    }

    reset() {
        //   console.log('ECSearchStoreService->reset()');
        this.stateSearchSubject.next(this.defaults());
        return of(1);
    }

    // ---
    // PUBLIC METHODS.
    // ---

    // Get the current state as a stream (will always emit the current state value as
    // the first item in the stream).
    public getState(): Observable<ISearchStore> { // clients subscribe to the function return and not the subject directly
        return (this.stateSearchSubject.pipe(distinctUntilChanged()));
    }

    // Get the current state snapshot.
    public getStateSnapshot(): ISearchStore {
        return (this.stateSearchSubject.getValue());
    }

    // Now return the given top-level state key as a stream (will always emit the current
    // key value as the first item in the stream).
    public selectPath(keyPath: string): Observable<Object> { // keyPath = 'a.b.c"
        const selectStream = this.stateSearchSubject.pipe(
            map(
                (state: ISearchStore) => {
                    //  return (state[keyPath]);
                    const steps = keyPath.split('.');
                    const len = steps.length;
                    let result:any = {};
                    let i = 0;
                    result = state;
                    while (i < len) {
                        result = result[steps[i]]; // walk to the correct target
                        i++;
                    }
                    return (result);
                }
            ),
            distinctUntilChanged()
        );
        return (selectStream);
    }

    public select<K extends keyof ISearchStore>(key: K): Observable<ISearchStore[K]> {
        const selectStream = this.stateSearchSubject.pipe(
            map(
                (state: ISearchStore) => {
                    //   console.log('store select state[key]' + state[key]);
                    return (state[key]);
                }
            ),
            distinctUntilChanged()
        );
        return (selectStream);
    }


   

    // Move the store to a new state by merging the given partial state into the
    // existing state (creating a new state object).
    // --
    // CAUTION: Partial<T> does not currently project against "undefined" values. This is
    // a known type safety issue in TypeScript.
    public setState(partialState: Partial<StateType>): void {
        //console.log('setState');
        const currentState = this.getStateSnapshot();
       // if (partialState['selected']['single_meta']) {
       // console.log(partialState['selected']['single_meta']['optional_fields'])
       // }
        const nextState = Object.assign({}, currentState, partialState);

       // console.log('ec nextState', nextState.selected['eventId'])
     //  if (nextState['selected']['single_meta']) {
     //   console.log(nextState['selected']['single_meta']['optional_fields'])
     //   }

    
        this.stateSearchSubject.next(nextState); // selected: is the current ec in the store
     //   console.log('EVENT STORE UPDATED')
    }
}
