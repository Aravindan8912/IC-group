# Scroll Restoration Directive

## Overview

The `appScrollRestoration` directive automatically saves and restores scroll position for list pages. This is useful when users navigate away from a long list and then return - they'll be scrolled back to where they were.

## Features

- ✅ Automatically saves scroll position when leaving the page
- ✅ Restores scroll position when returning to the page
- ✅ Persists across page reloads (uses session storage)
- ✅ Zero configuration needed - just add the directive
- ✅ Reusable across all list pages

## Quick Start

### Basic Usage

Simply add the directive to your component's root element or wrapper div:

```html
<div appScrollRestoration="UniquePageKey">
  <!-- Your list content here -->
  <nz-table [nzData]="data">
    <!-- table content -->
  </nz-table>
</div>
```

**Important:** The `UniquePageKey` must be unique across your entire application.

### Example: School List Component

```html
<div appScrollRestoration="SchoolsList">
  <app-toolbar
    [search]="tableSearch.search"
    (searchClicked)="onSearchClicked()">
  </app-toolbar>
</div>
<div>
  <nz-table [nzData]="tableData.data">
    <!-- table rows -->
  </nz-table>
</div>
```

### Example: Client List Component

```html
<div appScrollRestoration="ClientsList">
  <!-- Your client list content -->
</div>
```

### Example: User List Component

```html
<div appScrollRestoration="UsersList">
  <!-- Your user list content -->
</div>
```

## Advanced Usage

### Custom Restore Delay

If your data takes longer to load, you can adjust the restore delay:

```html
<div appScrollRestoration="MyList" [restoreDelay]="200">
  <!-- Content -->
</div>
```

Default delay is 100ms.

### Clear Scroll Position on Leave

If you want to clear the scroll position when navigating away (instead of saving it):

```html
<div appScrollRestoration="MyList" [clearOnDestroy]="true">
  <!-- Content -->
</div>
```

Default is `false` (saves position).

## How It Works

1. **On Component Destroy:** The directive captures the current scroll position and saves it to NGXS state (stored in session storage)
2. **On Component Init:** The directive checks if there's a saved scroll position for this page
3. **After Data Loads:** The directive waits for the specified delay (default 100ms) then scrolls to the saved position

## State Management

Scroll positions are stored in a dedicated NGXS state: `ScrollPositionState`

```typescript
// Saved structure in state:
{
  scrollPositions: {
    positions: {
      'SchoolsList': [0, 450],
      'ClientsList': [0, 200],
      // ... other pages
    }
  }
}
```

## Actions Available

You can manually control scroll positions using these NGXS actions:

```typescript
import { SaveScrollPosition, ClearScrollPosition, ClearAllScrollPositions } from '../shared/states/scroll-position.state';

// Save a scroll position manually
this.store.dispatch(new SaveScrollPosition('MyPageKey', [0, 100]));

// Clear a specific scroll position
this.store.dispatch(new ClearScrollPosition('MyPageKey'));

// Clear all scroll positions
this.store.dispatch(new ClearAllScrollPositions());
```

## Naming Convention

Use descriptive, unique keys that identify the page/list:

✅ **Good:**
- `'SchoolsList'`
- `'ClientsList'`
- `'AdminUsersList'`
- `'TrainingRecordsList'`

❌ **Bad:**
- `'list'` (too generic)
- `'page1'` (not descriptive)
- `'schools'` (could conflict with other school-related pages)

## Best Practices

1. **Apply to the root element** of your component or the main scrollable container
2. **Use unique keys** - avoid conflicts between different pages
3. **Test with long lists** - make sure the scroll position is correct after data loads
4. **Consider data loading time** - adjust `restoreDelay` if needed for slower API calls

## Troubleshooting

### Scroll position not restoring?

1. Check that the directive key is unique
2. Verify the directive is on the correct element (should be the scrollable container or page root)
3. Increase `restoreDelay` if data loads slowly
4. Check browser console for warnings

### Scroll position restoring to wrong place?

1. Ensure data is fully loaded before scroll restoration happens
2. Increase `restoreDelay` to wait longer for content to render
3. Check that the directive is on the outermost container

### Multiple lists on same page?

Each list should have its own unique key if they're in separate scrollable containers.

## Migration from Manual Implementation

If you have existing manual scroll restoration code:

**Before:**
```typescript
ngOnDestroy() {
  const scrollPosition = this.viewportScroller.getScrollPosition();
  this.store.dispatch(new SaveScrollPosition('MyList', scrollPosition));
}

ngOnInit() {
  setTimeout(() => {
    const scrollPosition = this.store.selectSnapshot(...);
    this.viewportScroller.scrollToPosition(scrollPosition);
  }, 100);
}
```

**After:**
```html
<div appScrollRestoration="MyList">
  <!-- Content -->
</div>
```

Just add the directive and remove all the manual scroll position code!
