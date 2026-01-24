import { NgModule } from '@angular/core';
import { CapitalizePipe } from './capitalize.pipe';
import { LineBreakPipe } from './line-break.pipe';
import { FileImagePipe } from './file-image.pipe';
import { SecureImagePipe } from './secure-image.pipe';
import { FormatPhoneNumberPipe } from './format-phone-number.pipe';
import { DayAbbreviationPipe } from './day-abbreviation.pipe';
import { TitleCaseSpacePipe } from './title-case-space.pipe';
import { FormatEmailPipe } from './format-email.pipe';
import { SertGroupNamePipe } from './sert-group-name.pipe';
import { TitleCaseHyphenPipe } from './title-case-hyphen.pipe';
import { calendarCategoryPipe } from './calendar-category.pipe';
import { FilenamePipe } from './filename.pipe';
import { DurationFormatPipe } from './duration-format.pipe';
import { SortTimestampAscPipe } from './sort-timestamp-asc.pipe';
import { SortTimestampDescPipe } from './sort-timestamp-desc.pipe';
import { FormatTimeStringPipe } from './format-time.pipe';

@NgModule({
    imports: [],
    declarations: [
        LineBreakPipe,
        CapitalizePipe,
        FileImagePipe,
        SecureImagePipe,
        FormatPhoneNumberPipe,
        DayAbbreviationPipe,
        TitleCaseSpacePipe,
        FormatEmailPipe,
        SertGroupNamePipe,
        TitleCaseHyphenPipe,
        calendarCategoryPipe,
        FilenamePipe,
        DurationFormatPipe,
        SortTimestampAscPipe,
        SortTimestampDescPipe,
        FormatTimeStringPipe,
    ],
    providers: [],
    exports: [
        LineBreakPipe,
        CapitalizePipe,
        FileImagePipe,
        SecureImagePipe,
        FormatPhoneNumberPipe,
        DayAbbreviationPipe,
        TitleCaseSpacePipe,
        FormatEmailPipe,
        SertGroupNamePipe,
        TitleCaseHyphenPipe,
        calendarCategoryPipe,
        FilenamePipe,
        DurationFormatPipe,
        SortTimestampAscPipe,
        SortTimestampDescPipe,
        FormatTimeStringPipe,
    ],
})
export class PipesModule {}
