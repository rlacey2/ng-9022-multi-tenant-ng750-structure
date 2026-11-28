// common tags for search:
/*
editing of a EC so different state from the search service etc
*/

import { Injectable, OnDestroy, inject } from '@angular/core';
import { AppInitService } from '../../../shared/services/appinit/app-init.service';
import { CmsFormDataService } from '../cmsFormData.service';
@Injectable()
export class ECCMSService implements OnDestroy {
    cId;

    backgrounds = [  // http://png-pixel.com/
        {
            'class': 'none', // NB hardcoded for use in *ngIf in rendering logic for background and in ckeditor similar logic
            'display': '<none>'
        },

        {
            'class': 'background_training_2017_1',
            'display': 'Training V1 Light Blue'
        },
        {
            'class': 'background_training_2017_2',
            'display': 'Training 2017 V2 Geometric'
        },
        {
            'class': 'background_allocations_1',
            'display': 'Allocations 1 - Brown'
        },
        {
            'class': 'background_allocations_2',
            'display': 'Allocations 2 - Brown'
        }, {
            'class': 'background_boardofmanagement_1',
            'display': 'Board of Management 1 - Blue'
        }, {
            'class': 'background_boardofmanagement_2',
            'display': 'Board of Management 2 - Blue'
        }, {
            'class': 'background_dataProtection_1',
            'display': 'Data Protection 1 - Red'
        }, {
            'class': 'background_dataProtection_2',
            'display': 'Data Protection 2 - Red'
        },
        {
            'class': 'background_deputyprincipal_1',
            'display': 'Deputy-Principal 1 - Green'
        }, {
            'class': 'background_deputyprincipal_2',
            'display': 'Deputy-Principal 2 - Green'
        }, {
            'class': 'background_educationlaw_1',
            'display': 'Education Law 1 - Dark Blue'
        }, {
            'class': 'background_educationlaw_2',
            'display': 'Education Law 2 - Dark Blue'
        }, {
            'class': 'background_employmentlaw_1',
            'display': 'Employment Law 1 - Magenta'
        }, {
            'class': 'background_employmentlaw_2',
            'display': 'Employment Law 2 - Magenta'
        }, {
            'class': 'background_furthereducation_1',
            'display': 'Further Education 1 - Purple'
        }, {
            'class': 'background_furthereducation_2',
            'display': 'Further Education 2 - Purple'
        }, {
            'class': 'background_interviewcompetencies_1',
            'display': 'Interview Competencies 1 - Blue'
        }, {
            'class': 'background_interviewcompetencies_2',
            'display': 'Interview Competencies 2 - Blue'
        }, {
            'class': 'background_schooladministration_1',
            'display': 'School Administration 1 - Orange'
        }, {
            'class': 'background_schooladministration_2',
            'display': 'School Administration 2 - Orange'
        }, {
            'class': 'background_yearheads_1',
            'display': 'Year Heads 1 - Light Purple'
        }, {
            'class': 'background_yearheads_2',
            'display': 'Year Heads 2 - Light Purple'
        },];

        private cmsFormDataService = inject( CmsFormDataService)
        private appInit = inject( AppInitService)
    constructor(
       ) {
      //  console.log('ECCMSService->constructor()');
        this.cId = this.appInit.cId;
    }
 
    ngOnDestroy() {
        // this.canRequery$.;
    }

    getBackgrounds() {
        return this.backgrounds;
    }
 
}
