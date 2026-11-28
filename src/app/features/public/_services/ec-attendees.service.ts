
import { Injectable } from '@angular/core';
//import { FEATURE_EFFECTS } from '@ngrx/effects/src/tokens';
//import { truncate } from 'fs';

@Injectable({
    providedIn: 'root'
})

export class ECAttendeesService {
    // ? offeringServices
    //  various data structures for presentation for seminars and workshop attendee selects/choices etc.

    // i.e. mapped and filtered to new structures where appropiate for UI logic
    // should be initialised once per event reset and then returned by methods to client components

    positionChoices = [];			    // the available attendee position = employment or role
    seminarChoices = <any>[];  			// choices to appear in the attendee select option

    // choicesToPickFrom = workshop choices to be made from by the attendee, its an OBJECT
    // each workshop parent order as an integer is the key into this object

    choicesToPickFrom: any = {};
    /*
this.choicesToPickFrom['1'][8] =	{ // first ['1'] is a integer order key 1..n not an array offset, [8] is the workshop sub choice
                                   "id": 2403, adminMode only
                                   "parentId": 5675,
                                   "order": "1.09",
                                   "session": "Morning",
                                   "workshop": "9.9999999999tudent Leadership in the Promotion of School Ethos"
                                   + other attributes to use in the mat-select mat-option
                                   }
           */
    // each workshop parent order as an integer is the key into this object
    choicesPickedShadow = <any>[];		// returned via method
    attendeeChoicesShadow = <any>[];

    publicHasChoices: any; 				// 20170816 used on the accordion class covered by totalUserChoices

    // 20200901
    visibleSessionSlots = <any>[]; // *ng For has no filters, so do it here rather than via pipe writing etc and cached result

    defaultDiacriticsRemovalap = [
        {
            'base': 'A',
            'letters': '\u0041\u24B6\uFF21\u00C0\u00C1\u00C2\u1EA6\u1EA4\u1EAA\u1EA8\u00C3\u0100\u0102\u1EB0\u1EAE\u1EB4\u1EB2\u0226\u01E0\u00C4\u01DE\u1EA2\u00C5\u01FA\u01CD\u0200\u0202\u1EA0\u1EAC\u1EB6\u1E00\u0104\u023A\u2C6F'
        }, {
            'base': 'AA',
            'letters': '\uA732'
        }, {
            'base': 'AE',
            'letters': '\u00C6\u01FC\u01E2'
        }, {
            'base': 'AO',
            'letters': '\uA734'
        }, {
            'base': 'AU',
            'letters': '\uA736'
        }, {
            'base': 'AV',
            'letters': '\uA738\uA73A'
        }, {
            'base': 'AY',
            'letters': '\uA73C'
        }, {
            'base': 'B',
            'letters': '\u0042\u24B7\uFF22\u1E02\u1E04\u1E06\u0243\u0182\u0181'
        }, {
            'base': 'C',
            'letters': '\u0043\u24B8\uFF23\u0106\u0108\u010A\u010C\u00C7\u1E08\u0187\u023B\uA73E'
        }, {
            'base': 'D',
            'letters': '\u0044\u24B9\uFF24\u1E0A\u010E\u1E0C\u1E10\u1E12\u1E0E\u0110\u018B\u018A\u0189\uA779'
        }, {
            'base': 'DZ',
            'letters': '\u01F1\u01C4'
        }, {
            'base': 'Dz',
            'letters': '\u01F2\u01C5'
        }, {
            'base': 'E',
            'letters': '\u0045\u24BA\uFF25\u00C8\u00C9\u00CA\u1EC0\u1EBE\u1EC4\u1EC2\u1EBC\u0112\u1E14\u1E16\u0114\u0116\u00CB\u1EBA\u011A\u0204\u0206\u1EB8\u1EC6\u0228\u1E1C\u0118\u1E18\u1E1A\u0190\u018E'
        }, {
            'base': 'F',
            'letters': '\u0046\u24BB\uFF26\u1E1E\u0191\uA77B'
        }, {
            'base': 'G',
            'letters': '\u0047\u24BC\uFF27\u01F4\u011C\u1E20\u011E\u0120\u01E6\u0122\u01E4\u0193\uA7A0\uA77D\uA77E'
        }, {
            'base': 'H',
            'letters': '\u0048\u24BD\uFF28\u0124\u1E22\u1E26\u021E\u1E24\u1E28\u1E2A\u0126\u2C67\u2C75\uA78D'
        }, {
            'base': 'I',
            'letters': '\u0049\u24BE\uFF29\u00CC\u00CD\u00CE\u0128\u012A\u012C\u0130\u00CF\u1E2E\u1EC8\u01CF\u0208\u020A\u1ECA\u012E\u1E2C\u0197'
        }, {
            'base': 'J',
            'letters': '\u004A\u24BF\uFF2A\u0134\u0248'
        }, {
            'base': 'K',
            'letters': '\u004B\u24C0\uFF2B\u1E30\u01E8\u1E32\u0136\u1E34\u0198\u2C69\uA740\uA742\uA744\uA7A2'
        }, {
            'base': 'L',
            'letters': '\u004C\u24C1\uFF2C\u013F\u0139\u013D\u1E36\u1E38\u013B\u1E3C\u1E3A\u0141\u023D\u2C62\u2C60\uA748\uA746\uA780'
        }, {
            'base': 'LJ',
            'letters': '\u01C7'
        }, {
            'base': 'Lj',
            'letters': '\u01C8'
        }, {
            'base': 'M',
            'letters': '\u004D\u24C2\uFF2D\u1E3E\u1E40\u1E42\u2C6E\u019C'
        }, {
            'base': 'N',
            'letters': '\u004E\u24C3\uFF2E\u01F8\u0143\u00D1\u1E44\u0147\u1E46\u0145\u1E4A\u1E48\u0220\u019D\uA790\uA7A4'
        }, {
            'base': 'NJ',
            'letters': '\u01CA'
        }, {
            'base': 'Nj',
            'letters': '\u01CB'
        }, {
            'base': 'O',
            'letters': '\u004F\u24C4\uFF2F\u00D2\u00D3\u00D4\u1ED2\u1ED0\u1ED6\u1ED4\u00D5\u1E4C\u022C\u1E4E\u014C\u1E50\u1E52\u014E\u022E\u0230\u00D6\u022A\u1ECE\u0150\u01D1\u020C\u020E\u01A0\u1EDC\u1EDA\u1EE0\u1EDE\u1EE2\u1ECC\u1ED8\u01EA\u01EC\u00D8\u01FE\u0186\u019F\uA74A\uA74C'
        }, {
            'base': 'OI',
            'letters': '\u01A2'
        }, {
            'base': 'OO',
            'letters': '\uA74E'
        }, {
            'base': 'OU',
            'letters': '\u0222'
        }, {
            'base': 'OE',
            'letters': '\u008C\u0152'
        }, {
            'base': 'oe',
            'letters': '\u009C\u0153'
        }, {
            'base': 'P',
            'letters': '\u0050\u24C5\uFF30\u1E54\u1E56\u01A4\u2C63\uA750\uA752\uA754'
        }, {
            'base': 'Q',
            'letters': '\u0051\u24C6\uFF31\uA756\uA758\u024A'
        }, {
            'base': 'R',
            'letters': '\u0052\u24C7\uFF32\u0154\u1E58\u0158\u0210\u0212\u1E5A\u1E5C\u0156\u1E5E\u024C\u2C64\uA75A\uA7A6\uA782'
        }, {
            'base': 'S',
            'letters': '\u0053\u24C8\uFF33\u1E9E\u015A\u1E64\u015C\u1E60\u0160\u1E66\u1E62\u1E68\u0218\u015E\u2C7E\uA7A8\uA784'
        }, {
            'base': 'T',
            'letters': '\u0054\u24C9\uFF34\u1E6A\u0164\u1E6C\u021A\u0162\u1E70\u1E6E\u0166\u01AC\u01AE\u023E\uA786'
        }, {
            'base': 'TZ',
            'letters': '\uA728'
        }, {
            'base': 'U',
            'letters': '\u0055\u24CA\uFF35\u00D9\u00DA\u00DB\u0168\u1E78\u016A\u1E7A\u016C\u00DC\u01DB\u01D7\u01D5\u01D9\u1EE6\u016E\u0170\u01D3\u0214\u0216\u01AF\u1EEA\u1EE8\u1EEE\u1EEC\u1EF0\u1EE4\u1E72\u0172\u1E76\u1E74\u0244'
        }, {
            'base': 'V',
            'letters': '\u0056\u24CB\uFF36\u1E7C\u1E7E\u01B2\uA75E\u0245'
        }, {
            'base': 'VY',
            'letters': '\uA760'
        }, {
            'base': 'W',
            'letters': '\u0057\u24CC\uFF37\u1E80\u1E82\u0174\u1E86\u1E84\u1E88\u2C72'
        }, {
            'base': 'X',
            'letters': '\u0058\u24CD\uFF38\u1E8A\u1E8C'
        }, {
            'base': 'Y',
            'letters': '\u0059\u24CE\uFF39\u1EF2\u00DD\u0176\u1EF8\u0232\u1E8E\u0178\u1EF6\u1EF4\u01B3\u024E\u1EFE'
        }, {
            'base': 'Z',
            'letters': '\u005A\u24CF\uFF3A\u0179\u1E90\u017B\u017D\u1E92\u1E94\u01B5\u0224\u2C7F\u2C6B\uA762'
        }, {
            'base': 'a',
            'letters': '\u0061\u24D0\uFF41\u1E9A\u00E0\u00E1\u00E2\u1EA7\u1EA5\u1EAB\u1EA9\u00E3\u0101\u0103\u1EB1\u1EAF\u1EB5\u1EB3\u0227\u01E1\u00E4\u01DF\u1EA3\u00E5\u01FB\u01CE\u0201\u0203\u1EA1\u1EAD\u1EB7\u1E01\u0105\u2C65\u0250'
        }, {
            'base': 'aa',
            'letters': '\uA733'
        }, {
            'base': 'ae',
            'letters': '\u00E6\u01FD\u01E3'
        }, {
            'base': 'ao',
            'letters': '\uA735'
        }, {
            'base': 'au',
            'letters': '\uA737'
        }, {
            'base': 'av',
            'letters': '\uA739\uA73B'
        }, {
            'base': 'ay',
            'letters': '\uA73D'
        }, {
            'base': 'b',
            'letters': '\u0062\u24D1\uFF42\u1E03\u1E05\u1E07\u0180\u0183\u0253'
        }, {
            'base': 'c',
            'letters': '\u0063\u24D2\uFF43\u0107\u0109\u010B\u010D\u00E7\u1E09\u0188\u023C\uA73F\u2184'
        }, {
            'base': 'd',
            'letters': '\u0064\u24D3\uFF44\u1E0B\u010F\u1E0D\u1E11\u1E13\u1E0F\u0111\u018C\u0256\u0257\uA77A'
        }, {
            'base': 'dz',
            'letters': '\u01F3\u01C6'
        }, {
            'base': 'e',
            'letters': '\u0065\u24D4\uFF45\u00E8\u00E9\u00EA\u1EC1\u1EBF\u1EC5\u1EC3\u1EBD\u0113\u1E15\u1E17\u0115\u0117\u00EB\u1EBB\u011B\u0205\u0207\u1EB9\u1EC7\u0229\u1E1D\u0119\u1E19\u1E1B\u0247\u025B\u01DD'
        }, {
            'base': 'f',
            'letters': '\u0066\u24D5\uFF46\u1E1F\u0192\uA77C'
        }, {
            'base': 'g',
            'letters': '\u0067\u24D6\uFF47\u01F5\u011D\u1E21\u011F\u0121\u01E7\u0123\u01E5\u0260\uA7A1\u1D79\uA77F'
        }, {
            'base': 'h',
            'letters': '\u0068\u24D7\uFF48\u0125\u1E23\u1E27\u021F\u1E25\u1E29\u1E2B\u1E96\u0127\u2C68\u2C76\u0265'
        }, {
            'base': 'hv',
            'letters': '\u0195'
        }, {
            'base': 'i',
            'letters': '\u0069\u24D8\uFF49\u00EC\u00ED\u00EE\u0129\u012B\u012D\u00EF\u1E2F\u1EC9\u01D0\u0209\u020B\u1ECB\u012F\u1E2D\u0268\u0131'
        }, {
            'base': 'j',
            'letters': '\u006A\u24D9\uFF4A\u0135\u01F0\u0249'
        }, {
            'base': 'k',
            'letters': '\u006B\u24DA\uFF4B\u1E31\u01E9\u1E33\u0137\u1E35\u0199\u2C6A\uA741\uA743\uA745\uA7A3'
        }, {
            'base': 'l',
            'letters': '\u006C\u24DB\uFF4C\u0140\u013A\u013E\u1E37\u1E39\u013C\u1E3D\u1E3B\u017F\u0142\u019A\u026B\u2C61\uA749\uA781\uA747'
        }, {
            'base': 'lj',
            'letters': '\u01C9'
        }, {
            'base': 'm',
            'letters': '\u006D\u24DC\uFF4D\u1E3F\u1E41\u1E43\u0271\u026F'
        }, {
            'base': 'n',
            'letters': '\u006E\u24DD\uFF4E\u01F9\u0144\u00F1\u1E45\u0148\u1E47\u0146\u1E4B\u1E49\u019E\u0272\u0149\uA791\uA7A5'
        }, {
            'base': 'nj',
            'letters': '\u01CC'
        }, {
            'base': 'o',
            'letters': '\u006F\u24DE\uFF4F\u00F2\u00F3\u00F4\u1ED3\u1ED1\u1ED7\u1ED5\u00F5\u1E4D\u022D\u1E4F\u014D\u1E51\u1E53\u014F\u022F\u0231\u00F6\u022B\u1ECF\u0151\u01D2\u020D\u020F\u01A1\u1EDD\u1EDB\u1EE1\u1EDF\u1EE3\u1ECD\u1ED9\u01EB\u01ED\u00F8\u01FF\u0254\uA74B\uA74D\u0275'
        }, {
            'base': 'oi',
            'letters': '\u01A3'
        }, {
            'base': 'ou',
            'letters': '\u0223'
        }, {
            'base': 'oo',
            'letters': '\uA74F'
        }, {
            'base': 'p',
            'letters': '\u0070\u24DF\uFF50\u1E55\u1E57\u01A5\u1D7D\uA751\uA753\uA755'
        }, {
            'base': 'q',
            'letters': '\u0071\u24E0\uFF51\u024B\uA757\uA759'
        }, {
            'base': 'r',
            'letters': '\u0072\u24E1\uFF52\u0155\u1E59\u0159\u0211\u0213\u1E5B\u1E5D\u0157\u1E5F\u024D\u027D\uA75B\uA7A7\uA783'
        }, {
            'base': 's',
            'letters': '\u0073\u24E2\uFF53\u00DF\u015B\u1E65\u015D\u1E61\u0161\u1E67\u1E63\u1E69\u0219\u015F\u023F\uA7A9\uA785\u1E9B'
        }, {
            'base': 't',
            'letters': '\u0074\u24E3\uFF54\u1E6B\u1E97\u0165\u1E6D\u021B\u0163\u1E71\u1E6F\u0167\u01AD\u0288\u2C66\uA787'
        }, {
            'base': 'tz',
            'letters': '\uA729'
        }, {
            'base': 'u',
            'letters': '\u0075\u24E4\uFF55\u00F9\u00FA\u00FB\u0169\u1E79\u016B\u1E7B\u016D\u00FC\u01DC\u01D8\u01D6\u01DA\u1EE7\u016F\u0171\u01D4\u0215\u0217\u01B0\u1EEB\u1EE9\u1EEF\u1EED\u1EF1\u1EE5\u1E73\u0173\u1E77\u1E75\u0289'
        }, {
            'base': 'v',
            'letters': '\u0076\u24E5\uFF56\u1E7D\u1E7F\u028B\uA75F\u028C'
        }, {
            'base': 'vy',
            'letters': '\uA761'
        }, {
            'base': 'w',
            'letters': '\u0077\u24E6\uFF57\u1E81\u1E83\u0175\u1E87\u1E85\u1E98\u1E89\u2C73'
        }, {
            'base': 'x',
            'letters': '\u0078\u24E7\uFF58\u1E8B\u1E8D'
        }, {
            'base': 'y',
            'letters': '\u0079\u24E8\uFF59\u1EF3\u00FD\u0177\u1EF9\u0233\u1E8F\u00FF\u1EF7\u1E99\u1EF5\u01B4\u024F\u1EFF'
        }, {
            'base': 'z',
            'letters': '\u007A\u24E9\uFF5A\u017A\u1E91\u017C\u017E\u1E93\u1E95\u01B6\u0225\u0240\u2C6C\uA763'
        }];

    diacriticsMap: any = {};

    constructor() {
        // console.log('diacriticsMap')
        for (let i = 0; i < this.defaultDiacriticsRemovalap.length; i++) { // build a 1:1 hash map for translations
            const letters = this.defaultDiacriticsRemovalap[i].letters;
            for (let j = 0; j < letters.length; j++) {
                this.diacriticsMap[letters[j]] = this.defaultDiacriticsRemovalap[i].base;
            }
        }
    } // constructor

    removeDiacritics(str: any) {
        // essentially fada fadas etc normalisation for sorting
        // when testing with this, the overlay always stayed visible after this error
        // HOURS and hours later, after notificationService also failed
        // isolated the problem to THE throw new Error('Force an error')
        //   throw new Error('Force an error'); // 202408 this error prevents the overlay from clearing and is an overlay bug

        // 20240821 this bug where outer this different to differnt this unless uisng => sat here since rewrite start
        // NEED the => syntax to solve the scoping issue of outer to nested

        try {
            return str.replace(/[^\u0000-\u007E]/g, (a: any) => { // not ASCII then call the function

                return this.diacriticsMap[a] || a;
            });
        }
        catch (e: any) {
            return str; // no changes
        }

    }


    /*
    // use this code with íóúé inputs to GENERATE client side error
        removeDiacritics(str) { // essentially fada fadas etc normalisation for sorting
            //    throw new Error('Force an error');
    
          
                return str.replace(/[^\u0000-\u007E]/g, function (a) { // not ASCII then call the function
    
                    return this.diacriticsMap[a] || a;
                });
          
    
        }
       */

    /* older code prior to 20240821 the 'this' had no scope passed to the function */
    /*
       removeDiacritics(str) { // essentially fada fadas etc normalisation for sorting
           //    throw new Error('Force an error');
   
           try {
               return str.replace(/[^\u0000-\u007E]/g, function (a) { // not ASCII then call the function
   
                   return this.diacriticsMap[a] || a;
               });
           }
           catch(e) {
               console.log('removeDiacritics error')
               return str
           }
   
       }
     */

    normaliseForSort(x: any) {
        let y = this.removeDiacritics(x);
        // replace multiple spaces by NO SPACE (was a single space) and replace ' for O' type sorting
        y = y.replace(/\s\s+/g, '').replace(/'/g, '').toLowerCase(); // 20170323
        return y;
    }

    normaliseName(attendee: any, model_type: any) { // visual on accordion group for UI feedback more than person name

        console.log('normaliseName **************');
        attendee.firstname = attendee.firstname || '';
        attendee.lastname = attendee.lastname || '';

        let name = (attendee.firstname.trim()) + ' ' + (attendee.lastname.trim());
        if (name === '  ') {
            name = 'Data Entry Here - Click to open / close';
            return name;
        }
        let temp = name;
        if (attendee.deleted) {
            temp = 'REMOVED: ' + temp;
        }

        if (model_type === 'Seminar') {
            if (attendee.choice) {
                temp = temp + ' - ' + attendee.choice;
            } else {
                temp = temp + ' - Choice(0)';
            }
        } else // type 2 if this is present
            if (attendee.choices && attendee.choices.length > 0) {
                const temp2 = attendee.choices.filter(function (o: any) {
                    return o.order ? true : false;
                });
                temp = temp + ' - Workshops( ' + temp2.length + ' )';
            } else {
                temp = temp + ' - Workshops(0)';
            }
        return temp;
    }

    setPositions(positionsData: any) {
        // 20170509 filter to only the active choices
        // positionChoices = positionsData;
        // console.log('setPositions');
        if (!positionsData || positionsData.length === 0) {
            // always have a position available
            // cannot do in directive as may have CMS side effect
            positionsData = [{
                'id': 1,
                'name': 'Other',
                'enabled': true
            }];
        }

        this.positionChoices = positionsData.filter(function (p: any) {
            return p.enabled === true;
        });
        return this.positionChoices;
    }

    getPositions() {
        return this.positionChoices;
    }

    setSeminars(offeringsData: any, mustFilter = true) {
        /*
         the type1 seminars for the attendee to select from

         only display selectable / visible choices
         later as of 20251203, client side ability to disable a choice once quota reached.
*/

        //  console.log('setSeminars');
        this.visibleSessionSlots = [];
        const rightNow = new Date().getTime();
        this.seminarChoices = offeringsData.filter((item: any) => {
            //    console.log('####       '+ rightNow + '    <     ' +  (new Date(item.displayTill).getTime()))

            return !mustFilter || (item.visible === true && item.hidden === false
                && (item.displayTill ? rightNow < (new Date(item.displayTill).getTime()) : true));


        });
        /*  recoded below to try fix lodash bailout warning
//WARNING in C:\Users\rlacey\Downloads\_ng750_jmb_events_downloads_v10\src\app\services\shared\ec-current.service.ts depends on
// lodash/map. CommonJS or AMD dependencies can cause optimization bailouts.
//For more info see: https://angular.io/guide/build#configuring-commonjs-dependencies

            .map(function (item) { // for visible items
                let tag: string;
                const tt = item.tag || '';
                if (tt.length > 0) {
                    tag = item.tag;
                } else {
                    // limit this to first two items in the array or may become unwieldy
                    // 	tag = _.pluck(item.lines,'text').join(' - ');
                    tag = item.lines[0].text; // + ' - ' + item.lines[1].text || "";
                    if (item.lines[1]) {
                        tag = tag + ' - ' + item.lines[1].text || '';
                    }
                }
                return {
                    'order': item.order,
                    'name': tag
                };
                //   return { "order": item.order, "name" : item.line1.text  + " - " +   item.line2.text} ;
            });
            */

        this.seminarChoices = this.seminarChoices.map(function (item: any) {
            // for visible items in the DROPDOWN TO USER, may be restricted later as of 20251203 if quota reached
            let tag: string;
            const tt = item.tag || '';
            if (tt.length > 0) {
                tag = item.tag;  // overrule the default 2 line choice
            } else {
                // limit this to first two items in the array or may become unwieldy
                // 	tag = _.pluck(item.lines,'text').join(' - ');
                if (item.lines.length > 0) {
                    tag = item.lines[0].text; // + ' - ' + item.lines[1].text || "";
                    if (item.lines[1]) {
                        tag = tag + ' - ' + item.lines[1].text || '';
                    }
                } else {
                    tag = '*** text missing';
                }
            }
            return {
                'order': item.order,
                'name': tag,
                'restricted': false
            };
            //   return { "order": item.order, "name" : item.line1.text  + " - " +   item.line2.text} ;
        });
        //    console.log('sort choices by order here ????');

        return this.seminarChoices.length;  // used in events.html via events.controller
    }

    getSeminars() {
        return this.seminarChoices;
    }

    setWorkshops(sessionSlots: any, mustFilter = true) {
        // v1 generates 4 results/items, see below to the service, 2 arrays stored and a return value
        // generate the blank slots to hold the users pick and all the choices which these are filled from
        // returns the totalUserChoices to the user which is needed for ui behaviour

        //  let oneWorkshopChoice;
        this.publicHasChoices = false;

        const allowToSelectAsAdmin = !mustFilter;

        // the 4 values generated by this logic that are available via the service
        this.visibleSessionSlots = [];
        this.choicesToPickFrom = {}; // object
        this.choicesPickedShadow = []; // array
        this.attendeeChoicesShadow = [];

        let hasActivities;

        /*
        let len2;
        try {
            len2 = sessionSlots.length;
        } catch (e:any) {
            len2 = 0;
        }
        */
        const len2 = sessionSlots?.length ?? 0;

        let totalUserChoices = 0;
        let choicesInOneSelect = <any>[];
        // let ignoreDate;
        let outer; // = 1 session slot structure

        const rightNow = new Date().getTime();

        for (let i = 0; i < len2; i++) {
            const outer = sessionSlots[i]; // this is the session/slot along with the dropdown choices

            /*
            let alwaysCheck = outer.visible === true && outer.hidden === false;

            // the session/slot must meet criteria to be presented to the user
            alwaysCheck = alwaysCheck && (outer.displayTill ? rightNow < (new Date(outer.displayTill).getTime()) : true);
        
            outer.visible = alwaysCheck || allowToSelectAsAdmin; // used in the iteration for the session
*/

            const alwaysCheck =
                outer.visible === true &&
                outer.hidden === false &&
                (!outer.displayTill || rightNow < new Date(outer.displayTill).getTime());
            outer.visible = alwaysCheck || allowToSelectAsAdmin; // used in the iteration for the session


            //   if (allowToSelectAsAdmin || alwaysCheck) { // need to drill deeper here to see the session choices which need filtering
            if (outer.visible) { // need to drill deeper here to see the session choices which need filtering

                choicesInOneSelect = [];

                const len3 = outer.choices.length;
                //   let wk;

                hasActivities = 0
                outer.hasPublicChoices = false; // used of ui/css classes
                for (let j3 = 0; j3 < len3; j3++) { // build the array of choices, with disable info etc

                    // it is possibe the session is visible but all the choices are not availabe must detect this.

                    const wk = outer.choices[j3];
                    if (mustFilter && wk.order === "00") {
                        // not presented to a public user so skip over but we need to push a dummy to the array as the offset 0 is reserved for x.00 not attending
                        //     choicesInOneSelect.push({}); // dummy entry
                        continue;
                    }

                    const sessionSlotWorkshop = {
                        'order': outer.order + '.' + wk.order,
                        'session': outer.session,
                        'workshop': wk.name,
                        'visible': wk.visible || allowToSelectAsAdmin, // session->sub choice
                        'required': outer.required,
                        'pick': outer.pick // set initial value
                    };
                    choicesInOneSelect.push(sessionSlotWorkshop);		 // THIS IS AN ARRAY
                    /* moved above to be similar to seminars
                    if (allowToSelectAsAdmin || (wk.visible && alwaysCheck)) {
                        totalUserChoices++;  // calculated differently to seminars
                    }
                    */
                    if (allowToSelectAsAdmin || wk.visible) {
                        hasActivities++;
                        outer.hasPublicChoices = true;
                        /// 	publicHasChoices =  true this is totalUserChoices above
                    }
                } // end of array build


                if (hasActivities > 0) {
                    totalUserChoices++;  // calculated differently to seminars
                }

                // 20161023 event though building this array all may be invalid to the user
                // THIS IS AN OBJECT with order key for array values
                // create a new hash entry in the object based on the workshop session int(order)
                // needs to be an object to ensure selection flexibility as an array may not match up with offsets etc
                this.choicesToPickFrom[outer.order] = choicesInOneSelect;
                this.visibleSessionSlots.push(outer);
                // totalUserChoices = totalUserChoices +  choicesInOneSelect.length; NO do to visible = false etc
                // choicesPicked i.e. place holders for each choice that can be made by an attendee for the slots
                // choicesPicked.push({"order": outer.order,  "session": outer.session, "workshop":"","
                // pick":outer.pick,"required":outer.required  });
                // choicesPicked.push({   });

                //  choicesPickedShadow is copied for each attendee MASTER STATIC REFERENCE
                // this structure is used in the mat-select iteration and carries necessay attributes with it
                //  choicesPickedShadow is copied for each attendee and is the object to be populated by the user choice

                // this is the result of the user choice and copied out and populated with the workshop

                const oneWorkshopChoice = {
                    'order': outer.order + '',
                    'session': outer.session,
                    'workshop': '',
                    //   'pick': outer.required || outer.pick,  // outer.pick, // till 20240606 this line was forcing pick = true always due to the ||
                    'pick': outer.pick,  // outer.pick,
                    'required': outer.required
                };

                this.choicesPickedShadow.push(oneWorkshopChoice);
                this.attendeeChoicesShadow.push(oneWorkshopChoice); // used in the mat-select
                // this.attendeeChoicesShadow.push({ ...oneWorkshopChoice }); // used in the mat-select

            }
        }
        //    console.log(this.choicesPickedShadow);
        return totalUserChoices;  // is there any choice available at any level used in events.html via events.controller
    }

    getVisibleSessionSlots() { // used in the html directly
        return this.visibleSessionSlots;
    }

    getWorkshops() {
        return this.choicesToPickFrom;
    }

    getWorkshopsShadow() {
        return this.choicesPickedShadow;
    }

    getAttendeeChoicesShadow() {
        return this.attendeeChoicesShadow;
    }

    hashString(source: any) {
        let hash = 0;
        const ll = source.length;
        let i;
        let char;

        if (ll === 0) { return hash; }
        for (i = 0; i < ll; i++) {
            char = source.charCodeAt(i);
            // tslint:disable-next-line:no-bitwise
            hash = ((hash << 5) - hash) + char;
            // tslint:disable-next-line:no-bitwise
            hash = hash & hash; // Convert to 32bit integer
        }
        return hash;
    }

    initialiseToModel(fieldObj: any) { // h/f adhoc || extras, present a fields value to the user for the default
        const defvalue = fieldObj.default;
        const type = fieldObj.type;
        // alert(fieldObj.text +  "  " + fieldObj.default);
        let df = defvalue || '';
        // console.log(defvalue);
        if (type === 'checkbox') {
            df = df + '';
            df = df.toLowerCase();
            if (df === 'yes' || df === 'true') {
                // $scope.formData[field]	= true; // setting checked attribute
                return true;
            }
            return false;
        }
        if (type === 'boolean') {
            df = df + '';
            df = df.toLowerCase();
            if (df === '1' || df === 'yes' || df === 'true') {
                // 	$scope.formData[field]	= true; // setting checked attribute
                return 1;
            } else {
                // 	$scope.formData[field]	= false; // setting checked attribute
                return 0;
            }
        }
        if (type === 'number') {
            // $scope.formData[field]	= parseInt(defvalue); //
            return parseInt(defvalue, 10);
        }
        if (type === 'date') {
            // $scope.formData[field]	= new Date(defvalue); //

            return new Date(defvalue);
        }
        return defvalue;
    }

    /*
    20221202+
    quota resticitions checking on the the client side

    later put all the t3 related values to this in this scope for a variable?

    */

    quotaRestrictionCheckSeminar(t3_meta: any, attendeeFG: any, jOffset: any) {
        // called indirectly after combo changed detected
        /*
        20251203
        Some choices may be close to quota as provided from the server, hence restrict this public usage
        so choice count cannot be exceeded
        */
     //   console.log('20251203  quota logic here')

     //   console.log(t3_meta.eventIdSparseQuota)
        let choiceOrder = t3_meta.attendeeChoices[jOffset].order
        let previousChoiceOrder = attendeeFG.get('order').value || "" // before the new update following
        let previousChoice = attendeeFG.get('choice').value || "" // before the new update following    

        /*
        20251203 trying to prevent over subscription with client side logic
        array from server is changed to dictionary
    { "1": { "eventId": 489, "choiceOrder": "1", "maxAvailable": 1, "unavailable": false, "usedHere": 0 },
      "2": { "eventId": 489, "choiceOrder": "2", "maxAvailable": 1, "unavailable": false, "usedHere": 0 },
    "restrictions": true }
        */

        this.removeAttendeeChoice(t3_meta, previousChoiceOrder, previousChoice)

                // ensure object exists
        t3_meta.eventIdSparseQuota ||= {};

        // new choice
        let quotaStuff = t3_meta.eventIdSparseQuota[choiceOrder]
        // -1 means no quota restriction for this submission , so carry on
        if (quotaStuff && quotaStuff['maxAvailable'] !== -1) {
            quotaStuff['usedHere'] = (quotaStuff['usedHere'] ?? 0) + 1

            if (quotaStuff['usedHere'] == quotaStuff['maxAvailable']) {
                // used all available from this choice
                t3_meta.attendeeChoices[jOffset].restricted = true  // used in the mat-option
                quotaStuff['unavailable'] = true
                this.setRestrictionsMaxAttendees(t3_meta)

            }
            t3_meta.eventIdSparseQuota[choiceOrder] = quotaStuff
        }

    }

    quotaRestrictionCheckWorkshop(t3_meta: any, attendeeFG: any, aSingleSlotFG: any, choiceOrderStr: any) {
        // called indirectly after combo changed detected
        /*
   {
       "restrictions": true,
       "1.01": {
           "eventId": 481,
           "choiceOrder": "1.01",
           "choice": "Time/Description m8ee3x85 -~- Workshop 1m8ee3x851",
           "maxAvailable": 1,
           "unavailable": false,
           "usedHere": 0
       },
       "1.02": {
           "eventId": 481,
           "choiceOrder": "1.02",
           "choice": "Thursday Workshop m8ee3x85  -~- Workshop 2m8ee3x852",
           "maxAvailable": 1,
           "unavailable": false,
           "usedHere": 0
       },
       "2.01": {
           "eventId": 481,
           "choiceOrder": "2.01",
           "choice": "Time/Description m8ee4hdw -~- Workshop 1m8ee4hdw1",
           "maxAvailable": 1,
           "unavailable": false,
           "usedHere": 0
       },
       "2.02": {
           "eventId": 481,
           "choiceOrder": "2.02",
           "choice": "Friday Workshop m8ee4hdw -~- Workshop 2m8ee4hdw2",
           "maxAvailable": 1,
           "unavailable": false,
           "usedHere": 0
       }
   }
        */

        //    console.log(aSingleSlotFG.getRawValue())

        //   console.log(t3_meta.eventIdSparseQuota)

        //    console.log(t3_meta.choicesToPickFrom)

        //  let choiceOrder = t3_meta.attendeeChoices[jOffset].order

        //  console.log('solve this')
        t3_meta.currentAttendeeCount = attendeeFG.parent.parent.get('attendees')['controls'].length // 20251205 needed for locking + add attendee


        let previousIntOrder = aSingleSlotFG.get('intOrder').value || -1
        let previousChoiceOrder = aSingleSlotFG.get('order').value || "" // before the new update following
        let previousWorkshop = aSingleSlotFG.get('workshop').value || "" // before the new update following    

        // if not the first update to the combo, use the old value and reset
        if (previousWorkshop) {
            // we have a previous value 
            // will x.00 admin cause a problem?
            this.removeAttendeeChoice(t3_meta, previousChoiceOrder, previousWorkshop)
        }

        let workshopsToPickFromArray = t3_meta.choicesToPickFrom[previousIntOrder]

        const workshop = workshopsToPickFromArray.find(
            (w: any) => w.order === choiceOrderStr
        );

        if (!workshop) return; // NB

        // ensure object exists
        t3_meta.eventIdSparseQuota ||= {};

        const quotaStuff = t3_meta.eventIdSparseQuota[choiceOrderStr];

        // no restriction
        if (!quotaStuff || quotaStuff.maxAvailable === -1) return;  // NB

        quotaStuff.usedHere = (quotaStuff.usedHere ?? 0) + 1;

        if (quotaStuff.usedHere === quotaStuff.maxAvailable) {
            // used all available from this choice
            workshop.restricted = true; // used in the mat-option
            quotaStuff.unavailable = true;
            this.setRestrictionsMaxAttendees(t3_meta);
        }

t3_meta.eventIdSparseQuota[choiceOrderStr] = quotaStuff
        return

/* before AI suggestions for above
        // combo uses an array, need to find the correct item for feedback
        // isolate the revelant workshops combo choices
        let workshopsToPickFromArray = t3_meta.choicesToPickFrom[previousIntOrder]
        let jOffset
        for (jOffset = 0; jOffset < workshopsToPickFromArray.length; jOffset++) { // based on the choice text, set the order
            if (workshopsToPickFromArray[jOffset].order == choiceOrderStr) {

                //   console.log('a match')
                //   console.log(workshopsToPickFromArray[jOffset])
                //   console.log(t3_meta.eventIdSparseQuota[previousChoiceOrder])

                // new choice
                t3_meta.eventIdSparseQuota = t3_meta.eventIdSparseQuota || {} // needed for inline cms10 on workshops to prevent checking
                const quotaStuff = t3_meta.eventIdSparseQuota[choiceOrderStr] || undefined // undefined anyway

                // -1 means no quota restriction for this submission , so carry on
                if (quotaStuff && quotaStuff['maxAvailable'] !== -1) {

                    quotaStuff['usedHere'] = (quotaStuff['usedHere'] ?? 0) + 1

                    if (quotaStuff['usedHere'] == quotaStuff['maxAvailable']) {
                        // used all available from this choice
                        workshopsToPickFromArray[jOffset].restricted = true  // used in the mat-option
                        quotaStuff['unavailable'] = true
                        this.setRestrictionsMaxAttendees(t3_meta)
                    }
                    t3_meta.eventIdSparseQuota[choiceOrderStr] = quotaStuff
                }

            }
            
        }
*/

        /*
              @for (wksObj of choicesToPickFrom[S.get('intOrder').value] | keyvalue; track $index) {
              <mat-option [value]="wksObj.value['order']" [disabled]="!wksObj.value['visible']">
 
                {{wksObj.value['workshop'] + (!wksObj.value['visible'] ? ' *** Not Available' : '') }}
              </mat-option>
              }
 
*/
        //     console.log('here')

    }

    removeAttendeeChoice(t3_meta: any, previousChoiceOrder: any, previousChoice: any) {
        // 20251204 need to find the correct choice for the correct event type
        // this is a change of mind

        // for a seminar or a workshop

        //     console.log('change of mind on choice')


        // 20260204 bug discovered ADMIN SIDE, when swapping order/choice FOR ADMIN, the quota recheck failed
        // not required for an ADMIN
        // t3_meta.filterOfferings = false for an admin i.e. they have no limits on swaps/allocations


        //    console.log(t3_meta.filterOfferings)


        if (t3_meta.filterOfferings && previousChoiceOrder > -1) {

            switch (t3_meta.model_type) { // template specific log

                case 'Seminar':
                    //   console.log(previousChoiceOrder)
                    // previous choice

                    for (let jOffset = 0; jOffset < t3_meta.attendeeChoicesCount; jOffset++) { // based on the choice text, set the order
                        if (t3_meta.attendeeChoices[jOffset].name === previousChoice) {
                            let quotaStuff0 = t3_meta.eventIdSparseQuota[previousChoiceOrder]
                            if (quotaStuff0['maxAvailable'] !== -1 && quotaStuff0['usedHere'] > 0) {
                                quotaStuff0['usedHere'] = (quotaStuff0['usedHere'] || 1) - 1   // put the choice back 
                                quotaStuff0['unavailable'] = false
                                t3_meta.attendeeChoices[jOffset].restricted = false  // used in the mat-option

                                t3_meta.eventIdSparseQuota[previousChoiceOrder] = { ...quotaStuff0 }
                                this.setRestrictionsMaxAttendees(t3_meta)
                            }
                        }
                    }

                    break;

                case 'Workshop':
                    //      console.log('handle workshop removal of choice')

                    if (previousChoiceOrder) {
                        //    console.log(previousChoiceOrder)
                        // previous choice
                        // combo uses an array, need to find the correct item for feedback
                        // isolate the revelant workshops combo choices
                        let previousIntOrder = previousChoiceOrder.split(".")[0]
                        let workshopsToPickFromArray = t3_meta.choicesToPickFrom[previousIntOrder]


                        for (let jOffset = 0; jOffset < workshopsToPickFromArray.length; jOffset++) { // based on the choice text, set the order
                            if (workshopsToPickFromArray[jOffset].order === previousChoiceOrder) {
                                let quotaStuff0 = t3_meta.eventIdSparseQuota[previousChoiceOrder]
                                if (quotaStuff0['maxAvailable'] !== -1 && quotaStuff0['usedHere'] > 0) {
                                    quotaStuff0['usedHere'] = (quotaStuff0['usedHere'] || 1) - 1   // put the choice back 
                                    quotaStuff0['unavailable'] = false

                                    workshopsToPickFromArray[jOffset].restricted = false  // used in the mat-option
                                    t3_meta.eventIdSparseQuota[previousChoiceOrder] = { ...quotaStuff0 }
                                    this.setRestrictionsMaxAttendees(t3_meta)
                                    break;
                                }
                            }
                        }
                    }
                    break
            }
        }
    }


setRestrictionsMaxAttendees(t3_meta: any) {
    // AI optimised on 20260506
    /* 20251203
        a restriction change has occurred, now need to check if ANY choices are still in play i.e.release
        back to be chosen again in this potential submission
        otherwise need to lock down the use of + add attendee 

        complicated for workshops when a choice is not required
        e.g. 2 slots with 2 restricted possibilities, means 4 attendee panels before lock down
        as opposed to 2 when both slots required
    */

    let result = true;

    switch (t3_meta.model_type) {

        case 'Seminar':
            // ❌ loop + mutation → harder to read
            // ✅ use .every for intent: "are ALL restricted?"
            result = t3_meta.attendeeChoices
                .slice(0, t3_meta.attendeeChoicesCount)
                .every((c: any) => c.restricted || false);
            break;

        case 'Workshop':

            /* 
            need to iterate through object of arrays that are
            once any workshop set is all gone, stop more attendee panels

            complicated by the fact that some slots might be marked as not required
            */

            const slots = Object.values(t3_meta.choicesToPickFrom); // ❌ Object.keys + lookup → replaced

            let slotsStillAvailable = 0;
            let slotsWithZeroAvailability = 0;

            const slotsRequiredToFill = slots.length; // ❌ Object.keys().length → replaced

            for (const workshopsToPickFromArray of slots as any[]) {

                // representative of the slot's workshops
                const slotRequired = workshopsToPickFromArray[0]?.required;

                let hasAvailableChoice = false;

                for (const workshop of workshopsToPickFromArray) {

                    // ❌ restricted == (false || undefined) → always false
                    // ✅ correct check: not restricted
                    if (workshop.visible && !workshop.restricted) {
                        hasAvailableChoice = true;
                        break; // ✅ early exit once found
                    }
                }

                if (hasAvailableChoice) {
                    slotsStillAvailable++;
                    continue;
                }

                if (!slotRequired) {
                    /*
                    this slot is still in play in the sense that it does not have to be picked
                    */
                    slotsStillAvailable++;
                    slotsWithZeroAvailability++; // how many slots
                }
            }

            /*
            we need unavailable = false or missing for a slot's choices for that slot to be choosable,
            assuming the slot is required
            */

            if (
                slotsStillAvailable === slotsRequiredToFill &&
                slotsWithZeroAvailability !== slotsRequiredToFill
            ) {
                result = false;
            }

            break;
    }

    /*
    if result is FALSE, then there is some choice still in play so attendees can be + added
    otherwise, no more + add
    */
    t3_meta.maxAttendeeRestrictionEnabled = result; // 20251205 for ui message

    if (result === true) {
        t3_meta.maxAttendees = t3_meta.currentAttendeeCount;
    }
}






    zzsetRestrictionsMaxAttendees(t3_meta: any) {
        /* 20251203
                a restriction change has occurred, now need to check if ANY choices are still in play i.e.release
                back to be chosen again in this potential submission
                otherwise need to lock down the use of + add attendee 
        
                complicated for workshops when a choice is not required
                e.g. 2 slots with 2 restricted possibilities, means 4 attendee panels before lock down
                as opposed to 2 when both slots required
        */
        let result = true
        let j

        switch (t3_meta.model_type) {

            case 'Seminar':
                for (j = 0; j < t3_meta.attendeeChoicesCount; j++) { // based on the choice text, set the order
                    result = result && (t3_meta.attendeeChoices[j].restricted || false) // -1 choices may not be in the list
                }
                break;

            case 'Workshop':

                /* 
                need to iterate through object of arrays that are
                once any workshop set is all gone, stop more attendee panels

 complicated by the fact that some slots might be marked as not required

                */

                //   console.log(t3_meta.choicesToPickFrom)
                //   console.log(t3_meta.eventIdSparseQuota)

                let slotsStillAvailable = 0
                let slotsRequiredFalse = 0
                let slotsRequiredTrue = 0
                let slotsWithZeroAvailability = 0

                let slotsRequiredToFill = Object.keys(t3_meta.choicesToPickFrom).length

                Object.keys(t3_meta.choicesToPickFrom).forEach(slotKey => {
                    // find a slot choice still in play for all SLOTS
                    //  console.log(slotKey)
                    let workshopsToPickFromArray = t3_meta.choicesToPickFrom[slotKey]
                    //    console.log(workshopsToPickFromArray)
                    workshopsToPickFromArray['required'] ? slotsRequiredTrue++ : slotsRequiredFalse++
                    let j2
                    let trackedAlready = false
                    let slotRequired = workshopsToPickFromArray[0].required // representative of the slot's workshops
                    for (j2 = 0; j2 < workshopsToPickFromArray.length; j2++) {
                        // only count visible, as these are the ones that can be restricted
                        if (workshopsToPickFromArray[j2].visible && workshopsToPickFromArray[j2].restricted == (false || undefined)) {
                            slotsStillAvailable++
                            trackedAlready = true
                            break
                        }

                    }

                    if (!trackedAlready && !slotRequired) {
                        /*
                        this slot is still in play in the sense that it does not have to be picked
                        */

                        slotsStillAvailable++
                        slotsWithZeroAvailability++ //how many slots 

                    }
                    //     console.log('slotsAvailable   ' + slotsStillAvailable)
                    /*
                                  we need unavailable = false or missing for a slot's choices for that slot to be choosable,
                                  assuming the slot is required
                    */

                }); // Object.keys

                //   console.log('slotsRequiredFalse ' + slotsRequiredFalse)
                //   console.log('slotsRequiredTrue ' + slotsRequiredTrue)

                if (slotsStillAvailable === slotsRequiredToFill && slotsWithZeroAvailability !== slotsRequiredToFill) {
                    result = false
                }

                break
        } // switch

        /*
        if result is FALSE, then there is some choice still in play so attendees can be + added
        otherwise, no more + add
        */
        t3_meta.maxAttendeeRestrictionEnabled = result // 20251205 for ui message
        if (result === true) {
            t3_meta.maxAttendees = t3_meta.currentAttendeeCount
        }
    }


    recalibrate_restrictions_on_attendee_delete(t3_meta: any, attendeeFG: any) {
        switch (t3_meta.model_type) { // template specific log
            case 'Seminar':
                this.recalibrate_restrictions_on_attendee_delete_seminar(t3_meta, attendeeFG)
                break;
            case 'Workshop':
                this.recalibrate_restrictions_on_attendee_delete_workshops(t3_meta, attendeeFG)
                break
        }
    }

    recalibrate_restrictions_on_attendee_delete_seminar(t3_meta: any, attendeeFG: any) {
        /*
    20251205
        */
        let attendeeChoice = attendeeFG.get('choice').value || ""

        if (attendeeChoice) {
            console.log(attendeeChoice)
            let jOffset = 0
            for (jOffset = 0; jOffset < t3_meta.attendeeChoicesCount; jOffset++) { // based on the choice text, set the order
                if (t3_meta.attendeeChoices[jOffset].name === attendeeChoice) {
                    let previousChoiceOrder = attendeeFG.get('order').value || ""
                    let previousChoice = attendeeFG.get('choice').value || ""
                    this.removeAttendeeChoice(t3_meta, previousChoiceOrder, previousChoice)
                }
            }
        }
    }

    recalibrate_restrictions_on_attendee_delete_workshops(t3_meta: any, attendeeFG: any) {
        /*
20251206

release the choices back
*/


        console.log('there may be multiple workshops per attended')

        // choices is an array for workshops 
        console.log(attendeeFG.get('choices').value)

        let choices = attendeeFG.get('choices').value

        for (let j = 0; j < choices.length; j++) {
            //console.log(choices[j])
            let previousChoiceOrder = choices[j]['order'] || ""
            let previousWorkshop = choices[j]['workshop'] || ""
            this.removeAttendeeChoice(t3_meta, previousChoiceOrder, previousWorkshop)
        }
    }


    positionsStatic() {
        return [

            {
                'id': 1,
                'name': 'Accounts Secretary',
                'enabled': true
            }, {
                'id': 2,
                'name': 'Board of Management',
                'enabled': true
            }, {
                'id': 3,
                'name': 'Bursar',
                'enabled': true
            }, {
                'id': 4,
                'name': 'Chairperson',
                'enabled': true
            },

            {
                'id': 5,
                'name': 'Deputy Principal',
                'enabled': true
            }, {
                'id': 6,
                'name': 'Parent',
                'enabled': true
            }, {
                'id': 7,
                'name': 'Principal',
                'enabled': true
            }, {
                'id': 8,
                'name': 'Secretary',
                'enabled': true
            }, {
                'id': 9,
                'name': 'Teacher',
                'enabled': true
            }, {
                'id': 10,
                'name': 'Trust Body',
                'enabled': true
            }, {
                'id': 11,
                'name': 'Year Head',
                'enabled': true
            }, {
                'id': 99,
                'name': 'Other',
                'enabled': true
            }

        ];
    }

} // class
