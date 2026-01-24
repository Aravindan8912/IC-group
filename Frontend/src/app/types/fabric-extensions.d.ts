/**
 * Type definitions to extend Fabric.js types
 */

// Import the fabric module's types
import 'fabric';

// Extend the GroupProps interface to include draggable property
declare module 'fabric' {
    interface GroupProps {
        /**
         * Indicates if the object can be dragged
         * @type Boolean
         * @default true
         */
        draggable?: boolean;
    }

    // Also extend Group class to make TypeScript fully aware of the property
    interface Group {
        /**
         * Indicates if the object can be dragged
         * @type Boolean
         */
        draggable: boolean;
    }

    // Extend FabricObject to include draggable property for all object types
    interface FabricObject {
        /**
         * Indicates if the object can be dragged
         * @type Boolean
         */
        draggable?: boolean;
    }
}
