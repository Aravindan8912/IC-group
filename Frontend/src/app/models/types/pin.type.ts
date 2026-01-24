import { EventTypes } from './event.type';

/**
 * Represents a previous location of a pin
 */
export interface PinLocation {
    canvasX: number;
    canvasY: number;
    relativeX?: number;
    relativeY?: number;
    timestamp: Date;
}

/**
 * Represents a map pin with position, type, and comments
 */
export interface MapPin {
    id: string;
    mapId: number;
    pinType: PinType;
    comments: string;
    photoUrls: string[];
    createdBy: number;
    createdAt: Date;
    // Store canvas coordinates - useful for keeping pins aligned during zoom
    canvasX?: number;
    canvasY?: number;
    // Store relative coordinates (0-1) based on actual image/document dimensions
    relativeX?: number;
    relativeY?: number;
    // Store original image/document dimensions for reference
    originalWidth?: number;
    originalHeight?: number;
    // Store previous locations for tracking pin movement history
    previousLocations?: PinLocation[];
}

/**
 * Predefined pin types with associated colors
 */
export enum PinType {
    GUNMAN = 'gunman',
    SUSPECT = 'suspect',
    SHOTS_FIRED = 'shots_fired',
    INJURED = 'injured',
    DECEASED = 'deceased',
    INTELLIGENCE = 'intelligence',
    BOMB = 'bomb',
    FIRE_DEPT = 'fire_dept',
    FIRE = 'fire',
    HOSTAGE_SITUATION = 'hostage_situation',
    MEDICAL = 'medical',
    MISSING_PERSON = 'missing_person',
    POLICE = 'police',
    TORNADO = 'tornado',
    WEATHER = 'weather',
}

/**
 * Pin type configuration
 */
export interface PinTypeConfig {
    type: PinType;
    label: string;
    color: string;
    svgPath: string;
}

/**
 * Predefined pin type configurations
 */
export const PIN_TYPES: PinTypeConfig[] = [
    {
        type: PinType.GUNMAN,
        label: 'Gunman',
        color: '#424242', // black/dark
        svgPath: 'assets/icons/map/pins/gunman.svg',
    },
    {
        type: PinType.SUSPECT,
        label: 'Suspect',
        color: '#5D4037', // brown
        svgPath: 'assets/icons/map/pins/suspect.svg',
    },
    {
        type: PinType.SHOTS_FIRED,
        label: 'Shots Fired',
        color: '#D32F2F', // red
        svgPath: 'assets/icons/map/pins/shots_fired.svg',
    },
    {
        type: PinType.INJURED,
        label: 'Injured',
        color: '#F57C00', // orange
        svgPath: 'assets/icons/map/pins/injured.svg',
    },
    {
        type: PinType.DECEASED,
        label: 'Deceased',
        color: '#000000', // black
        svgPath: 'assets/icons/map/pins/deceased.svg',
    },
    {
        type: PinType.INTELLIGENCE,
        label: 'Intelligence',
        color: '#1976D2', // blue
        svgPath: 'assets/icons/map/pins/intelligence.svg',
    },
    {
        type: PinType.BOMB,
        label: 'Bomb',
        color: '#69755B', // olive green (from SVG background)
        svgPath: 'assets/icons/map/pins/bomb.svg',
    },
    {
        type: PinType.FIRE_DEPT,
        label: 'Fire Department',
        color: '#D32F2F', // red
        svgPath: 'assets/icons/map/pins/fire_dept.svg',
    },
    {
        type: PinType.FIRE,
        label: 'Fire',
        color: '#FE3D2D', // fire red (from SVG background)
        svgPath: 'assets/icons/map/pins/fire.svg',
    },
    {
        type: PinType.HOSTAGE_SITUATION,
        label: 'Hostage Situation',
        color: '#8E24AA', // purple
        svgPath: 'assets/icons/map/pins/hostage_situation.svg',
    },
    {
        type: PinType.MEDICAL,
        label: 'Medical',
        color: '#D63D30', // medical red (from SVG background)
        svgPath: 'assets/icons/map/pins/medical.svg',
    },
    {
        type: PinType.MISSING_PERSON,
        label: 'Missing Person',
        color: '#FF9800', // amber
        svgPath: 'assets/icons/map/pins/missing_person.svg',
    },
    {
        type: PinType.POLICE,
        label: 'Police',
        color: '#1800AD', // police blue (from SVG background)
        svgPath: 'assets/icons/map/pins/police.svg',
    },
    {
        type: PinType.TORNADO,
        label: 'Tornado',
        color: '#607D8B', // blue grey
        svgPath: 'assets/icons/map/pins/tornado.svg',
    },
    {
        type: PinType.WEATHER,
        label: 'Weather',
        color: '#2196F3', // blue
        svgPath: 'assets/icons/map/pins/weather.svg',
    },
];

export const getPinColor = (pinType: PinType): string => {
    const pinConfig = PIN_TYPES.find(pin => pin.type === pinType);
    return pinConfig ? pinConfig.color : '#000000'; // default to black if not found
};

/**
 * Event Type to Pin Type mapping
 * Defines which pin types are available for each event type
 */
export const EVENT_TYPE_PIN_MAPPING: Record<string, PinType[]> = {
    'Active Shooters': [
        PinType.GUNMAN,
        PinType.SHOTS_FIRED,
        PinType.SUSPECT,
        PinType.INJURED,
        PinType.DECEASED,
        PinType.POLICE,
        PinType.MEDICAL,
        PinType.INTELLIGENCE,
    ],
    'Shots Fired': [
        PinType.SHOTS_FIRED,
        PinType.GUNMAN,
        PinType.SUSPECT,
        PinType.INJURED,
        PinType.DECEASED,
        PinType.POLICE,
        PinType.MEDICAL,
        PinType.INTELLIGENCE,
    ],
    'Gunman on campus': [
        PinType.GUNMAN,
        PinType.SUSPECT,
        PinType.SHOTS_FIRED,
        PinType.INJURED,
        PinType.DECEASED,
        PinType.POLICE,
        PinType.MEDICAL,
        PinType.INTELLIGENCE,
    ],
    'Hostage Situation': [
        PinType.HOSTAGE_SITUATION,
        PinType.GUNMAN,
        PinType.SUSPECT,
        PinType.INJURED,
        PinType.DECEASED,
        PinType.POLICE,
        PinType.MEDICAL,
        PinType.INTELLIGENCE,
    ],
    'Gunman/barricade': [
        PinType.GUNMAN,
        PinType.SUSPECT,
        PinType.SHOTS_FIRED,
        PinType.INJURED,
        PinType.DECEASED,
        PinType.POLICE,
        PinType.MEDICAL,
        PinType.INTELLIGENCE,
    ],
    Fire: [PinType.FIRE, PinType.FIRE_DEPT, PinType.INJURED, PinType.DECEASED, PinType.MEDICAL],
    Earthquake: [PinType.INJURED, PinType.DECEASED, PinType.MEDICAL],
    Tornado: [PinType.TORNADO, PinType.WEATHER, PinType.INJURED, PinType.DECEASED, PinType.MEDICAL],
    Hurricane: [PinType.WEATHER, PinType.INJURED, PinType.DECEASED, PinType.MEDICAL],
    'Missing Child': [PinType.MISSING_PERSON, PinType.INTELLIGENCE, PinType.POLICE],
    'Riot on campus': [PinType.SUSPECT, PinType.POLICE, PinType.INJURED, PinType.DECEASED, PinType.MEDICAL, PinType.INTELLIGENCE],
    'Crime/critical injury': [PinType.INJURED, PinType.SUSPECT, PinType.POLICE, PinType.MEDICAL, PinType.DECEASED, PinType.INTELLIGENCE],
    'Explosive device found': [
        PinType.BOMB,
        PinType.SUSPECT,
        PinType.POLICE,
        PinType.INJURED,
        PinType.DECEASED,
        PinType.MEDICAL,
        PinType.INTELLIGENCE,
    ],
};

/**
 * Check if an event type is from the predefined list
 * @param eventType The event type string
 * @returns True if the event type is predefined
 */
export const isPredefinedEventType = (eventType: string): boolean => {
    return EventTypes.includes(eventType);
};

/**
 * Get available pin types for a specific event type
 * @param eventType The event type string
 * @returns Array of PinTypes available for the event type
 */
export const getPinTypesForEventType = (eventType: string): PinType[] => {
    // If event type is from predefined list, use mapping
    if (isPredefinedEventType(eventType)) {
        return EVENT_TYPE_PIN_MAPPING[eventType] || Object.values(PinType);
    }
    // For custom event types (user typed), allow all pin types
    return Object.values(PinType);
};

/**
 * Get available pin type configurations for a specific event type
 * @param eventType The event type string
 * @returns Array of PinTypeConfig objects available for the event type
 */
export const getPinTypeConfigsForEventType = (eventTypes: string[]): PinTypeConfig[] => {
    const availablePinTypes = eventTypes.flatMap(type => getPinTypesForEventType(type));
    // Filter out duplicates and return configurations
    return PIN_TYPES.filter(config => availablePinTypes.includes(config.type));
};

/**
 * Check if a pin type is available for a specific event type
 * @param eventType The event type string
 * @param pinType The pin type to check
 * @returns True if the pin type is available for the event type
 */
export const isPinTypeAvailableForEventType = (eventType: string, pinType: PinType): boolean => {
    const availablePinTypes = getPinTypesForEventType(eventType);
    return availablePinTypes.includes(pinType);
};
