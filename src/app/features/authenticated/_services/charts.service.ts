import { Injectable, inject,  NgZone} from '@angular/core';
import { take, map } from 'rxjs/operators';
 
import { Observable } from 'rxjs';
import { SecureAPIService } from '../../../core/services/secure-api.service';

@Injectable()
export class ChartsService {

  state = { header: {} };

  chartType = "bar" // bar | scatter | contour see https://plotly.com/javascript/graphing-multiple-chart-types/

  private ngZone = inject(NgZone)

  private secureAPIService = inject(SecureAPIService)

  private singletonGuard = inject(ChartsService, { skipSelf: true, optional: true, });

  constructor() {

    if (this.singletonGuard) {
      throw new Error('ReportsService is already loaded')
    }

  }

  private selectorOptions() {
    return {
      // buttons to change data at top left
      'buttons': [
        {
          'step': 'day',
          'count': 7,
          'label': '7d',
          'stepmode': 'backward'
        },

        {
          'step': 'day',
          'count': 14,
          'label': '14d',
          'stepmode': 'backward'
        },
        /* triggers 1m also?
            {
              "step": "week",
              "count": 1,
              "label": "1w",
              "stepmode": "backward"
            },
        */
        {
          'step': 'month',
          'count': 1,
          'label': '1m',
          'stepmode': 'backward'
        },
        {
          'step': 'month',
          'count': 3,
          'label': '3m',
          'stepmode': 'backward'
        },
        /*
            {
              "step": "year",
              "count": 1,
              "label": "YTD",
              "stepmode": "todate"
            },
            {
              "step": "year",
              "count": 1,
              "label": "1y",
              "stepmode": "backward"
            },
        */
        {
          'step': 'all',
          'label': 'all',
        }
      ]
    };
  }


  private layoutOptions() {   // plotly chart configuration // updated 20260420 to 3.5.0, so
    return {
     type: 'bar',
    //  width: 0.5, with of chart not the bars inside
   // width:  0.1,
    //  title: 'Time series with range slider and selectors',
         title: { text: 'Title goes here'} ,
      // 	margin: { t: 0 },
      // 	margin: { t: 0 },
      xaxis: {
       //  barPercentage: 0.1,
        rangeselector: this.selectorOptions(), // a copy per chart
        rangeslider: {},
        'tickformat': '%d/%m/%y'  // https://community.plot.ly/t/how-to-make-the-messy-date-ticks-organized/7477/3

        // 	range : [  		new Date(2019, 08, 1).getTime(),
        // 					new Date(2019, 09, 31).getTime()]
        
      },
      yaxis: {
    
                 //   ticks: 'outside',
                        tick0: 0, // 20260420 to ensure integers only on the yaxis
                         dtick: 1, // integer increment
                      //  ticklen: 8,
                      //  tickwidth: 4,
      }
    };
  }

  private preparePlotData(rawData: any) { // rawData is an array cointaining all the choices / or daily totals for global
    const traces = [];

    const idx = 0;
    // put tuple x and y into separate arrays
    const tracesHistory: any = {};
    const rdLen = rawData.length;
    let i;

    let choiceOrder;
    for (i = 0; i < rdLen; i++) { // a trace per choice essentially the line
      // rawData may not be ordered so order in place here, if ordered milliseconds saves on array processing

      choiceOrder = tracesHistory[rawData[i].choiceOrder];
      if (choiceOrder) {  // met this choice before so has been initialised
        choiceOrder.trace.x.push(rawData[i].DateOnly);
        choiceOrder.trace.y.push(rawData[i].dailyCount);
      } else {
        tracesHistory[rawData[i].choiceOrder] = { trace: { 'name': rawData[i].choiceOrder, 'type': 'scatter', x: [], y: [] } };

        // record the first of this trace
        const trace = tracesHistory[rawData[i].choiceOrder].trace;
        trace.x.push(rawData[i].DateOnly);
        trace.y.push(rawData[i].dailyCount);
      }


    } // for

    // now need to put each choiceOder trace into the set of traces

    const orderedKeys: any = {};
    Object.keys(tracesHistory).sort().forEach(function (key) {
      orderedKeys[key] = tracesHistory[key];
    });

    for (const key in orderedKeys) {
      // check if the property/key is defined in the object itself, not in parent
      if (orderedKeys.hasOwnProperty(key)) {

        // set the type

        //  tracesHistory[key].trace.type = "scatter";
        tracesHistory[key].trace.type = this.chartType;

        traces.push(tracesHistory[key].trace);
      }
    }

    return traces;
  }


  getEventTrace(options: any): Observable<any> { // called to generate the chart


    return this.secureAPIService.getEventTrace(options.data).pipe(take(1),
      map((response: Object) => {

       let layout
       let traces

        this.ngZone.runOutsideAngular(() => {
            /* 202060820
            Run Outside Angular Zone: Generating PDFs can be CPU-intensive. Wrap this logic in this.ngZone.runOutsideAngular(() => { ... }) to prevent unnecessary change detection cycles.
            */
 
        layout = this.layoutOptions();
 
        if (options.data.eventId > 0) {
          //layout.title = 'event: ' + options.data.eventId;
           layout.title =  { text: 'event: ' + options.data.eventId }
        }
        else {
          
       //   layout.title = 'All Events - submit';
          layout.title =  { text: 'All Events - submit'}
        }

        // const traces = this.preparePlotData(response['data']);
         traces = this.preparePlotData(response);
        // 	 var traces = preparePlotData(e184);

     })

return { layout: layout, traces: traces };
        
      })
    );


  }


  /*
            var layout = layoutOptions();
          layout.title = "event: " + options.data.eventId;

             var traces = preparePlotData(response.data);
        //	 var traces = preparePlotData(e184);
          deferred.resolve({ layout : layout, traces :traces } ); // the error message



      // delayPopup(true);

      // $rootScope.isGettingData = true; // isRouteLoading hides the entire view
      $http.post('/api/v3/admin/reports/statisticsChart', options.data)
        .then(function (response) {
          const layout = layoutOptions();
          layout.title = 'event: ' + options.data.eventId;

          const traces = this.preparePlotData(response.data);
          // 	 var traces = preparePlotData(e184);
          deferred.resolve({ layout: layout, traces: traces }); // the error message
        }, function (response) {
          deferred.reject(response.data); // the error message
        });
      return deferred.promise;
      */



}
/*
function inject(SecureAPIService: typeof SecureAPIService) {
  throw new Error('Function not implemented.');
}

*/
