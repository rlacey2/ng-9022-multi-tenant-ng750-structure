import { Injectable, OnDestroy, inject } from '@angular/core';
import { Subscription, forkJoin } from 'rxjs';
 
import { map } from 'rxjs/operators';
import { SecureAPIService } from '../../../core/services/secure-api.service';
 

@Injectable()
export class StatusService implements OnDestroy {
  processing = false;
  serverStatus = {};
  // eventChoiceStatus: Array<Object> = [];
  underQuotaDisabledChoiceFound = false;
  subs: Subscription[] = [];

  private secureAPIService = inject(SecureAPIService)

  private singletonGuard = inject(StatusService, { skipSelf: true, optional: true, });

  constructor() {

    if (this.singletonGuard) {
      throw new Error('StatusService is already loaded')
    }
  }

  ngOnDestroy() {
    this.subs.forEach(sub => sub.unsubscribe());
  }

  choiceFeedbackStatusV2(choiceItem: any, model_type: any) {
    // 20190110 almost similar in admin.controller, but different structure

    // work out if the choice is enabled or disabled, if disabled set to amber if count < quota

    const data = []; // selectedE.offerings.data;

    const gorder = choiceItem.choiceOrder;
    const gcount = choiceItem.total;
    let order;
    let suborder;
    const quota = choiceItem.quota;
    let result = true;
    let withinDateWindow = true;

    if (choiceItem) {
      if (choiceItem.error) {// 20160612
        return 'choiceDisabled'; // immediate decision as t14 entry but not in offerings
      }

      if (model_type === 'Workshop') { // workshop
        order = parseInt(gorder.split('.')[0], 10) - 1;
        suborder = parseInt(gorder.split('.')[1], 10) - 1;

        // 	result = result && data[order].choices[suborder].visible; //  &&  data[order].hidden == false; // data[i] level
        // 	quota = data[order].choices[suborder].quota;
      } else {
        order = parseInt(gorder, 10) - 1;
        // 	 quota = data[order].quota;
      }

      if (choiceItem.displayTill) {
        withinDateWindow = (new Date().getTime() < new Date(choiceItem.displayTill).getTime());
      }

      result = result && withinDateWindow && choiceItem.publicVisible; // &&  data[order].hidden === false; // data[i] level

      if (result) {
        choiceItem.status = 'choiceEnabled';
        return 'choiceEnabled';
      } else { // its disabled to clients as some disable criteria met state i.e. not selectable

        if ((quota > -1 && gcount >= quota) || choiceItem.publicVisible || !withinDateWindow) {
          choiceItem.quotaExceeded = true;
          choiceItem.status = 'choiceDisabled';
          return 'choiceDisabled';
        } else {
          this.underQuotaDisabledChoiceFound = true;
          choiceItem.quotaExceeded = false;
          choiceItem.status = 'choiceDisabledUnderQuota';
          return 'choiceDisabledUnderQuota';
        }
      }
    }
    return false;
  }

  // 20240704 separated out 3 forkJoin to single to see if improved experience

  requery1Choices() {
    // console.log('requery');

    this.processing = true;

    return this.secureAPIService.getEventChoiceStatus()   // top dashboard

      .pipe(

        map(eventChoiceStatus => { // only runs if successful i.e 200

          this.underQuotaDisabledChoiceFound = false;

          // check each events choices/workshops and then the sub choices
          eventChoiceStatus.forEach((ev: any) => { // outer
            ev.statistics.forEach((item: any) => { //  inner
              item.status = this.choiceFeedbackStatusV2(item, ev.model_type); // for quota status
            }); // inner

          }); // outer

          return {
            eventChoiceStatus: eventChoiceStatus,
            underQuotaDisabledChoiceFound: this.underQuotaDisabledChoiceFound
          };
        }
        )

      )

  }

  requery2ToArchive() {

    return this.secureAPIService.getStatusArchivedWithData()  // archived or should be?
      .pipe(map(statusArchivedWD => {
        return {
          statusArchivedWithData: statusArchivedWD,
        };
      }))

  }

  requery3ServerInfo() {

    return this.secureAPIService.getServerInfo()   // server stats
      .pipe(map(serverS => {
        return {
          serverStatus: serverS
        };
      }))
  }

}
