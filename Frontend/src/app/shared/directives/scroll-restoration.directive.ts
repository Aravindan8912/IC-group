import { Directive, Input, OnInit, OnDestroy, OnChanges, SimpleChanges } from '@angular/core';
import { ViewportScroller } from '@angular/common';
import { Store } from '@ngxs/store';
import { SaveScrollPosition, ClearScrollPosition } from '../states/scroll-position.state';

/**
 * Directive to automatically save and restore scroll position for list pages.
 *
 * Usage:
 * Add to the container element that should have its scroll position restored:
 * <div appScrollRestoration="UniquePageKey">...</div>
 *
 * Or use on the component's host element with data loading flag:
 * <div appScrollRestoration="UniquePageKey" [isDataLoaded]="dataLoaded">...</div>
 *
 * Or use on the component's host element:
 * @Component({
 *   selector: 'app-some-list',
 *   templateUrl: './some-list.component.html',
 *   host: {
 *     '[attr.appScrollRestoration]': '"SomeListPage"',
 *     '[isDataLoaded]': 'dataLoaded'
 *   }
 * })
 *
 * The scroll position will be:
 * - Saved when the component/element is destroyed
 * - Restored when the component/element is initialized (after a short delay or when isDataLoaded becomes true)
 */
@Directive({
    selector: '[appScrollRestoration]',
})
export class ScrollRestorationDirective implements OnInit, OnDestroy, OnChanges {
    /**
     * Unique key to identify this page's scroll position in the state.
     * Should be unique across the application.
     */
    @Input('appScrollRestoration') scrollKey!: string;

    /**
     * Delay in milliseconds before restoring scroll position.
     * Allows time for data to load and render.
     * Default: 150ms
     * Note: This is ignored if isDataLoaded is provided.
     */
    @Input() restoreDelay = 150;

    /**
     * Flag to indicate when data has been loaded and scroll can be restored.
     * When provided, takes precedence over restoreDelay.
     * Set to true when your data loading is complete.
     */
    @Input() isDataLoaded?: boolean;

    /**
     * Whether to clear the scroll position when navigating away.
     * Set to false if you want to preserve scroll position across sessions.
     * Default: false
     */
    @Input() clearOnDestroy = false;

    constructor(
        private viewportScroller: ViewportScroller,
        private store: Store
    ) {}

    ngOnInit(): void {
        if (!this.scrollKey) {
            console.warn('ScrollRestorationDirective: scrollKey is required');
            return;
        }

        // If isDataLoaded is not provided, use the delay-based approach
        if (this.isDataLoaded === undefined) {
            // Restore scroll position after data loads
            setTimeout(() => {
                this.restoreScrollPosition();
            }, this.restoreDelay);
        } else if (this.isDataLoaded === true) {
            // Data is already loaded on init, restore immediately
            this.restoreScrollPosition();
        }
        // Otherwise, wait for isDataLoaded to become true in ngOnChanges
    }

    ngOnChanges(changes: SimpleChanges): void {
        // Watch for isDataLoaded changes
        if (changes['isDataLoaded']) {
            const currentValue = changes['isDataLoaded'].currentValue;
            const previousValue = changes['isDataLoaded'].previousValue;

            // Only restore when isDataLoaded changes from false/undefined to true
            if (currentValue === true && previousValue !== true) {
                this.restoreScrollPosition();
            }
        }
    }

    private restoreScrollPosition(): void {
        if (!this.scrollKey) {
            return;
        }

        const scrollPosition = this.store.selectSnapshot<[number, number] | null>(state => {
            return state.scrollPositions?.positions[this.scrollKey] || null;
        });

        if (scrollPosition) {
            // Use setTimeout to ensure DOM is fully rendered
            setTimeout(() => {
                this.viewportScroller.scrollToPosition(scrollPosition);

                // Verify scroll was applied
                setTimeout(() => {
                    const currentPosition = this.viewportScroller.getScrollPosition();

                    // If scroll didn't work, try window.scrollTo as fallback
                    if (currentPosition[0] === 0 && currentPosition[1] === 0 && (scrollPosition[0] !== 0 || scrollPosition[1] !== 0)) {
                        window.scrollTo(scrollPosition[0], scrollPosition[1]);
                    }
                }, 50);
            }, 0);
        }
    }

    ngOnDestroy(): void {
        if (!this.scrollKey) {
            return;
        }

        if (this.clearOnDestroy) {
            // Clear the scroll position
            this.store.dispatch(new ClearScrollPosition(this.scrollKey));
        } else {
            // Save current scroll position
            const scrollPosition = this.viewportScroller.getScrollPosition();
            this.store.dispatch(new SaveScrollPosition(this.scrollKey, scrollPosition));
        }
    }
}
