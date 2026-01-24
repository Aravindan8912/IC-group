import { Component, ElementRef, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { ISearch } from 'src/app/utilities/nz-table.adapter';

@Component({
    selector: 'app-toolbar',
    templateUrl: './toolbar.component.html',
})
export class ToolbarComponent {
    @ViewChild('inputSearch') inputSearch!: ElementRef;
    @Input() search!: ISearch;
    @Input() recordTypeVisible = true;
    @Input() searchVisible = false;
    @Input() resetVisible = false;
    @Input() createVisible = false;
    @Input() moreVisible = false;
    @Input() textSearchVisible = true;
    @Input() letterSearchVisible = true;
    @Input() recordTypes: { value: string; label: string }[] = [
        { label: 'active', value: 'active' },
        { label: 'inactive', value: 'inactive' },
        { label: 'all', value: 'all' },
    ];
    @Input() createText = 'Create';
    @Output() searchClicked: EventEmitter<ISearch> = new EventEmitter<ISearch>();
    @Output() resetClicked: EventEmitter<void> = new EventEmitter<void>();
    @Output() createClicked: EventEmitter<void> = new EventEmitter<void>();

    advDrawerVisible = false;
    letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    selectedLetter = '';

    get fieldList(): string[] {
        return Object.keys(this.search.fieldList);
    }

    searchEnterPressed(): void {
        this.search.value = this.search.value.trim();
        this.selectedLetter = '';
        this.search.isLetterSearch = false;
        this.searchClicked.emit(this.search);
    }

    recordTypeChanged(): void {
        this.search.value = this.search.value.trim();
        this.searchClicked.emit(this.search);
    }

    onSearchClicked(): void {
        this.search.value = this.search.value.trim();
        this.selectedLetter = '';
        this.search.isLetterSearch = false;
        this.searchClicked.emit(this.search);
    }

    onResetClicked(): void {
        this.selectedLetter = '';
        this.search.value = '';
        this.search.isLetterSearch = false;
        this.search.records = 'all';
        this.resetClicked.emit();
    }

    onCreateClicked(): void {
        this.createClicked.emit();
    }

    onLetterClicked(letter: string): void {
        this.search.value = letter;
        this.search.isLetterSearch = true;
        this.searchClicked.emit(this.search);
    }

    openDrawer(): void {
        this.advDrawerVisible = true;
    }

    closeDrawer(): void {
        this.advDrawerVisible = false;
    }

    setFocus(): void {
        this.inputSearch.nativeElement.focus();
    }
}
